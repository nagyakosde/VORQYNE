package com.vorqyne.vorqi

import android.content.Context
import com.google.ai.edge.litertlm.Backend
import com.google.ai.edge.litertlm.Content
import com.google.ai.edge.litertlm.Contents
import com.google.ai.edge.litertlm.Conversation
import com.google.ai.edge.litertlm.ConversationConfig
import com.google.ai.edge.litertlm.Engine
import com.google.ai.edge.litertlm.EngineConfig
import com.google.ai.edge.litertlm.Message
import com.google.ai.edge.litertlm.SamplerConfig
import com.google.ai.edge.litertlm.ThinkingConfig
import java.io.File
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.flowOn

data class ChatTurn(val fromUser: Boolean, val text: String)

/**
 * Valódi, készüléken futó LLM (LiteRT-LM + Qwen3-1.7B).
 * Nincs sablonválasz és nincs kulcsszó-alapú válaszrendszer: minden választ
 * a modell generál, a beszélgetés előzményével együtt.
 */
class LlmChat(private val context: Context, private val modelFile: File) : AiEngine {

    private var engine: Engine? = null
    private var conversation: Conversation? = null

    override var backendName: String = ""
        private set

    override val isReady: Boolean get() = conversation != null

    /**
     * Betölti a modellt. Előbb GPU (OpenCL), hiba esetén CPU backend.
     * Háttérszálról hívandó; eltarthat néhány másodpercig.
     */
    override fun initialize(history: List<ChatTurn>) =
        initialize(history, Languages.default)

    /**
     * Betöltés a választott válasznyelvvel: a rendszerutasítás már az
     * első válasznál a felhasználó nyelvén szóljon, ne alapértelmezetten
     * magyarul (a tesztapp hibája volt).
     */
    fun initialize(history: List<ChatTurn>, language: AppLanguage) {
        close()
        val backends = listOf(
            "GPU" to Backend.GPU(),
            "CPU" to Backend.CPU()
        )
        var lastError: Throwable? = null
        for ((name, backend) in backends) {
            try {
                // A LiteRT cache nem a rendszer cacheDir-be megy: azt az
                // Android/Ákos gyorsítótár-törlése bármikor ürítheti, és
                // félkész cache betöltéskor natív hibát okozhat. Saját,
                // filesDir alatti mappa marad meg.
                val cacheDir = File(context.filesDir, "vorqi-cache")
                cacheDir.mkdirs()
                val config = EngineConfig(
                    modelPath = modelFile.absolutePath,
                    backend = backend,
                    cacheDir = cacheDir.absolutePath
                )
                val newEngine = Engine(config)
                // Előbb rögzítjük, hogy initialize() hibája esetén a catch
                // tényleg bezárja; enélkül a GPU motor natív erőforrásai
                // szivárogtak, és a CPU-próba már terhelt állapotban futott.
                engine = newEngine
                newEngine.initialize()
                backendName = name
                conversation = newEngine.createConversation(
                    conversationConfig(history, language)
                )
                return
            } catch (t: Throwable) {
                lastError = t
                runCatching { engine?.close() }
                engine = null
                conversation = null
            }
        }
        throw IllegalStateException(
            "A modell betöltése nem sikerült GPU-val és CPU-val sem: " +
                (lastError?.message ?: "ismeretlen hiba"),
            lastError
        )
    }

    /**
     * Kontextus újraépítése küldés előtt: témaváltáskor üres vagy
     * korlátozott előzménnyel, hogy a korábbi téma ne szennyezze az
     * aktuális választ. A motor (és a letöltött modell) marad.
     */
    override fun resetContext(history: List<ChatTurn>, language: AppLanguage) {
        val eng = engine ?: return
        runCatching { conversation?.close() }
        conversation = eng.createConversation(conversationConfig(history, language))
    }

    private fun conversationConfig(
        history: List<ChatTurn>,
        language: AppLanguage = Languages.default
    ): ConversationConfig {
        // Csak az utolsó körök mennek előzményként, hogy a kontextus ne teljen meg.
        val initial = history.takeLast(ContextPolicy.MAX_TURNS).map { turn ->
            if (turn.fromUser) Message.user(turn.text) else Message.model(turn.text)
        }
        return ConversationConfig(
            systemInstruction = Contents.of(
                ModelConfig.SYSTEM_INSTRUCTION +
                    " A válasz nyelve: ${language.englishName} " +
                    "(${language.nativeName}). Mindig ezen a nyelven " +
                    "válaszolj, kivéve ha a felhasználó kifejezetten " +
                    "más nyelvre kér fordítást; akkor a célnyelven " +
                    "válaszolj. Magadtól ne válts nyelvet."
            ),
            initialMessages = initial,
            samplerConfig = SamplerConfig(topK = 40, topP = 0.92, temperature = 0.55),
            maxOutputToken = 384,
            extraContext = mapOf("enable_thinking" to false),
            thinkingConfig = ThinkingConfig(enableThinking = false)
        )
    }

    /**
     * Streamelt válasz: minden kibocsátott érték az addig elkészült teljes
     * szöveg. A Qwen3 „thinking” módja ki van kapcsolva, hogy a válasz
     * közvetlenül, magyarul érkezzen.
     */
    override fun send(message: String, externalContext: String?): Flow<String> = flow {
        // Determinisztikus előszűrő: csak valóban érthetetlen vagy túl
        // kétértelmű kérdésnél kérünk udvariasan pontosítást, hogy a kis
        // modell ne találjon ki választ. Érthető ékezet nélküli kérdésnél
        // soha nem kérünk ékezetet.
        ResponsePolicy.directReply(message)?.let { reply ->
            emit(reply)
            return@flow
        }
        QuestionClarity.clarificationFor(message)?.let { clarification ->
            emit(clarification)
            return@flow
        }
        val conv = conversation
            ?: throw IllegalStateException("A modell még nincs betöltve.")
        val answer = StringBuilder()
        // VORQYNE-kérdésnél a tudásbázis releváns részei kontextusként mennek
        // a modellnek; random kérdésre általános AI-ként válaszol.
        // Wikipédia-találat esetén a kivonat az extra kontextus, a modell
        // csak abból válaszolhat.
        val prompt = externalContext
            ?: KnowledgeRetriever.contextFor(message)
            ?: message
        conv.sendMessageAsync(
            prompt,
            extraContext = mapOf("enable_thinking" to false)
        ).collect { chunk ->
            // Csak a szöveges tartalmat vesszük át; a külön „thought”
            // csatorna nem kerül a felhasználó elé.
            val text = chunk.contents.contents
                .filterIsInstance<Content.Text>()
                .joinToString("") { it.text }
            if (text.isNotEmpty()) {
                answer.append(text)
                emit(ResponsePolicy.cleanMarkdown(answer.toString()))
            }
        }
        if (answer.isEmpty()) emit("")
    }.flowOn(Dispatchers.IO)

    override fun cancel() {
        runCatching { conversation?.cancelProcess() }
    }

    override fun close() {
        runCatching { conversation?.close() }
        runCatching { engine?.close() }
        conversation = null
        engine = null
        backendName = ""
    }
}
