package com.vorqyne.vorqi

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.ConnectivityManager
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import java.io.File
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

/**
 * VORQI motorja a VORQYNE appon belül: a tesztapp (0.2.6)
 * MainActivity-orchestrációjának UI-mentes átirata. A React Native
 * felület csak a [snapshot] állapotot jeleníti meg és a publikus
 * műveleteket hívja; minden döntés (memória, törlésparancs, dátum,
 * direkt válasz, pontosítás, opcióvezetés, modell-sor, Wikipédia,
 * tudásbázis, streamelés, mentés, hang) itt történik, mint a
 * tesztappban.
 *
 * A forrás ismert hibái javítva:
 * - élő hang + kontextus nélküli kérdés nem vész el (a kérdés mindig
 *   bekerül a modell promptjába),
 * - a csevegés-összefoglaló (summary) nem esik ki a kontextusablakból,
 * - a modell a választott nyelvvel inicializálódik,
 * - nem magyar nyelven is megjelennek a guided opciók,
 * - a FinalQuestion nem duplázza a felhasználói buborékot,
 * - a CancellationException nem jelenik meg hibaüzenetként.
 *
 * Állapotváltozáskor [emitState] hívódik a friss snapshottal;
 * diktálás részleges/végleges szövege [emitDictation]-ön megy ki,
 * hogy a felület a beviteli mezőbe tudja írni.
 */
class VorqiEngine(
    context: Context,
    private val requestMicPermission: suspend () -> Boolean,
    private val emitState: (Map<String, Any?>) -> Unit,
    private val emitDictation: (text: String, final: Boolean) -> Unit
) {

    private val appContext: Context = context.applicationContext
    private val mainHandler = Handler(Looper.getMainLooper())
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)
    private val lock = Any()

    /**
     * Betöltési összeomlás jelzője: ha az előző betöltés natív hibával
     * ölte meg a folyamatot, a jelző megmarad, és újraindítás után nem
     * próbálkozunk automatikusan újra (nincs összeomlási hurok); csak a
     * felhasználó kifejezett újrapróbálása indít új betöltést.
     */
    private var loadCrashedPreviously = false

    private var generationJob: Job? = null
    private var downloadJob: Job? = null
    private var initializeJob: Job? = null

    private val modelFile = File(
        File(appContext.filesDir, "models"), ModelConfig.MODEL_FILE_NAME
    )
    private val baseDownloader = ModelDownloader(modelFile)
    private val strongModelFile = File(
        File(appContext.filesDir, "models"), ModelConfig.STRONG_MODEL_FILE_NAME
    )
    private val strongDownloader = ModelDownloader(
        strongModelFile, ModelConfig.STRONG_MODEL_URL,
        ModelConfig.STRONG_MODEL_SIZE_BYTES, ModelConfig.STRONG_MODEL_SHA256
    )
    /** Erősebb VORQI kapcsoló, alapból ki; régi modell tartalék marad. */
    private var strongEnabled: Boolean = false
    private val downloader: ModelDownloader
        get() = if (strongEnabled) strongDownloader else baseDownloader
    private val activeModelSize: Long
        get() = if (strongEnabled) ModelConfig.STRONG_MODEL_SIZE_BYTES
            else ModelConfig.MODEL_SIZE_BYTES
    private var llm = LlmChat(appContext, modelFile)

    private val history = mutableListOf<ChatTurn>()
    private var generating = false
    private var modelState: ModelState = ModelState.NO_MODEL
    private val pendingQuestions = ArrayDeque<PendingQuestion>()
    private val chatController = ChatController()
    private val avatarState = AvatarStateMachine()

    /** Streamelés közbeni részleges válasz; nem kerül előzménybe. */
    private var streamingText: String? = null

    /** Sorbaállítási jelzés buboréka; válasz előtt eltűnik. */
    private var queuedNotice = false

    /** Törlésparancs buboréka: látszik, de nem kerül előzménybe. */
    private var transientUserMessage: String? = null

    /** Hibaüzenet buboréka: látszik, de nem kerül előzménybe. */
    private var transientAssistantMessage: String? = null

    private var statusMessage: String? = null
    private var downloadBytes: Long = 0L
    private var confirmDelete = false
    private var currentGuidedNode: GuidedQuestionFlow.Node? = null

    private data class PendingQuestion(
        val text: String,
        val voice: Boolean,
        val alreadyShown: Boolean
    )

    /** Wikipédiás mód extra forrásként; offline működés változatlan. */
    private val wikipedia = WikipediaClient()
    private var wikiEnabled: Boolean = true

    /** Választott nyelv (földgömb), újraindítás után is megmarad. */
    private var language: AppLanguage = Languages.default
    private val ui: UiStrings get() = UiText.forLanguage(language)
    private val voiceUi: VoiceStrings get() = VoiceText.forLanguage(language)

    private val conversationStore: ConversationStore

    /** Telefonos diktálás és fordulós élő hangcsevegés. */
    private val voiceState = VoiceStateMachine()
    private var speechRecognizer: SpeechRecognizer? = null
    private var textToSpeech: TextToSpeech? = null
    private var ttsReady = false
    private var pendingSpeechText: String? = null
    private var voiceTranscript: String = ""
    private var voiceReplyPending = false

    /** VORQI hangja: csak a nem választható, magasság/sebesség alapérték. */
    private var voiceGender: String = "male"
    private var suppressVoiceReplyOnce = false

    /** Felismerő-ülés számláló: elavult callback ne szóljon bele. */
    private var voiceSession = 0

    private var lastEmitAt = 0L
    private var lastDownloadEmitAt = 0L

    init {
        // Verziózott JSON tudásbázis betöltése; hiba esetén a beépített
        // másolat marad érvényben.
        runCatching {
            val json = appContext.assets.open("vorqyne-knowledge.json")
                .bufferedReader(Charsets.UTF_8).use { it.readText() }
            KnowledgeRetriever.knowledgeBase = KnowledgeBaseJson.parse(json)
        }
        val settings = appContext.getSharedPreferences(
            "vorqi_settings", Context.MODE_PRIVATE
        )
        wikiEnabled = settings.getBoolean("wikipedia_enabled", true)
        strongEnabled = settings.getBoolean(KEY_STRONG_MODEL, false)
        if (strongEnabled) llm = LlmChat(appContext, strongModelFile)
        voiceGender = settings.getString("voice_gender", "male") ?: "male"
        // Korábbi csúszkaértékek ne befolyásolják a hangot.
        settings.edit().remove("voice_pitch").remove("voice_rate").apply()
        language = Languages.byCode(settings.getString("language_code", "hu"))
        chatController.language = language
        val chatPrefs = appContext.getSharedPreferences(
            "vorqi_chat", Context.MODE_PRIVATE
        )
        conversationStore = ConversationStore(object : KeyValueStore {
            override fun get(key: String): String? = chatPrefs.getString(key, null)
            override fun put(key: String, value: String?) {
                if (value == null) {
                    chatPrefs.edit().remove(key).apply()
                } else {
                    chatPrefs.edit().putString(key, value).apply()
                }
            }
        })
        loadHistory()
        downloadBytes = downloader.downloadedBytes()
        // A modellfájl megvan, de még nincs betöltve: az initialize()
        // indítja a betöltést, addig is „loading” az állapot, soha nem
        // kérünk újra letöltést meglévő modellre.
        // A jelző modell-specifikus: csak az a modell számít
        // összeomlott betöltésnek, amelyik ténylegesen töltődött.
        // Régi (boolean) jelző erős modellfájl nélkül nem lehetett
        // erős betöltés: az alapmodell megszakított betöltése hagyta
        // ott, ezért nem kapcsoljuk ki miatta az Erősebb VORQI-t.
        val loadMarkerModel =
            settings.getString(KEY_MODEL_LOAD_IN_PROGRESS_MODEL, null)
        val legacyLoadMarker =
            settings.getBoolean(KEY_MODEL_LOAD_IN_PROGRESS, false)
        loadCrashedPreviously = when (loadMarkerModel) {
            "strong" -> strongEnabled
            "base" -> !strongEnabled
            else -> legacyLoadMarker &&
                (!strongEnabled || strongDownloader.isModelReady())
        }
        if (legacyLoadMarker && loadMarkerModel == null &&
            strongEnabled && !strongDownloader.isModelReady()
        ) {
            settings.edit()
                .putBoolean(KEY_MODEL_LOAD_IN_PROGRESS, false).commit()
        }
        if (loadCrashedPreviously && strongEnabled) {
            // Erősebb modell betöltése ölte meg a folyamatot: visszaállás
            // az 1.7B tartalékra, kapcsoló kikapcsolva, nincs hurok.
            strongEnabled = false
            llm = LlmChat(appContext, modelFile)
            settings.edit().putBoolean(KEY_STRONG_MODEL, false)
                .putBoolean(KEY_MODEL_LOAD_IN_PROGRESS, false)
                .remove(KEY_MODEL_LOAD_IN_PROGRESS_MODEL).commit()
            loadCrashedPreviously = false
            statusMessage = "Az erősebb modell nem fért el a memóriában, " +
                "ezért visszaálltam a megszokott VORQI-ra."
        }
        modelState = when {
            !downloader.isModelReady() -> ModelState.NO_MODEL
            loadCrashedPreviously -> {
                statusMessage =
                    "A modell betöltése legutóbb hibával megszakadt. " +
                        "Zárd be a felesleges appokat, majd koppints az " +
                        "Újrapróbálom gombra."
                ModelState.ERROR
            }
            else -> ModelState.LOADING
        }
        mainHandler.post { initTextToSpeech() }
    }

    // ------------------------------------------------------------ Snapshot

    fun snapshot(): Map<String, Any?> = synchronized(lock) { buildSnapshot() }

    private fun buildSnapshot(): Map<String, Any?> {
        val ready = downloader.isModelReady()
        val downloaded = maxOf(downloadBytes, downloader.downloadedBytes())
        val messages = mutableListOf<Map<String, Any?>>()
        history.forEach { turn ->
            messages.add(
                mapOf(
                    "role" to if (turn.fromUser) "user" else "assistant",
                    "text" to turn.text
                )
            )
        }
        transientUserMessage?.let {
            messages.add(mapOf("role" to "user", "text" to it))
        }
        if (queuedNotice) {
            messages.add(mapOf("role" to "assistant", "text" to ui.queuedMessage))
        }
        streamingText?.let {
            messages.add(mapOf("role" to "assistant", "text" to it))
        }
        transientAssistantMessage?.let {
            messages.add(mapOf("role" to "assistant", "text" to it))
        }
        val activeId = conversationStore.active()?.id
        return mapOf(
            "modelState" to when (modelState) {
                ModelState.NO_MODEL -> "no_model"
                ModelState.DOWNLOADING -> "downloading"
                ModelState.LOADING -> "loading"
                ModelState.READY -> "ready"
                ModelState.ERROR -> "error"
            },
            "backend" to llm.backendName.ifEmpty { null },
            "generating" to generating,
            "status" to statusText(),
            "language" to language.code,
            "wikipediaEnabled" to wikiEnabled,
            "voiceGender" to voiceGender,
            "avatarState" to avatarState.state.name.lowercase(),
            "voiceMode" to voiceState.mode.name.lowercase(),
            "voicePhase" to voiceState.phase.name.lowercase(),
            "voiceTranscript" to voiceTranscript,
            "downloadPercent" to
                downloaded * 100.0 / activeModelSize,
            "downloadedMb" to downloaded / (1024.0 * 1024.0),
            "modelSizeMb" to activeModelSize / (1024.0 * 1024.0),
            "strongModelEnabled" to strongEnabled,
            "strongModelReady" to strongDownloader.isModelReady(),
            "metered" to runCatching { isMeteredConnection() }
                .getOrDefault(false),
            "partialDownloadMb" to
                if (ready) 0.0 else downloaded / (1024.0 * 1024.0),
            "messages" to messages,
            "options" to (currentGuidedNode?.options?.mapIndexed { index, option ->
                mapOf("id" to index.toString(), "label" to option.label)
            } ?: emptyList()),
            "optionsPrompt" to (currentGuidedNode?.prompt ?: ""),
            "conversations" to conversationStore.all().map { conversation ->
                mapOf(
                    "id" to conversation.id,
                    "title" to conversation.title.ifEmpty { ui.newChat },
                    "updatedAt" to conversation.updatedAt.toDouble(),
                    "active" to (conversation.id == activeId)
                )
            },
            "greeting" to ui.greeting,
            "ui" to uiStringsMap(),
            "languages" to Languages.all.map { candidate ->
                mapOf(
                    "code" to candidate.code,
                    "nativeName" to candidate.nativeName,
                    "englishName" to candidate.englishName,
                    "fullUi" to candidate.fullUi
                )
            },
            "starterChips" to listOf(
                mapOf(
                    "label" to ui.chipPoem,
                    "prompt" to ui.chipPoemPrompt,
                    "prefill" to false
                ),
                mapOf(
                    "label" to ui.chipTranslate,
                    "prompt" to ui.chipTranslatePrefill,
                    "prefill" to true
                ),
                mapOf(
                    "label" to ui.chipIdea,
                    "prompt" to ui.chipIdeaPrompt,
                    "prefill" to false
                )
            ),
            "confirmDelete" to confirmDelete
        )
    }

    /** Állapotjelzés csak akkor, ha a felhasználónak dolga van vele. */
    private fun statusText(): String = statusMessage ?: when (modelState) {
        ModelState.NO_MODEL -> "Először töltsd le az AI-modellt Wi-Fi-n."
        ModelState.LOADING -> ui.loadingModel
        ModelState.DOWNLOADING -> "Modell letöltése…"
        ModelState.READY, ModelState.ERROR -> ""
    }

    private fun uiStringsMap(): Map<String, String> {
        val strings = ui
        val voice = voiceUi
        return mapOf(
            "listening" to strings.listening,
            "typing" to strings.typing,
            "idle" to strings.idle,
            "done" to strings.done,
            "newChat" to strings.newChat,
            "chats" to strings.chats,
            "inputHint" to strings.inputHint,
            "greeting" to strings.greeting,
            "searching" to strings.searching,
            "deleteChatTitle" to strings.deleteChatTitle,
            "deleteChatMessage" to strings.deleteChatMessage,
            "deleteAllTitle" to strings.deleteAllTitle,
            "deleteAllMessage" to strings.deleteAllMessage,
            "delete" to strings.delete,
            "cancel" to strings.cancel,
            "deleteAllChats" to strings.deleteAllChats,
            "clearMemories" to strings.clearMemories,
            "noChats" to strings.noChats,
            "languageTitle" to strings.languageTitle,
            "languageSearchHint" to strings.languageSearchHint,
            "settings" to strings.settings,
            "generalInfoTitle" to strings.generalInfoTitle,
            "generalInfoSubtitle" to strings.generalInfoSubtitle,
            "generalInfoText" to strings.generalInfoText,
            "infoSourceTitle" to strings.infoSourceTitle,
            "infoSourceSubtitle" to strings.infoSourceSubtitle,
            "voiceTitle" to strings.voiceTitle,
            "voiceSubtitle" to strings.voiceSubtitle,
            "voiceMale" to strings.voiceMale,
            "voiceFemale" to strings.voiceFemale,
            "voicePreview" to strings.voicePreview,
            "voiceSavedNote" to strings.voiceSavedNote,
            "wikipediaMode" to strings.wikipediaMode,
            "wikipediaOn" to strings.wikipediaOn,
            "wikipediaOff" to strings.wikipediaOff,
            "answerLanguageOnly" to strings.answerLanguageOnly,
            "chipPoem" to strings.chipPoem,
            "chipPoemPrompt" to strings.chipPoemPrompt,
            "chipTranslate" to strings.chipTranslate,
            "chipTranslatePrefill" to strings.chipTranslatePrefill,
            "chipIdea" to strings.chipIdea,
            "chipIdeaPrompt" to strings.chipIdeaPrompt,
            "deletedMessage" to strings.deletedMessage,
            "memorySaved" to strings.memorySaved,
            "modelDownloadTitle" to strings.modelDownloadTitle,
            "modelDownloadButton" to strings.modelDownloadButton,
            "loadingModel" to strings.loadingModel,
            "queuedMessage" to strings.queuedMessage,
            "errorAnswer" to strings.errorAnswer,
            "clarification" to strings.clarification,
            "chooseHelp" to strings.chooseHelp,
            "writeOwnWords" to strings.writeOwnWords,
            "voice_dictation" to voice.dictation,
            "voice_liveChat" to voice.liveChat,
            "voice_listening" to voice.listening,
            "voice_thinking" to voice.thinking,
            "voice_speaking" to voice.speaking,
            "voice_tapToTalk" to voice.tapToTalk,
            "voice_interrupt" to voice.interrupt,
            "voice_finish" to voice.finish,
            "voice_permissionTitle" to voice.permissionTitle,
            "voice_permissionMessage" to voice.permissionMessage,
            "voice_continueLabel" to voice.continueLabel,
            "voice_permissionDenied" to voice.permissionDenied,
            "voice_recognizerUnavailable" to voice.recognizerUnavailable,
            "voice_recognitionError" to voice.recognitionError,
            "voice_noSpeech" to voice.noSpeech,
            "voice_ttsUnavailable" to voice.ttsUnavailable,
            "voice_liveGreeting" to voice.liveGreeting,
            "voice_sourceInChat" to voice.sourceInChat
        )
    }

    private fun emit() {
        lastEmitAt = System.currentTimeMillis()
        emitState(snapshot())
    }

    /** Streamelés közben ritkítjuk az eseményeket, a vége mindig kimegy. */
    private fun emitThrottled() {
        if (System.currentTimeMillis() - lastEmitAt >= 120) emit()
    }

    // ------------------------------------------------- Modell és letöltés

    /**
     * Modell betöltésének indítása, ha a fájl megvan. Idempotens:
     * kész vagy töltődő modellnél nem indít újat.
     */
    fun initialize(): Map<String, Any?> {
        synchronized(lock) {
            if (strongEnabled && !downloader.isModelReady() &&
                downloadJob?.isActive != true
            ) {
                // Erősebb VORQI bekapcsolva, de a 4B modell még nincs
                // letöltve: letöltés nem betöltés, összeomlás-jelző sem
                // állíthatja meg. Wi-Fi-n automatikusan indul, mobilneten
                // látható kártya és gomb jelzi, mi a teendő.
                if (!runCatching { isMeteredConnection() }
                        .getOrDefault(false)
                ) {
                    startDownloadLocked()
                } else {
                    modelState = ModelState.NO_MODEL
                    statusMessage = "Erősebb VORQI: most mobilneten " +
                        "vagy, ezért a kb. 2,2 GB-os modell letöltése " +
                        "nem indult el magától. Wi-Fi-n automatikusan " +
                        "letöltődik, vagy a lenti gombbal most is " +
                        "elindíthatod."
                }
            } else if (loadCrashedPreviously) {
                // Összeomlás utáni automatikus betöltés-újrapróbálás tilos.
                emit()
                return snapshot()
            } else if (downloader.isModelReady() &&
                modelState != ModelState.READY &&
                initializeJob?.isActive != true
            ) {
                initializeModelLocked()
            }
        }
        emit()
        return snapshot()
    }

    private fun initializeModelLocked() {
        if (initializeJob?.isActive == true || modelState == ModelState.READY) {
            return
        }
        if (!downloader.isModelReady()) {
            modelState = ModelState.NO_MODEL
            return
        }
        modelState = ModelState.LOADING
        statusMessage = ui.loadingModel
        // Jelző szinkron mentése betöltés előtt: natív összeomlás esetén
        // is megmarad, így következő induláskor nem próbálkozunk újra.
        appContext.getSharedPreferences("vorqi_settings", Context.MODE_PRIVATE)
            .edit().putBoolean(KEY_MODEL_LOAD_IN_PROGRESS, true)
            .putString(
                KEY_MODEL_LOAD_IN_PROGRESS_MODEL,
                if (strongEnabled) "strong" else "base"
            ).commit()
        initializeJob = scope.launch {
            try {
                val contextTurns = synchronized(lock) { contextTurnsForActive() }
                val initLanguage = synchronized(lock) { language }
                // Betöltés előtt méret + SHA-256 ellenőrzés: sérült
                // modellfájl natív összeomlást okozna, ehelyett töröljük
                // és újraletöltést ajánlunk fel magyarul.
                val intact = withContext(Dispatchers.IO) {
                    downloader.verifyIntegrity()
                }
                if (!intact) {
                    withContext(Dispatchers.IO) { downloader.deleteModel() }
                    clearLoadInProgressMarker()
                    synchronized(lock) {
                        modelState = ModelState.NO_MODEL
                        statusMessage = "A letöltött modell sérült volt, " +
                            "ezért töröltem. Töltsd le újra Wi-Fi-n."
                    }
                    emit()
                    return@launch
                }
                withContext(Dispatchers.IO) {
                    llm.initialize(contextTurns, initLanguage)
                }
                clearLoadInProgressMarker()
                synchronized(lock) {
                    modelState = ModelState.READY
                    statusMessage = null
                }
                emit()
                drainPendingQuestions()
            } catch (e: CancellationException) {
                // Megszakítás nem összeomlás: a jelzőt töröljük, különben
                // újraindításkor tévesen összeomlásnak látszana, és az
                // Erősebb VORQI kapcsoló is kikapcsolódna miatta.
                clearLoadInProgressMarker()
                synchronized(lock) {
                    if (modelState != ModelState.READY) {
                        modelState = ModelState.LOADING
                    }
                }
                emit()
            } catch (t: Throwable) {
                // Elkapott hiba nem összeomlás: jelző törölhető, a felület
                // magyar hibaüzenetet mutat összeomlás helyett.
                clearLoadInProgressMarker()
                val fallback = synchronized(lock) {
                    if (strongEnabled && baseDownloader.isModelReady()) {
                        strongEnabled = false
                        appContext.getSharedPreferences(
                            "vorqi_settings", Context.MODE_PRIVATE
                        ).edit().putBoolean(KEY_STRONG_MODEL, false).commit()
                        runCatching { llm.close() }
                        llm = LlmChat(appContext, modelFile)
                        modelState = ModelState.LOADING
                        statusMessage = "Az erősebb modell nem fért el a " +
                            "memóriában, visszaálltam a megszokott VORQI-ra."
                        true
                    } else {
                        modelState = ModelState.ERROR
                        statusMessage = "A modell betöltése nem sikerült. " +
                            "Zárd be a felesleges appokat, majd próbáld újra. " +
                            "(${t.message})"
                        false
                    }
                }
                emit()
                if (fallback) synchronized(lock) { initializeModelLocked() }
            }
        }
    }

    /**
     * Modell letöltésének indítása (folytatható, SHA-256 ellenőrzött).
     * A Wi-Fi/mobiladat figyelmeztetést a felület mutatja előtte a
     * snapshot metered és modelSizeMb mezői alapján; itt csak a
     * kifejezett hívásra indul letöltés.
     */
    /** Erősebb VORQI kapcsoló: alapból ki, bekapcsolva 4B modell töltődik. */
    fun setStrongModel(enabled: Boolean): Map<String, Any?> {
        synchronized(lock) {
            if (enabled == strongEnabled) {
                // Már bekapcsolva, de letöltés még nem indult (pl. korábbi
                // változatból): kapcsoló újbóli érintése indítsa el.
                if (enabled && !downloader.isModelReady() &&
                    downloadJob?.isActive != true
                ) {
                    if (!runCatching { isMeteredConnection() }
                            .getOrDefault(false)
                    ) {
                        startDownloadLocked()
                    } else {
                        modelState = ModelState.NO_MODEL
                        statusMessage = "Erősebb VORQI: most " +
                            "mobilneten vagy, ezért a kb. 2,2 GB-os " +
                            "modell letöltése nem indult el magától. " +
                            "Wi-Fi-n nyisd meg a VORQI-t, és " +
                            "automatikusan letöltődik."
                    }
                    emit()
                }
                return snapshot()
            }
            downloadJob?.cancel(); initializeJob?.cancel()
            clearLoadInProgressMarker()
            strongEnabled = enabled
            appContext.getSharedPreferences("vorqi_settings", Context.MODE_PRIVATE)
                .edit().putBoolean(KEY_STRONG_MODEL, enabled).commit()
            runCatching { llm.close() }
            llm = LlmChat(
                appContext, if (enabled) strongModelFile else modelFile
            )
            downloadBytes = downloader.downloadedBytes()
            loadCrashedPreviously = false
            if (downloader.isModelReady()) {
                modelState = ModelState.LOADING
                statusMessage = ui.loadingModel
                initializeModelLocked()
            } else if (enabled &&
                !runCatching { isMeteredConnection() }.getOrDefault(false)
            ) {
                // Bekapcsolás = kifejezett kérés: a kb. 2,2 GB-os modell
                // letöltése azonnal indul Wi-Fi-n, folyamatjelzővel.
                startDownloadLocked()
            } else {
                modelState = ModelState.NO_MODEL
                statusMessage = if (enabled)
                    "Erősebb VORQI: most mobilneten vagy, ezért a kb. " +
                        "2,2 GB-os modell letöltése nem indult el. " +
                        "Wi-Fi-n nyisd meg a VORQI-t, és automatikusan " +
                        "letöltődik. A megszokott modell tartalék marad."
                else "Először töltsd le az AI-modellt Wi-Fi-n."
            }
        }
        emit()
        return snapshot()
    }

    fun downloadModel(): Map<String, Any?> {
        synchronized(lock) {
            if (downloadJob?.isActive == true) return snapshot()
            // Kifejezett felhasználói újrapróbálás: az összeomlás-jelző
            // törölhető, a betöltés újraindulhat.
            loadCrashedPreviously = false
            if (downloader.isModelReady()) {
                initializeModelLocked()
                emit()
                return snapshot()
            }
            startDownloadLocked()
        }
        emit()
        return snapshot()
    }

    /** Letöltés indítása; hívója tartja a lockot. */
    private fun startDownloadLocked() {
        if (downloadJob?.isActive == true) return
        loadCrashedPreviously = false
        run {
            modelState = ModelState.DOWNLOADING
            statusMessage = "Modell letöltése…"
            downloadJob = scope.launch {
                try {
                    withContext(Dispatchers.IO) {
                        downloader.download { bytes ->
                            synchronized(lock) {
                                downloadBytes = bytes
                                val pct = bytes * 100 /
                                    activeModelSize
                                statusMessage =
                                    "Modell letöltése: " +
                                        "${bytes / (1024 * 1024)} / " +
                                        "${activeModelSize / (1024 * 1024)}" +
                                        " MB ($pct%)"
                            }
                            if (System.currentTimeMillis() -
                                lastDownloadEmitAt >= 250
                            ) {
                                lastDownloadEmitAt = System.currentTimeMillis()
                                emit()
                            }
                        }
                    }
                    synchronized(lock) {
                        downloadBytes = activeModelSize
                        modelState = ModelState.LOADING
                        statusMessage = ui.loadingModel
                        initializeModelLocked()
                    }
                    emit()
                } catch (e: CancellationException) {
                    synchronized(lock) {
                        modelState = if (downloader.isModelReady()) {
                            ModelState.LOADING
                        } else {
                            ModelState.NO_MODEL
                        }
                        statusMessage = null
                    }
                    emit()
                } catch (t: Throwable) {
                    synchronized(lock) {
                        modelState = ModelState.ERROR
                        statusMessage = "Letöltési hiba: ${t.message}"
                    }
                    emit()
                }
            }
        }
    }

    private fun clearLoadInProgressMarker() {
        appContext.getSharedPreferences("vorqi_settings", Context.MODE_PRIVATE)
            .edit().putBoolean(KEY_MODEL_LOAD_IN_PROGRESS, false)
            .remove(KEY_MODEL_LOAD_IN_PROGRESS_MODEL).commit()
    }

    private fun isMeteredConnection(): Boolean {
        val cm = appContext.getSystemService(
            Context.CONNECTIVITY_SERVICE
        ) as ConnectivityManager
        return cm.isActiveNetworkMetered
    }

    // ------------------------------------------------------- Üzenetküldés

    fun sendMessage(text: String, voice: Boolean): Map<String, Any?> {
        val trimmed = text.trim()
        if (trimmed.isEmpty()) return snapshot()
        synchronized(lock) {
            if (generating) {
                // Generálás közben érkező kérdés nem vész el: buborék
                // azonnal látszik, válasz sorban utána jön.
                history.add(ChatTurn(fromUser = true, text = trimmed))
                saveHistoryLocked()
                pendingQuestions.addLast(
                    PendingQuestion(trimmed, voice, alreadyShown = true)
                )
            } else {
                sendMessageLocked(trimmed, alreadyShown = false, voice = voice)
            }
        }
        emit()
        return snapshot()
    }

    /**
     * A tesztapp sendMessage-ének minden ága. Hívója tartja a lockot,
     * kivéve a generálás korutinját, ami maga szinkronizál.
     */
    private fun sendMessageLocked(
        text: String,
        alreadyShown: Boolean,
        voice: Boolean
    ) {
        if (voice) voiceReplyPending = true
        if (!alreadyShown) {
            transientUserMessage = null
            transientAssistantMessage = null
            // Kifejezetten megadott tartós preferencia helyi megjegyzése.
            ConversationStore.extractMemory(text)?.let { memory ->
                currentGuidedNode = null
                history.add(ChatTurn(fromUser = true, text = text))
                conversationStore.addMemory(memory)
                saveHistoryLocked()
                addAssistantMessageLocked(ui.memorySaved)
                avatarState.onWaitingForUser()
                return
            }
        }
        // Érthetőség-előszűrő: érthető ékezet nélküli/elütéses kérdésnél
        // soha nem kérünk ékezetet. Első érthetetlen üzenetnél udvarias
        // pontosítás, másodiknál egymásra épülő opciós vezetés. A dátum-,
        // idő- és direkt válaszok is itt dőlnek el (ChatController).
        when (val decision = chatController.onFreeText(text)) {
            ChatController.InputDecision.DeleteConversation -> {
                currentGuidedNode = null
                if (!alreadyShown) transientUserMessage = text
                confirmDelete = true
                if (voice) stopVoiceLocked()
                return
            }
            is ChatController.InputDecision.DirectReply -> {
                currentGuidedNode = null
                addUserTurnLocked(text, alreadyShown)
                addAssistantMessageLocked(decision.text)
                avatarState.onWaitingForUser()
                return
            }
            is ChatController.InputDecision.AskClarification -> {
                currentGuidedNode = null
                addUserTurnLocked(text, alreadyShown)
                addAssistantMessageLocked(decision.text)
                avatarState.onWaitingForUser()
                return
            }
            is ChatController.InputDecision.ShowOptions -> {
                addUserTurnLocked(text, alreadyShown)
                // Nem magyar nyelven is megjelennek az opciók (a
                // tesztapp ott csak pontosítást kért, opciók nélkül).
                if (voice) suppressVoiceReplyOnce = true
                addAssistantMessageLocked(
                    if (decision.localized) decision.node.prompt
                    else ui.chooseHelp + decision.node.prompt
                )
                avatarState.onWaitingForUser()
                currentGuidedNode = decision.node
                if (voice) speakGuidedNodeLocked(decision.node)
                return
            }
            ChatController.InputDecision.Proceed -> {
                // Érthető szabad szöveg bármikor megszakítja az opciós
                // vezetést; a számlálót a vezérlő már nullázta.
                currentGuidedNode = null
            }
        }
        if (modelState != ModelState.READY || !llm.isReady) {
            addUserTurnLocked(text, alreadyShown)
            if (downloader.isModelReady()) {
                // A modellfájl megvan: soha nem kérünk újra letöltést.
                // A kérdés sorba kerül és betöltés után automatikusan lefut.
                pendingQuestions.addLast(
                    PendingQuestion(text, voice, alreadyShown = true)
                )
                queuedNotice = true
                statusMessage = ui.loadingModel
                if (voice) {
                    notifyVoiceReplyLocked(ui.queuedMessage, keepPending = true)
                }
                if (!loadCrashedPreviously) initializeModelLocked()
            } else {
                modelState = ModelState.NO_MODEL
                statusMessage = "Először töltsd le az AI-modellt Wi-Fi-n."
                addAssistantMessageLocked(
                    "A kérdésedet értettem, de az AI-modell még nincs " +
                        "letöltve. Töltsd le Wi-Fi-n, utána válaszolok!"
                )
            }
            return
        }
        startGenerationLocked(text, alreadyShown, voice)
    }

    private fun addUserTurnLocked(text: String, alreadyShown: Boolean) {
        if (alreadyShown) return
        history.add(ChatTurn(fromUser = true, text = text))
        saveHistoryLocked()
    }

    private fun addAssistantMessageLocked(text: String) {
        history.add(ChatTurn(fromUser = false, text = text))
        saveHistoryLocked()
        if (suppressVoiceReplyOnce) {
            suppressVoiceReplyOnce = false
        } else {
            notifyVoiceReplyLocked(text)
        }
    }

    private fun startGenerationLocked(
        text: String,
        alreadyShown: Boolean,
        voice: Boolean
    ) {
        generating = true
        queuedNotice = false
        transientAssistantMessage = null
        avatarState.onGenerationStarted()
        addUserTurnLocked(text, alreadyShown)
        streamingText = "…"
        statusMessage = null

        // Témaváltáskor a korábbi téma ne szennyezze a választ:
        // a modellkontextus korlátozott, aktuális témához igazított
        // előzménnyel épül újra minden küldés előtt. Az összefoglaló
        // külön helyet kap, hogy ne essen ki a kontextusablakból.
        val priorHistory = if (
            history.lastOrNull()?.let { it.fromUser && it.text == text } == true
        ) history.dropLast(1) else history.toList()
        val summary = conversationStore.active()?.summary.orEmpty()
        val contextTurns = ContextPolicy.historyFor(text, priorHistory)
        val resetTurns = if (summary.isBlank()) {
            contextTurns
        } else {
            listOf(ChatTurn(fromUser = false, text = summary)) +
                contextTurns.takeLast(ContextPolicy.MAX_TURNS - 1)
        }
        val generationLanguage = language
        val generationWikiEnabled = wikiEnabled

        generationJob = scope.launch {
            var finalText = ""
            try {
                withContext(Dispatchers.IO) {
                    runCatching {
                        llm.resetContext(resetTurns, generationLanguage)
                    }
                }
                // Wikipédiás mód extrának: általános tényszerű kérdésnél
                // először a választott nyelvű, majd magyar/angol
                // Wikipédián keresünk. Hiba, timeout vagy találathiány
                // esetén csendes offline tartalék, hibaüzenet-zaj nélkül.
                var article: WikiArticle? = null
                var externalContext: String? = null
                when (WikipediaPolicy.decision(text, generationWikiEnabled)) {
                    WikipediaPolicy.Decision.SEARCH -> {
                        synchronized(lock) { streamingText = ui.searching }
                        emit()
                        article = withContext(Dispatchers.IO) {
                            runCatching {
                                wikipedia.search(text, generationLanguage)
                            }.getOrNull()
                        }
                        externalContext = article?.let {
                            WikipediaPolicy.promptFor(text, it, generationLanguage)
                        }
                    }
                    WikipediaPolicy.Decision.OFFLINE_FRESH -> {
                        externalContext = WikipediaPolicy.freshInfoPrompt(
                            text, generationLanguage
                        )
                    }
                    WikipediaPolicy.Decision.OFFLINE -> Unit
                }
                // Megjegyzett preferenciák kontextusa; személyes adat
                // Wikipédiára nem ment ki, csak a keresőkifejezés.
                val memoryContext = synchronized(lock) {
                    ConversationStore.memoryContext(conversationStore.memories())
                }
                val questionBlock = "A felhasználó kérdése: " + text +
                    "\nVálaszolj " + generationLanguage.englishName +
                    " nyelven (" + generationLanguage.nativeName + ")."
                val baseContext = if (memoryContext == null) {
                    externalContext
                } else {
                    memoryContext + "\n\n" +
                        (externalContext
                            ?: KnowledgeRetriever.contextFor(text)
                            ?: questionBlock)
                }
                // Élő hangban a prompt mindig tartalmazza magát a
                // kérdést is, kontextus nélkül sem vész el.
                val finalContext = if (voice) {
                    (baseContext
                        ?: KnowledgeRetriever.contextFor(text)
                        ?: questionBlock) +
                        "\nÉlő hangcsevegés: legfeljebb két rövid, " +
                        "természetes mondatban válaszolj, felolvasásra " +
                        "alkalmasan, URL és forráslink nélkül."
                } else {
                    baseContext
                }
                llm.send(text, finalContext).collect { partial ->
                    finalText = ResponsePolicy.cleanMarkdown(partial)
                    synchronized(lock) {
                        streamingText = finalText.ifEmpty { "…" }
                    }
                    emitThrottled()
                }
                if (finalText.isBlank()) finalText = ui.errorAnswer
                // Forrásjelölés kattintható Wikipédia-linkkel a válasz végén.
                article?.let { found ->
                    finalText = finalText + "\n\n" +
                        found.sourceLineWithUrl(generationLanguage)
                }
                synchronized(lock) {
                    streamingText = null
                    history.add(ChatTurn(fromUser = false, text = finalText))
                    saveHistoryLocked()
                    notifyVoiceReplyLocked(finalText)
                    avatarState.onGenerationFinished()
                    statusMessage = null
                }
                scheduleAvatarDoneReset()
                emit()
            } catch (e: CancellationException) {
                // Megszakítás (pl. csevegéstörlés) nem hibaüzenet.
                synchronized(lock) {
                    streamingText = null
                    avatarState.reset()
                }
                emit()
            } catch (t: Throwable) {
                synchronized(lock) {
                    streamingText = null
                    avatarState.reset()
                    transientAssistantMessage =
                        "Hiba történt a válaszadás közben: ${t.message}"
                    notifyVoiceReplyLocked(ui.errorAnswer)
                    statusMessage = "Hiba: ${t.message}"
                }
                emit()
            } finally {
                synchronized(lock) { generating = false }
                emit()
                drainPendingQuestions()
            }
        }
    }

    private fun scheduleAvatarDoneReset() {
        scope.launch {
            delay(1600)
            synchronized(lock) { avatarState.onDoneShown() }
            emit()
        }
    }

    /** Betöltés/generálás közben sorba tett kérdések lefuttatása. */
    private fun drainPendingQuestions() {
        val next: PendingQuestion
        synchronized(lock) {
            if (generating || modelState != ModelState.READY) return
            if (pendingQuestions.isEmpty()) return
            next = pendingQuestions.removeFirst()
            queuedNotice = false
            sendMessageLocked(next.text, next.alreadyShown, next.voice)
        }
        emit()
    }

    // ------------------------------------------------------ Opcióvezetés

    fun selectOption(optionId: String): Map<String, Any?> {
        synchronized(lock) {
            val node = currentGuidedNode
            val option = optionId.toIntOrNull()?.let { node?.options?.getOrNull(it) }
            if (option != null && !generating) {
                onGuidedOptionSelectedLocked(option, voice = false)
            }
        }
        emit()
        return snapshot()
    }

    /** Opciók felolvasása élő módban, számozva, koppintás nélkül is. */
    private fun speakGuidedNodeLocked(node: GuidedQuestionFlow.Node) {
        if (voiceState.mode != VoiceMode.LIVE) return
        voiceReplyPending = true
        val optionsText = node.options
            .filter { it.action == GuidedQuestionFlow.Action.NONE }
            .mapIndexed { index, option -> "${index + 1}. ${option.label}" }
            .joinToString(". ")
        notifyVoiceReplyLocked(node.prompt + " " + optionsText)
    }

    private fun onGuidedOptionSelectedLocked(
        option: GuidedQuestionFlow.Option,
        voice: Boolean
    ) {
        if (generating) return
        currentGuidedNode = null
        history.add(ChatTurn(fromUser = true, text = option.label))
        saveHistoryLocked()
        when (val selection = chatController.onOptionSelected(option)) {
            is ClarificationSession.Selection.NextNode -> {
                if (voice) suppressVoiceReplyOnce = true
                addAssistantMessageLocked(selection.node.prompt)
                currentGuidedNode = selection.node
                if (voice) speakGuidedNodeLocked(selection.node)
            }
            is ClarificationSession.Selection.FinalQuestion -> {
                // A választásokból összeállt érthető kérdés megy a
                // tudásbázishoz és a modellhez; a felhasználói buborék
                // már látszik (opciócímke), nem duplázzuk.
                sendMessageLocked(
                    selection.question, alreadyShown = true, voice = voice
                )
            }
            ClarificationSession.Selection.WriteOwnWords -> {
                if (voice) voiceReplyPending = true
                addAssistantMessageLocked(ui.writeOwnWords)
            }
            ClarificationSession.Selection.BackToRoot -> {
                val root = GuidedQuestionFlow.node(GuidedQuestionFlow.ROOT_ID)
                if (voice) suppressVoiceReplyOnce = true
                addAssistantMessageLocked(root.prompt)
                currentGuidedNode = root
                if (voice) speakGuidedNodeLocked(root)
            }
        }
    }

    // --------------------------------------------------------- Csevegések

    /** Új csevegés: a régiek megmaradnak a listában. */
    fun newChat(): Map<String, Any?> {
        synchronized(lock) {
            if (!generating) {
                stopVoiceLocked()
                saveHistoryLocked()
                conversationStore.startNew()
                history.clear()
                clearTransientLocked()
                chatController.session.registerUnderstood()
                runCatching { llm.resetContext(emptyList(), language) }
                avatarState.onWaitingForUser()
            }
        }
        emit()
        return snapshot()
    }

    /** Régi csevegés megnyitása és folytatása kontextus-emlékezettel. */
    fun openConversation(id: String): Map<String, Any?> {
        synchronized(lock) {
            if (!generating) {
                stopVoiceLocked()
                saveHistoryLocked()
                val conversation = conversationStore.open(id)
                if (conversation != null) {
                    history.clear()
                    history.addAll(conversation.turns)
                    clearTransientLocked()
                    chatController.session.registerUnderstood()
                    runCatching {
                        llm.resetContext(contextTurnsFor(conversation), language)
                    }
                    avatarState.onWaitingForUser()
                }
            }
        }
        emit()
        return snapshot()
    }

    private fun clearTransientLocked() {
        currentGuidedNode = null
        queuedNotice = false
        transientUserMessage = null
        transientAssistantMessage = null
        confirmDelete = false
    }

    /**
     * Kontextus folytatáshoz: helyi összefoglaló a régebbi körökről és
     * korlátozott utolsó körök. Az összefoglaló külön helyet kap az
     * ablakban, hogy a takeLast ne dobja ki.
     */
    private fun contextTurnsFor(conversation: Conversation): List<ChatTurn> {
        return if (conversation.summary.isBlank()) {
            conversation.turns.takeLast(ContextPolicy.MAX_TURNS)
        } else {
            listOf(ChatTurn(fromUser = false, text = conversation.summary)) +
                conversation.turns.takeLast(ContextPolicy.MAX_TURNS - 1)
        }
    }

    private fun contextTurnsForActive(): List<ChatTurn> {
        val active = conversationStore.active() ?: return history.toList()
            .takeLast(ContextPolicy.MAX_TURNS)
        return contextTurnsFor(active)
    }

    /**
     * Törlésparancs („töröld a beszélgetést”) megerősítése: a
     * snapshot confirmDelete mezője jelzi a felületnek, hogy
     * megerősítést kell kérnie; a válasz ide érkezik vissza.
     */
    fun confirmDeleteConversation(confirmed: Boolean): Map<String, Any?> {
        synchronized(lock) {
            if (confirmDelete) {
                confirmDelete = false
                transientUserMessage = null
                if (confirmed) {
                    deleteConversationLocked(conversationStore.active()?.id)
                }
            }
        }
        emit()
        return snapshot()
    }

    /** Egy csevegés törlése (a felület előtte megerősítést kér). */
    fun deleteConversation(id: String): Map<String, Any?> {
        synchronized(lock) { deleteConversationLocked(id) }
        emit()
        return snapshot()
    }

    private fun deleteConversationLocked(id: String?) {
        if (id == null) return
        val wasActive = conversationStore.active()?.id == id
        conversationStore.delete(id)
        if (!wasActive) return
        stopVoiceLocked()
        generationJob?.cancel()
        runCatching { llm.cancel() }
        generating = false
        streamingText = null
        pendingQuestions.clear()
        clearTransientLocked()
        val next = conversationStore.active()
        history.clear()
        if (next != null) history.addAll(next.turns)
        chatController.session.registerUnderstood()
        runCatching {
            llm.resetContext(
                next?.let { contextTurnsFor(it) } ?: emptyList(), language
            )
        }
        if (history.isEmpty()) {
            addAssistantMessageLocked(ui.deletedMessage)
        }
        avatarState.onWaitingForUser()
    }

    /** Összes csevegés és emlék törlése (felületi megerősítés után). */
    fun deleteAllChats(): Map<String, Any?> {
        synchronized(lock) {
            stopVoiceLocked()
            generationJob?.cancel()
            runCatching { llm.cancel() }
            generating = false
            streamingText = null
            pendingQuestions.clear()
            conversationStore.deleteAll()
            history.clear()
            clearTransientLocked()
            chatController.session.registerUnderstood()
            runCatching { llm.resetContext(emptyList(), language) }
            addAssistantMessageLocked(ui.deletedMessage)
            avatarState.onWaitingForUser()
        }
        emit()
        return snapshot()
    }

    /** Csak a megjegyzett preferenciák (emlékek) törlése. */
    fun deleteMemories(): Map<String, Any?> {
        synchronized(lock) { conversationStore.clearMemories() }
        emit()
        return snapshot()
    }

    // ---------------------------------------------------------- Beállítás

    /** Nyelvváltás: megmarad újraindítás után, válasznyelv is vált. */
    fun setLanguage(code: String): Map<String, Any?> {
        synchronized(lock) {
            stopVoiceLocked()
            language = Languages.byCode(code)
            chatController.language = language
            appContext.getSharedPreferences("vorqi_settings", Context.MODE_PRIVATE)
                .edit().putString("language_code", language.code).apply()
            // Régi nyelvű opciók ne maradjanak a felületen.
            currentGuidedNode = null
            chatController.session.registerUnderstood()
            mainHandler.post { applyVoiceSettings() }
        }
        emit()
        return snapshot()
    }

    /** Internetes (Wikipédiás) mód ki/be kapcsolása; alapból bekapcsolva. */
    fun setWikipedia(enabled: Boolean): Map<String, Any?> {
        synchronized(lock) {
            wikiEnabled = enabled
            appContext.getSharedPreferences("vorqi_settings", Context.MODE_PRIVATE)
                .edit().putBoolean("wikipedia_enabled", wikiEnabled).apply()
        }
        emit()
        return snapshot()
    }

    /**
     * VORQI hangjának beállítása: csak a nem (férfi/női) választható.
     * A pitch/rate paraméter a régi felület kompatibilitása miatt marad,
     * értéke nem befolyásolja a hangot (mindig alapérték).
     */
    fun setVoiceSettings(
        gender: String,
        pitch: Double,
        rate: Double
    ): Map<String, Any?> {
        synchronized(lock) {
            voiceGender = if (gender == "female") "female" else "male"
            appContext.getSharedPreferences("vorqi_settings", Context.MODE_PRIVATE)
                .edit()
                .putString("voice_gender", voiceGender)
                .remove("voice_pitch")
                .remove("voice_rate")
                .apply()
        }
        mainHandler.post { applyVoiceSettings() }
        emit()
        return snapshot()
    }

    /** Rövid hangminta a választott nyelven, az aktuális hanggal. */
    fun previewVoice(): Map<String, Any?> {
        val sample = VoiceText.previewSample(
            synchronized(lock) { language }
        )
        mainHandler.post {
            if (!ttsReady || textToSpeech == null) {
                synchronized(lock) { pendingSpeechText = sample }
                if (textToSpeech == null) initTextToSpeech()
            } else {
                applyVoiceSettings()
                textToSpeech?.speak(
                    sample, TextToSpeech.QUEUE_FLUSH, null, "vorqi-preview"
                )
            }
        }
        return snapshot()
    }

    /**
     * A választott nyelv és nem beszédhangjának kiválasztása a telefon
     * hangjai közül; ha nincs egyértelműen megfelelő hang, a
     * hangmagasság finom eltolása ad férfi/női jelleget tartalékként.
     * A beszédsebesség mindig alapérték.
     */
    private fun applyVoiceSettings() {
        val tts = textToSpeech ?: return
        if (!ttsReady) return
        val gender: String
        val currentLanguage: AppLanguage
        synchronized(lock) {
            gender = voiceGender
            currentLanguage = language
        }
        val locale = VoiceText.locale(currentLanguage)
        tts.language = locale
        var matchedVoice = false
        runCatching {
            val candidates = tts.voices?.filter {
                it.locale?.language == locale.language
            }.orEmpty()
            // Csak kifejezett nemjelölés számít találatnak. A hu/de
            // hangkódok (pl. hu-hu-x-..., de-de-x-...) nem árulják el a
            // nemet; a korábbi laza részszó-hint-ek
            // téves egyezést adhattak, ilyenkor a hangmagasság-tartalék
            // kikapcsolt, és férfi választásnál is női/alap hang szólt.
            val hints = if (gender == "female") {
                listOf("#female", "_female", "-female", " female",
                    "weiblich", "női")
            } else {
                listOf("#male", "_male", "-male", " male",
                    "männlich", "férfi")
            }
            val opposite = if (gender == "female") {
                listOf("#male", "_male", "-male", " male",
                    "männlich", "férfi")
            } else {
                listOf("#female", "_female", "-female", " female",
                    "weiblich", "női")
            }
            val chosen = candidates.firstOrNull { voice ->
                val name = voice.name.lowercase()
                hints.any { name.contains(it) } &&
                    opposite.none { name.contains(it) }
            }
            if (chosen != null) {
                tts.voice = chosen
                matchedVoice = true
            }
        }
        // Kifejezett nemű hang híján erősebb eltolás ad hallható
        // férfi/női jelleget (hu/de esetén ez a jellemző út).
        val genderFactor = when {
            matchedVoice -> 1.0f
            gender == "female" -> 1.28f
            else -> 0.72f
        }
        tts.setPitch(genderFactor)
        tts.setSpeechRate(1.0f)
    }

    /** Avatár figyelése: a felület jelzi, van-e szöveg a beviteli mezőben. */
    fun setInputActive(hasText: Boolean): Map<String, Any?> {
        synchronized(lock) { avatarState.onUserTyping(hasText) }
        emit()
        return snapshot()
    }

    // ---------------------------------------------------------- Hangfunkciók

    private fun initTextToSpeech() {
        if (textToSpeech != null) return
        textToSpeech = TextToSpeech(appContext) { status ->
            ttsReady = status == TextToSpeech.SUCCESS
            if (ttsReady) {
                textToSpeech?.language = VoiceText.locale(
                    synchronized(lock) { language }
                )
                textToSpeech?.setOnUtteranceProgressListener(
                    object : UtteranceProgressListener() {
                        override fun onStart(utteranceId: String?) = Unit
                        override fun onDone(utteranceId: String?) {
                            mainHandler.post { onSpeechFinished() }
                        }
                        @Deprecated("Deprecated in Java")
                        override fun onError(utteranceId: String?) {
                            mainHandler.post { onSpeechFinished() }
                        }
                        override fun onError(utteranceId: String?, errorCode: Int) {
                            mainHandler.post { onSpeechFinished() }
                        }
                    }
                )
                val pending = synchronized(lock) {
                    pendingSpeechText.also { pendingSpeechText = null }
                }
                pending?.let { speakText(it) }
            }
        }
    }

    private fun hasMicPermission(): Boolean =
        appContext.checkSelfPermission(Manifest.permission.RECORD_AUDIO) ==
            PackageManager.PERMISSION_GRANTED

    fun startDictation(): Map<String, Any?> {
        synchronized(lock) {
            if (generating) return snapshot()
            if (voiceState.mode == VoiceMode.DICTATION) {
                stopVoiceLocked()
                statusMessage = null
                emit()
                return snapshot()
            }
            if (hasMicPermission()) {
                beginDictationLocked()
            } else {
                // Engedély csak használatkor; addig a felület a
                // magyarázatot mutatja státuszként.
                statusMessage = voiceUi.permissionTitle
                scope.launch {
                    val granted = runCatching { requestMicPermission() }
                        .getOrDefault(false)
                    synchronized(lock) {
                        if (granted) {
                            beginDictationLocked()
                        } else {
                            voiceState.onPermissionDenied()
                            statusMessage = voiceUi.permissionDenied
                            avatarState.onWaitingForUser()
                        }
                    }
                    emit()
                }
            }
        }
        emit()
        return snapshot()
    }

    private fun beginDictationLocked() {
        if (!SpeechRecognizer.isRecognitionAvailable(appContext)) {
            voiceState.onError()
            statusMessage = voiceUi.recognizerUnavailable
            avatarState.onWaitingForUser()
            return
        }
        stopVoiceLocked()
        voiceTranscript = ""
        voiceState.startDictation()
        avatarState.onVoiceListening()
        statusMessage = voiceUi.listening
        startRecognizerLocked()
    }

    fun startLive(): Map<String, Any?> {
        synchronized(lock) {
            if (generating) return snapshot()
            stopVoiceLocked()
            voiceState.startLive()
            avatarState.onVoiceListening()
            voiceTranscript = ""
            statusMessage = voiceUi.listening
            if (hasMicPermission()) {
                beginLiveLocked()
            } else {
                statusMessage = voiceUi.permissionTitle
                scope.launch {
                    val granted = runCatching { requestMicPermission() }
                        .getOrDefault(false)
                    synchronized(lock) {
                        if (voiceState.mode == VoiceMode.LIVE) {
                            if (granted) {
                                beginLiveLocked()
                            } else {
                                voiceState.onPermissionDenied()
                                statusMessage = voiceUi.permissionDenied
                                avatarState.onWaitingForUser()
                            }
                        }
                    }
                    emit()
                }
            }
        }
        emit()
        return snapshot()
    }

    private fun beginLiveLocked() {
        if (!SpeechRecognizer.isRecognitionAvailable(appContext)) {
            voiceState.onError()
            statusMessage = voiceUi.recognizerUnavailable
            avatarState.onWaitingForUser()
            return
        }
        // Köszönés a tárolt csevegésbe is bekerül, majd hallgatunk
        // (felolvasás után onSpeechFinished indítja a felismerőt).
        voiceReplyPending = true
        addAssistantMessageLocked(voiceUi.liveGreeting)
    }

    /** Némítás/megszakítás élő módban (felolvasás vagy hallgatás). */
    fun liveAction(): Map<String, Any?> {
        synchronized(lock) {
            when (voiceState.phase) {
                VoicePhase.SPEAKING -> {
                    mainHandler.post { textToSpeech?.stop() }
                    voiceState.interruptSpeech()
                    avatarState.onVoiceListening()
                    statusMessage = voiceUi.listening
                    voiceTranscript = ""
                    startRecognizerLocked()
                }
                VoicePhase.LISTENING -> {
                    cancelRecognizerLocked()
                    voiceState.onError()
                    avatarState.onWaitingForUser()
                    statusMessage = voiceUi.tapToTalk
                }
                VoicePhase.ERROR, VoicePhase.PERMISSION_DENIED,
                VoicePhase.IDLE -> {
                    if (voiceState.mode != VoiceMode.LIVE) {
                        // Engedélyhiány után újraindítás engedélykéréssel.
                        // A lockot a startLive újra felveszi (reentráns).
                        startLive()
                        return snapshot()
                    }
                    if (!hasMicPermission()) {
                        startLive()
                        return snapshot()
                    }
                    voiceState.retryListening()
                    avatarState.onVoiceListening()
                    statusMessage = voiceUi.listening
                    voiceTranscript = ""
                    startRecognizerLocked()
                }
                VoicePhase.THINKING -> Unit
            }
        }
        emit()
        return snapshot()
    }

    fun stopVoice(): Map<String, Any?> {
        synchronized(lock) { stopVoiceLocked() }
        emit()
        return snapshot()
    }

    private fun stopVoiceLocked() {
        voiceSession++
        cancelRecognizerLocked()
        mainHandler.post { textToSpeech?.stop() }
        pendingSpeechText = null
        voiceReplyPending = false
        voiceState.stop()
        voiceTranscript = ""
        avatarState.onWaitingForUser()
        if (modelState == ModelState.READY ||
            statusMessage == voiceUi.listening ||
            statusMessage == voiceUi.speaking ||
            statusMessage == voiceUi.thinking
        ) {
            statusMessage = null
        }
    }

    private fun cancelRecognizerLocked() {
        val recognizer = speechRecognizer
        speechRecognizer = null
        if (recognizer != null) {
            mainHandler.post {
                runCatching { recognizer.cancel() }
                runCatching { recognizer.destroy() }
            }
        }
    }

    private fun startRecognizerLocked() {
        // TTS alatt a felismerő nem fut: VORQI nem hallgatja vissza magát.
        if (!voiceState.recognizerShouldRun) return
        if (!SpeechRecognizer.isRecognitionAvailable(appContext)) {
            onVoiceErrorLocked(voiceUi.recognizerUnavailable)
            return
        }
        val session = ++voiceSession
        val recognizerLanguage = language
        mainHandler.post {
            synchronized(lock) {
                if (session != voiceSession ||
                    !voiceState.recognizerShouldRun
                ) {
                    return@post
                }
                speechRecognizer?.let { old ->
                    runCatching { old.destroy() }
                }
                val recognizer = SpeechRecognizer.createSpeechRecognizer(appContext)
                speechRecognizer = recognizer
                recognizer.setRecognitionListener(object : RecognitionListener {
                    override fun onReadyForSpeech(params: Bundle?) = Unit
                    override fun onBeginningOfSpeech() = Unit
                    override fun onRmsChanged(rmsdB: Float) = Unit
                    override fun onBufferReceived(buffer: ByteArray?) = Unit
                    override fun onEndOfSpeech() = Unit
                    override fun onError(error: Int) {
                        synchronized(lock) {
                            if (session != voiceSession) return
                            if (voiceState.phase != VoicePhase.LISTENING) return
                            val message = when (error) {
                                SpeechRecognizer.ERROR_NO_MATCH,
                                SpeechRecognizer.ERROR_SPEECH_TIMEOUT ->
                                    voiceUi.noSpeech
                                SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS ->
                                    voiceUi.permissionDenied
                                SpeechRecognizer.ERROR_LANGUAGE_NOT_SUPPORTED,
                                SpeechRecognizer.ERROR_LANGUAGE_UNAVAILABLE ->
                                    voiceUi.recognizerUnavailable
                                else -> voiceUi.recognitionError
                            }
                            onVoiceErrorLocked(message)
                        }
                        emit()
                    }
                    override fun onResults(results: Bundle?) {
                        val text = results
                            ?.getStringArrayList(
                                SpeechRecognizer.RESULTS_RECOGNITION
                            )
                            ?.firstOrNull()
                            ?.trim()
                            .orEmpty()
                        synchronized(lock) {
                            if (session != voiceSession) return
                            if (text.isEmpty()) {
                                onVoiceErrorLocked(voiceUi.noSpeech)
                            } else {
                                onVoiceFinalLocked(text)
                            }
                        }
                        emit()
                    }
                    override fun onPartialResults(partialResults: Bundle?) {
                        val text = partialResults
                            ?.getStringArrayList(
                                SpeechRecognizer.RESULTS_RECOGNITION
                            )
                            ?.firstOrNull()
                            ?.trim()
                            .orEmpty()
                        if (text.isEmpty()) return
                        synchronized(lock) {
                            if (session != voiceSession) return
                            onVoicePartialLocked(text)
                        }
                    }
                    override fun onEvent(eventType: Int, params: Bundle?) = Unit
                })
                val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                    putExtra(
                        RecognizerIntent.EXTRA_LANGUAGE_MODEL,
                        RecognizerIntent.LANGUAGE_MODEL_FREE_FORM
                    )
                    putExtra(
                        RecognizerIntent.EXTRA_LANGUAGE,
                        VoiceText.locale(recognizerLanguage).toLanguageTag()
                    )
                    putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
                    putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
                    putExtra(
                        RecognizerIntent.EXTRA_CALLING_PACKAGE,
                        appContext.packageName
                    )
                }
                runCatching { recognizer.startListening(intent) }
                    .onFailure {
                        synchronized(lock) {
                            if (session == voiceSession) {
                                onVoiceErrorLocked(voiceUi.recognizerUnavailable)
                            }
                        }
                        emit()
                    }
            }
        }
    }

    private fun onVoicePartialLocked(text: String) {
        voiceState.onPartial(text)
        voiceTranscript = text
        when (voiceState.mode) {
            VoiceMode.DICTATION -> {
                emitDictation(text, false)
                emitThrottled()
            }
            VoiceMode.LIVE -> {
                statusMessage = voiceUi.listening
                emitThrottled()
            }
            VoiceMode.OFF -> Unit
        }
    }

    private fun onVoiceFinalLocked(text: String) {
        val mode = voiceState.mode
        voiceState.onFinal(text)
        voiceSession++
        cancelRecognizerLocked()
        voiceTranscript = text
        when (mode) {
            VoiceMode.DICTATION -> {
                emitDictation(text, true)
                statusMessage = null
                avatarState.onWaitingForUser()
            }
            VoiceMode.LIVE -> {
                statusMessage = voiceUi.thinking
                avatarState.onGenerationStarted()
                val option = currentGuidedNode?.let { node ->
                    VoiceTextPolicy.matchOption(text, node.options)
                }
                if (option != null && !generating) {
                    onGuidedOptionSelectedLocked(option, voice = true)
                } else if (generating) {
                    // Generálás közbeni hangkérdés sem vész el.
                    history.add(ChatTurn(fromUser = true, text = text))
                    saveHistoryLocked()
                    pendingQuestions.addLast(
                        PendingQuestion(text, voice = true, alreadyShown = true)
                    )
                    voiceReplyPending = true
                } else {
                    sendMessageLocked(text, alreadyShown = false, voice = true)
                }
            }
            VoiceMode.OFF -> Unit
        }
    }

    private fun onVoiceErrorLocked(message: String) {
        voiceState.onError()
        voiceSession++
        cancelRecognizerLocked()
        statusMessage = message
        avatarState.onWaitingForUser()
    }

    /** Válasz felolvasása élő módban; forrás-URL nem hangzik el. */
    private fun notifyVoiceReplyLocked(
        text: String,
        keepPending: Boolean = false
    ) {
        if (voiceState.mode != VoiceMode.LIVE || !voiceReplyPending) return
        if (!keepPending) voiceReplyPending = false
        val spoken = VoiceTextPolicy.forSpeech(text, language)
        mainHandler.post { speakText(spoken) }
    }

    private fun speakText(text: String) {
        if (text.isBlank()) {
            onSpeechFinished()
            return
        }
        if (!ttsReady || textToSpeech == null) {
            synchronized(lock) { pendingSpeechText = text }
            if (textToSpeech == null) initTextToSpeech()
            // Ha a TTS nem indul el, ne ragadjon be az élő mód.
            mainHandler.postDelayed({
                val stillPending = synchronized(lock) {
                    if (pendingSpeechText == text &&
                        voiceState.mode == VoiceMode.LIVE
                    ) {
                        pendingSpeechText = null
                        statusMessage = voiceUi.ttsUnavailable
                        true
                    } else {
                        false
                    }
                }
                if (stillPending) {
                    emit()
                    onSpeechFinished()
                }
            }, 2500)
            return
        }
        val currentLanguage = synchronized(lock) { language }
        val result = textToSpeech?.setLanguage(VoiceText.locale(currentLanguage))
        if (result == TextToSpeech.LANG_MISSING_DATA ||
            result == TextToSpeech.LANG_NOT_SUPPORTED
        ) {
            synchronized(lock) {
                statusMessage = voiceUi.ttsUnavailable
                voiceTranscript = text
            }
            emit()
            onSpeechFinished()
            return
        }
        // Felismerő kikapcsolva felolvasás alatt.
        synchronized(lock) {
            voiceSession++
            cancelRecognizerLocked()
            voiceState.onSpeaking()
            avatarState.onSpeaking()
            statusMessage = voiceUi.speaking
            voiceTranscript = text
        }
        emit()
        applyVoiceSettings()
        val spoken = textToSpeech?.speak(
            text, TextToSpeech.QUEUE_FLUSH, null, "vorqi-voice"
        )
        if (spoken == TextToSpeech.ERROR) {
            synchronized(lock) { statusMessage = voiceUi.ttsUnavailable }
            emit()
            onSpeechFinished()
        }
    }

    private fun onSpeechFinished() {
        synchronized(lock) {
            if (voiceState.mode != VoiceMode.LIVE) return
            voiceState.onSpeechFinished()
            avatarState.onVoiceListening()
            statusMessage = voiceUi.listening
            voiceTranscript = ""
            startRecognizerLocked()
        }
        emit()
    }

    // ------------------------------------------------------------ Előzmény

    private fun loadHistory() {
        // Csevegés mód: aktív csevegés betöltése.
        conversationStore.load()
        val active = conversationStore.active() ?: return
        active.turns.forEach { turn ->
            // A régi hibás köszönésválasz és sorbaállítási buborék
            // ne szennyezze tovább a beszélgetést.
            if (!turn.fromUser && (
                    turn.text.contains("felsőoktatási szakosodás") ||
                        turn.text.contains("Az Ön kérdése") ||
                        turn.text.contains("sorba tettem")
                    )
            ) {
                return@forEach
            }
            history.add(
                if (turn.fromUser) turn
                else turn.copy(text = ResponsePolicy.cleanMarkdown(turn.text))
            )
        }
    }

    private fun saveHistoryLocked() {
        conversationStore.saveActive(history.toList())
    }

    /** Modul leállásakor: hang, generálás, letöltés és modell zárása. */
    fun destroy() {
        synchronized(lock) {
            stopVoiceLocked()
            generationJob?.cancel()
            downloadJob?.cancel()
            initializeJob?.cancel()
        }
        mainHandler.post {
            textToSpeech?.shutdown()
            textToSpeech = null
        }
        runCatching { llm.close() }
        scope.cancel()
    }

    private companion object {
        const val KEY_MODEL_LOAD_IN_PROGRESS = "model_load_in_progress"
        const val KEY_MODEL_LOAD_IN_PROGRESS_MODEL =
            "model_load_in_progress_model"
        const val KEY_STRONG_MODEL = "strong_model_enabled"
    }
}
