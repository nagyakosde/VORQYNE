package com.vorqyne.vorqi

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import expo.modules.interfaces.permissions.PermissionsStatus
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.views.ExpoView
import kotlin.coroutines.resume
import kotlinx.coroutines.suspendCancellableCoroutine

/**
 * VORQI Expo natív modul: a React Native felület szerződése.
 *
 * Minden AsyncFunction a teljes állapot-snapshotot adja vissza
 * (Map), és minden állapotváltozáskor "onVorqiEvent" esemény megy
 * ki {type: "state", state: snapshot} formában. Diktáláskor külön
 * {type: "dictation", text, final} esemény érkezik részleges és
 * végleges szöveggel, hogy a felület a beviteli mezőbe írhassa.
 *
 * A logika a [VorqiEngine]-ben van (tesztapp-orchestráció UI nélkül);
 * ez az osztály csak a híd és a natív nézetek (avatár, hanghullám).
 */
class VorqiModule : Module() {

    private var engine: VorqiEngine? = null

    private fun engine(): VorqiEngine {
        engine?.let { return it }
        val context = appContext.reactContext
            ?: appContext.currentActivity
            ?: throw IllegalStateException("VORQI: nincs elérhető Android context.")
        val created = VorqiEngine(
            context = context,
            requestMicPermission = { requestMicPermission() },
            emitState = { state ->
                runCatching {
                    sendEvent(
                        "onVorqiEvent",
                        mapOf("type" to "state", "state" to state)
                    )
                }
            },
            emitDictation = { text, final ->
                runCatching {
                    sendEvent(
                        "onVorqiEvent",
                        mapOf(
                            "type" to "dictation",
                            "text" to text,
                            "final" to final
                        )
                    )
                }
            }
        )
        engine = created
        return created
    }

    /** Mikrofonengedély csak használatkor, az Expo engedélykezelőjén át. */
    private suspend fun requestMicPermission(): Boolean =
        suspendCancellableCoroutine { continuation ->
            val permissions = appContext.permissions
            if (permissions == null) {
                continuation.resume(false)
                return@suspendCancellableCoroutine
            }
            runCatching {
                permissions.askForPermissions(
                    { response ->
                        val granted =
                            response[Manifest.permission.RECORD_AUDIO]?.status ==
                                PermissionsStatus.GRANTED
                        if (continuation.isActive) continuation.resume(granted)
                    },
                    Manifest.permission.RECORD_AUDIO
                )
            }.onFailure {
                if (continuation.isActive) continuation.resume(false)
            }
        }

    override fun definition() = ModuleDefinition {
        Name("Vorqi")

        Events("onVorqiEvent")

        AsyncFunction("getState") {
            engine().snapshot()
        }

        AsyncFunction("initialize") {
            engine().initialize()
        }

        AsyncFunction("setStrongModel") { enabled: Boolean ->
            engine().setStrongModel(enabled)
        }

        AsyncFunction("downloadModel") {
            engine().downloadModel()
        }

        AsyncFunction("sendMessage") { text: String, voice: Boolean ->
            engine().sendMessage(text, voice)
        }

        AsyncFunction("selectOption") { optionId: String ->
            engine().selectOption(optionId)
        }

        AsyncFunction("confirmDeleteConversation") { confirmed: Boolean ->
            engine().confirmDeleteConversation(confirmed)
        }

        AsyncFunction("newChat") {
            engine().newChat()
        }

        AsyncFunction("openConversation") { id: String ->
            engine().openConversation(id)
        }

        AsyncFunction("deleteConversation") { id: String ->
            engine().deleteConversation(id)
        }

        AsyncFunction("deleteAllChats") {
            engine().deleteAllChats()
        }

        AsyncFunction("deleteMemories") {
            engine().deleteMemories()
        }

        AsyncFunction("setLanguage") { code: String ->
            engine().setLanguage(code)
        }

        AsyncFunction("setWikipedia") { enabled: Boolean ->
            engine().setWikipedia(enabled)
        }

        AsyncFunction("startDictation") {
            engine().startDictation()
        }

        AsyncFunction("startLive") {
            engine().startLive()
        }

        AsyncFunction("stopVoice") {
            engine().stopVoice()
        }

        AsyncFunction("liveAction") {
            engine().liveAction()
        }

        AsyncFunction("setVoiceSettings") {
            gender: String, pitch: Double, rate: Double ->
            engine().setVoiceSettings(gender, pitch, rate)
        }

        AsyncFunction("previewVoice") {
            engine().previewVoice()
        }

        AsyncFunction("setInputActive") { hasText: Boolean ->
            engine().setInputActive(hasText)
        }

        View(VorqiAvatarExpoView::class) {
            Name("VorqiAvatarView")

            Prop("state") { view: VorqiAvatarExpoView, state: String ->
                view.setAvatarState(state)
            }
        }

        View(VorqiWaveExpoView::class) {
            Name("VorqiWaveView")

            Prop("phase") { view: VorqiWaveExpoView, phase: String ->
                view.setWavePhase(phase)
            }

            Prop("compact") { view: VorqiWaveExpoView, compact: Boolean ->
                view.setCompact(compact)
            }
        }

        OnDestroy {
            engine?.destroy()
            engine = null
        }
    }
}

/** VORQI avatárja natív nézetként (idle/listening/typing/speaking/done). */
@SuppressLint("ViewConstructor")
class VorqiAvatarExpoView(context: Context, appContext: AppContext) :
    ExpoView(context, appContext) {

    private val avatarView = AvatarView(context).also { view ->
        view.layoutParams = LayoutParams(
            LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT
        )
        addView(view)
    }

    fun setAvatarState(state: String) {
        avatarView.state = when (state) {
            "listening" -> AvatarState.LISTENING
            "typing" -> AvatarState.TYPING
            "speaking" -> AvatarState.SPEAKING
            "done" -> AvatarState.DONE
            else -> AvatarState.IDLE
        }
    }
}

/**
 * Hanghullám natív nézetként
 * (idle/listening/thinking/speaking/error/permission_denied).
 */
@SuppressLint("ViewConstructor")
class VorqiWaveExpoView(context: Context, appContext: AppContext) :
    ExpoView(context, appContext) {

    private val waveView = VoiceWaveView(context).also { view ->
        view.layoutParams = LayoutParams(
            LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT
        )
        addView(view)
    }

    fun setWavePhase(phase: String) {
        waveView.phase = when (phase) {
            "listening" -> VoicePhase.LISTENING
            "thinking" -> VoicePhase.THINKING
            "speaking" -> VoicePhase.SPEAKING
            "error" -> VoicePhase.ERROR
            "permission_denied" -> VoicePhase.PERMISSION_DENIED
            else -> VoicePhase.IDLE
        }
    }

    fun setCompact(compact: Boolean) {
        waveView.compact = compact
    }
}
