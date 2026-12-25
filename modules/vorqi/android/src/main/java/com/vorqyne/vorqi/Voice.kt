package com.vorqyne.vorqi

import java.util.Locale

/**
 * Telefonos hangfunkciók felületfüggetlen állapotgépe és szövegei.
 *
 * A beszédfelismerést az Android SpeechRecognizer, a felolvasást az
 * Android TextToSpeech végzi: nincs fizetős felhős hangszolgáltatás.
 * Ez fordulós hangcsevegés, nem valós idejű hangmodell.
 */
enum class VoiceMode { OFF, DICTATION, LIVE }

enum class VoicePhase {
    IDLE, LISTENING, THINKING, SPEAKING, ERROR, PERMISSION_DENIED
}

class VoiceStateMachine {
    var mode: VoiceMode = VoiceMode.OFF
        private set
    var phase: VoicePhase = VoicePhase.IDLE
        private set
    var partialText: String = ""
        private set

    /** Igaz, ha a felismerőnek futnia kell (TTS alatt soha). */
    val recognizerShouldRun: Boolean
        get() = phase == VoicePhase.LISTENING

    fun startDictation() {
        mode = VoiceMode.DICTATION
        phase = VoicePhase.LISTENING
        partialText = ""
    }

    fun startLive() {
        mode = VoiceMode.LIVE
        phase = VoicePhase.LISTENING
        partialText = ""
    }

    fun onPartial(text: String) {
        if (phase == VoicePhase.LISTENING) partialText = text
    }

    /** Végleges felismert szöveg: élő módban gondolkodás következik. */
    fun onFinal(text: String): String {
        partialText = text
        phase = if (mode == VoiceMode.LIVE) {
            VoicePhase.THINKING
        } else {
            VoicePhase.IDLE
        }
        if (mode == VoiceMode.DICTATION) mode = VoiceMode.OFF
        return text
    }

    fun onSpeaking() {
        if (mode == VoiceMode.LIVE) phase = VoicePhase.SPEAKING
    }

    /** Felolvasás vége vagy megszakítása: újra hallgatunk. */
    fun onSpeechFinished() {
        if (mode == VoiceMode.LIVE) {
            phase = VoicePhase.LISTENING
            partialText = ""
        }
    }

    fun interruptSpeech() = onSpeechFinished()

    fun onError() {
        phase = VoicePhase.ERROR
        if (mode == VoiceMode.DICTATION) mode = VoiceMode.OFF
    }

    fun onPermissionDenied() {
        phase = VoicePhase.PERMISSION_DENIED
        mode = VoiceMode.OFF
    }

    fun retryListening() {
        if (mode == VoiceMode.LIVE) {
            phase = VoicePhase.LISTENING
            partialText = ""
        }
    }

    fun stop() {
        mode = VoiceMode.OFF
        phase = VoicePhase.IDLE
        partialText = ""
    }
}

object VoiceTextPolicy {
    /**
     * Felolvasásra előkészített szöveg: URL és forráslink nem hangzik el,
     * legfeljebb két rövid mondat, hogy élő módban ne olvasson hosszan.
     */
    fun forSpeech(text: String, language: AppLanguage): String {
        var cleaned = ResponsePolicy.cleanMarkdown(text)
        val hadSource = cleaned.contains("http://") ||
            cleaned.contains("https://") ||
            KnowledgeRetriever.normalize(cleaned).contains("forras wikipedia") ||
            KnowledgeRetriever.normalize(cleaned).contains("quelle wikipedia") ||
            KnowledgeRetriever.normalize(cleaned).contains("source wikipedia")
        cleaned = cleaned
            .replace(Regex("https?://\\S+"), "")
            .lines()
            .filterNot { line ->
                val normalized = KnowledgeRetriever.normalize(line)
                normalized.startsWith("forras wikipedia") ||
                    normalized.startsWith("quelle wikipedia") ||
                    normalized.startsWith("source wikipedia")
            }
            .joinToString(" ")
            .replace(Regex("\\s+"), " ")
            .trim()
        val sentences = cleaned.split(Regex("(?<=[.!?])\\s+"))
            .map { it.trim() }
            .filter { it.isNotEmpty() }
        var spoken = sentences.take(2).joinToString(" ")
        if (spoken.length > 320) {
            spoken = spoken.take(317).trimEnd() + "…"
        }
        if (hadSource && spoken.isNotEmpty()) {
            spoken += when (language.code) {
                "de" -> " Die Quelle zeige ich dir im Chat."
                "en" -> " I'll show the source in the chat."
                else -> " A forrást a csevegésben megmutatom."
            }
        }
        return spoken
    }

    /** Hangcsevegésben mondott opcióválasztás illesztése címkéhez/számhoz. */
    fun matchOption(
        spoken: String,
        options: List<GuidedQuestionFlow.Option>
    ): GuidedQuestionFlow.Option? {
        val normalized = KnowledgeRetriever.normalize(spoken)
        if (normalized.isEmpty()) return null
        val numberWords = mapOf(
            "elso" to 0, "egy" to 0, "1" to 0,
            "masodik" to 1, "ketto" to 1, "2" to 1,
            "harmadik" to 2, "harom" to 2, "3" to 2,
            "negyedik" to 3, "negy" to 3, "4" to 3,
            "erste" to 0, "zweite" to 1, "dritte" to 2, "vierte" to 3,
            "first" to 0, "second" to 1, "third" to 2, "fourth" to 3
        )
        numberWords[normalized]?.let { index ->
            return options.getOrNull(index)
        }
        return options.firstOrNull { option ->
            val label = KnowledgeRetriever.normalize(option.label)
            normalized == label || normalized.contains(label) ||
                label.contains(normalized)
        }
    }
}

data class VoiceStrings(
    val dictation: String,
    val liveChat: String,
    val listening: String,
    val thinking: String,
    val speaking: String,
    val tapToTalk: String,
    val interrupt: String,
    val finish: String,
    val permissionTitle: String,
    val permissionMessage: String,
    val continueLabel: String,
    val permissionDenied: String,
    val recognizerUnavailable: String,
    val recognitionError: String,
    val noSpeech: String,
    val ttsUnavailable: String,
    val liveGreeting: String,
    val sourceInChat: String
)

object VoiceText {
    fun forLanguage(language: AppLanguage): VoiceStrings = when (language.code) {
        "hu" -> hungarian
        "de" -> VoiceStrings(
            dictation = "Diktieren",
            liveChat = "Live-Sprachchat",
            listening = "Ich höre zu…",
            thinking = "Ich denke nach…",
            speaking = "VORQI spricht…",
            tapToTalk = "Tippen und sprechen",
            interrupt = "Unterbrechen",
            finish = "Beenden",
            permissionTitle = "Mikrofonzugriff",
            permissionMessage = "Für Diktat und Live-Chat braucht VORQI " +
                "Zugriff auf das Mikrofon. Die Spracherkennung übernimmt " +
                "der Dienst deines Handys.",
            continueLabel = "Weiter",
            permissionDenied = "Ohne Mikrofonzugriff kannst du weiter tippen. 😊",
            recognizerUnavailable = "Auf diesem Handy ist keine " +
                "Spracherkennung verfügbar. Du kannst weiter tippen.",
            recognitionError = "Das habe ich nicht verstanden. Versuch es " +
                "bitte noch einmal oder tippe deine Nachricht.",
            noSpeech = "Ich habe nichts gehört. Tippe auf Sprechen und " +
                "versuch es noch einmal.",
            ttsUnavailable = "Für diese Sprache ist keine Stimme auf dem " +
                "Handy installiert. Die Antwort zeige ich im Chat.",
            liveGreeting = "Hallo! Ich höre zu, sprich ruhig. 😊",
            sourceInChat = "Die Quelle zeige ich dir im Chat."
        )
        else -> VoiceStrings(
            dictation = "Dictate",
            liveChat = "Live voice chat",
            listening = "Listening…",
            thinking = "Thinking…",
            speaking = "VORQI is speaking…",
            tapToTalk = "Tap and talk",
            interrupt = "Interrupt",
            finish = "Finish",
            permissionTitle = "Microphone access",
            permissionMessage = "VORQI needs microphone access for dictation " +
                "and live chat. Speech recognition is handled by your " +
                "phone's service.",
            continueLabel = "Continue",
            permissionDenied = "Without microphone access you can keep typing. 😊",
            recognizerUnavailable = "Speech recognition is not available " +
                "on this phone. You can keep typing.",
            recognitionError = "I didn't catch that. Please try again or " +
                "type your message.",
            noSpeech = "I didn't hear anything. Tap talk and try again.",
            ttsUnavailable = "No voice for this language is installed on " +
                "the phone. I'll show the answer in the chat.",
            liveGreeting = "Hi! I'm listening, go ahead. 😊",
            sourceInChat = "I'll show the source in the chat."
        )
    }

    private val hungarian = VoiceStrings(
            dictation = "Diktálás",
            liveChat = "Élő hangcsevegés",
            listening = "Hallgatlak…",
            thinking = "Gondolkodom…",
            speaking = "VORQI beszél…",
            tapToTalk = "Koppints és beszélj",
            interrupt = "Megszakítás",
            finish = "Befejezés",
            permissionTitle = "Mikrofonhasználat",
            permissionMessage = "A diktáláshoz és az élő csevegéshez VORQI-nak " +
                "mikrofonengedélyre van szüksége. A beszédfelismerést a " +
                "telefonod szolgáltatása végzi.",
            continueLabel = "Folytatás",
            permissionDenied = "Mikrofonengedély nélkül továbbra is gépelhetsz. 😊",
            recognizerUnavailable = "Ezen a telefonon nem érhető el " +
                "beszédfelismerés. Továbbra is gépelhetsz.",
            recognitionError = "Ezt nem értettem. Próbáld újra, vagy írd le " +
                "az üzenetedet.",
            noSpeech = "Nem hallottam semmit. Koppints a beszédre, és " +
                "próbáld újra.",
            ttsUnavailable = "Ehhez a nyelvhez nincs felolvasó hang a " +
                "telefonon. A választ a csevegésben mutatom.",
            liveGreeting = "Szia! Hallgatlak, beszélj nyugodtan. 😊",
            sourceInChat = "A forrást a csevegésben megmutatom."
    )

    /** Hangminta a választott nyelven, hogy a kiejtés is ahhoz igazodjon. */
    fun previewSample(language: AppLanguage): String = when (language.code) {
        "hu" -> "Szia! VORQI vagyok, a VORQYNE segéded. Kérdezz bármit, " +
            "magyarul is értek, és segítek eligazodni az alkalmazásban."
        "de" -> "Hallo! Ich bin VORQI, deine VORQYNE-Assistenz. Frag mich " +
            "alles, ich verstehe auch Deutsch und helfe dir gern in der App."
        "sq" -> "Përshëndetje! Unë jam VORQI, ndihmësi yt në VORQYNE. " +
            "Pyet çfarëdo, të ndihmoj me kënaqësi."
        "bs" -> "Zdravo! Ja sam VORQI, tvoj VORQYNE pomoćnik. Pitaj bilo " +
            "šta, rado ću ti pomoći."
        "bg" -> "Здравей! Аз съм VORQI, твоят помощник във VORQYNE. " +
            "Питай каквото искаш, ще ти помогна с удоволствие."
        "hr" -> "Bok! Ja sam VORQI, tvoj VORQYNE pomoćnik. Pitaj bilo " +
            "što, rado ću ti pomoći."
        "cs" -> "Ahoj! Jsem VORQI, tvůj pomocník ve VORQYNE. Zeptej se " +
            "na cokoliv, rád ti pomůžu."
        "da" -> "Hej! Jeg er VORQI, din VORQYNE-assistent. Spørg om hvad " +
            "som helst, jeg hjælper dig gerne."
        "nl" -> "Hallo! Ik ben VORQI, je VORQYNE-assistent. Vraag me " +
            "alles, ik help je graag."
        "et" -> "Tere! Mina olen VORQI, sinu VORQYNE abiline. Küsi mida " +
            "iganes, aitan sind hea meelega."
        "fi" -> "Hei! Olen VORQI, VORQYNE-avustajasi. Kysy mitä tahansa, " +
            "auttan mielelläni."
        "fr" -> "Bonjour ! Je suis VORQI, ton assistant VORQYNE. Demande-" +
            "moi ce que tu veux, je t'aide avec plaisir."
        "el" -> "Γεια σου! Είμαι η VORQI, η βοηθός σου στο VORQYNE. " +
            "Ρώτα με ό,τι θέλεις, θα σε βοηθήσω με χαρά."
        "is" -> "Halló! Ég er VORQI, VORQYNE-aðstoðarmaðurinn þinn. " +
            "Spurðu um hvað sem er, ég hjálpa þér með ánægju."
        "ga" -> "Dia duit! Is mise VORQI, do chúntóir VORQYNE. Fiafraigh " +
            "rud ar bith díom, cabhróidh mé leat go sásta."
        "it" -> "Ciao! Sono VORQI, il tuo assistente VORQYNE. Chiedimi " +
            "qualsiasi cosa, ti aiuto volentieri."
        "lv" -> "Sveiki! Es esmu VORQI, tavs VORQYNE palīgs. Jautā jebko, " +
            "labprāt palīdzēšu."
        "lt" -> "Labas! Aš esu VORQI, tavo VORQYNE pagalbininkas. Klausk " +
            "bet ko, mielai padėsiu."
        "mk" -> "Здраво! Јас сум VORQI, твојот VORQYNE помошник. Прашај " +
            "што сакаш, со задоволство ќе ти помогнам."
        "mt" -> "Bonġu! Jien VORQI, l-assistent tiegħek ta' VORQYNE. " +
            "Staqsini xi ħaġa, ngħinek bil-qalb."
        "no" -> "Hei! Jeg er VORQI, din VORQYNE-assistent. Spør om hva " +
            "som helst, jeg hjelper deg gjerne."
        "pl" -> "Cześć! Jestem VORQI, twoim asystentem VORQYNE. Zapytaj " +
            "o cokolwiek, chętnie pomogę."
        "pt" -> "Olá! Sou a VORQI, a tua assistente VORQYNE. Pergunta-me " +
            "qualquer coisa, ajudo-te com gosto."
        "ro" -> "Salut! Sunt VORQI, asistentul tău VORQYNE. Întreabă-mă " +
            "orice, te ajut cu plăcere."
        "ru" -> "Привет! Я VORQI, твой помощник в VORQYNE. Спрашивай " +
            "что угодно, с удовольствием помогу."
        "sr" -> "Здраво! Ја сам VORQI, твој VORQYNE помоћник. Питај било " +
            "шта, радо ћу ти помоћи."
        "sk" -> "Ahoj! Som VORQI, tvoj pomocník vo VORQYNE. Opýtaj sa " +
            "na čokoľvek, rád ti pomôžem."
        "sl" -> "Živjo! Sem VORQI, tvoj VORQYNE pomočnik. Vprašaj karkoli, " +
            "z veseljem ti bom pomagal."
        "es" -> "¡Hola! Soy VORQI, tu asistente de VORQYNE. Pregúntame " +
            "lo que quieras, te ayudo con gusto."
        "sv" -> "Hej! Jag är VORQI, din VORQYNE-assistent. Fråga vad som " +
            "helst, jag hjälper dig gärna."
        "uk" -> "Привіт! Я VORQI, твій помічник у VORQYNE. Запитуй що " +
            "завгодно, із задоволенням допоможу."
        else -> "Hi! I'm VORQI, your VORQYNE assistant. Ask me anything, " +
            "I understand English too and I'm happy to help in the app."
    }

    fun locale(language: AppLanguage): Locale = when (language.code) {
        "hu" -> Locale.forLanguageTag("hu-HU")
        "de" -> Locale.GERMANY
        "en" -> Locale.US
        else -> Locale.forLanguageTag(language.code)
    }
}
