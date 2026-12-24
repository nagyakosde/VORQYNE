package com.vorqyne.vorqi

/**
 * VORQI, a VORQYNE Segéd avatárjának állapotgépe, felületfüggetlenül.
 *
 * Ákos végleges döntése: a kis VORQYNE-stílusú VORQI az avatár
 * (kiejtve: vorki), mert jobban mozog, mint az emberi karakter.
 * Nem Muse másolata, és nem a szárnyas V módosítása. Az állapotok
 * később a VORQYNE React Native felületre is átvihetők
 * (idle / listening / typing / done).
 *
 * Állapotok:
 * - IDLE: nyugalmi állapot.
 * - LISTENING: a felhasználó ír — az avatár figyel („Figyelek rád…”).
 * - TYPING: a modell gondolkodik/generál és streamel („Gépel…”).
 * - DONE: válasz kész, rövid visszajelzés, majd vissza IDLE-be.
 *
 * Animáció natívan, rétegelve (AvatarView): figyeléskor VORQI pislog,
 * füle mozog és finoman lebeg; gépeléskor kezei külön mozognak, három
 * pöttyel. Nincs folyamatos ugrálás, az olvasást nem zavarja.
 */
enum class AvatarState(val label: String) {
    IDLE("Figyelek rád…"),
    LISTENING("Figyelek rád…"),
    TYPING("Gépel…"),
    SPEAKING("Beszélek…"),
    DONE("Figyelek rád…")
}

class AvatarStateMachine {

    var state: AvatarState = AvatarState.IDLE
        private set

    private val listeners = mutableListOf<(AvatarState) -> Unit>()

    fun addListener(listener: (AvatarState) -> Unit) {
        listeners.add(listener)
    }

    private fun transition(next: AvatarState) {
        if (state == next) return
        state = next
        listeners.forEach { it(next) }
    }

    /** A felhasználó gépelni kezdett vagy fókuszba került a beviteli mező. */
    fun onUserTyping(hasText: Boolean) {
        if (state == AvatarState.TYPING || state == AvatarState.SPEAKING) return
        transition(if (hasText) AvatarState.LISTENING else AvatarState.IDLE)
    }

    /** A modell generálása/streamelése elindult. */
    fun onGenerationStarted() = transition(AvatarState.TYPING)

    /** A válasz elkészült. */
    fun onGenerationFinished() = transition(AvatarState.DONE)

    /** Élő hangcsevegésben VORQI felolvas: beszélő állapot. */
    fun onSpeaking() = transition(AvatarState.SPEAKING)

    /** Élő hangcsevegésben a felhasználót hallgatjuk. */
    fun onVoiceListening() = transition(AvatarState.LISTENING)

    /** Pontosítás/opcióválasztás vár a felhasználóra: figyelés. */
    fun onWaitingForUser() = transition(AvatarState.LISTENING)

    /** Rövid kész-jelzés után vissza nyugalmi állapotba. */
    fun onDoneShown() {
        if (state == AvatarState.DONE) transition(AvatarState.IDLE)
    }

    fun reset() = transition(AvatarState.IDLE)
}
