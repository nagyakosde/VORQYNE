package com.vorqyne.vorqi

/**
 * Köszönés, smalltalk és identitás determinisztikus kezelése.
 *
 * A kis helyi modell egy puszta „Szia” üzenetre is hosszú, kitalált
 * választ adhat, ezért ezekre nem injektálunk tudásbázist és nem
 * bízzuk a modellre a megfogalmazást. Ez nem kérdés-sablon: csak a
 * köszönés/identitás rövid, barátságos, tegeződő kezelése; minden
 * valódi kérdésre továbbra is a modell válaszol szabadon.
 */
object ResponsePolicy {

    private val greetingReplies = mapOf(
        "szia" to "Szia! 😊 Miben segíthetek?",
        "sziasztok" to "Sziasztok! 😊 Miben segíthetek?",
        "hali" to "Szia! 😊 Miben segíthetek?",
        "csao" to "Szia! 😊 Miben segíthetek?",
        "udv" to "Szia! 😊 Miben segíthetek?",
        "jo reggelt" to "Jó reggelt! 😊 Miben segíthetek?",
        "jo napot" to "Jó napot! 😊 Miben segíthetek?",
        "jo estet" to "Jó estét! 😊 Miben segíthetek?",
        "szep napot" to "Szép napot! 😊 Miben segíthetek?",
        "hello" to "Hello! 😊 How can I help?",
        "hi" to "Hi! 😊 How can I help?",
        "hey" to "Hey! 😊 How can I help?"
    )

    private val identityPhrases = setOf(
        "ki vagy", "ki vagy te", "mi vagy", "mi vagy te",
        "mi a neved", "mi a neved neked", "hogy hivnak", "hogy hivnak teged",
        "vorqi", "vorki", "vorqi ki vagy", "vorki ki vagy",
        "who are you", "what is your name", "whats your name"
    )

    private val howAreYouPhrases = setOf(
        "hogy vagy", "hogy vagy vorqi", "hogy erzed magad",
        "mi ujsag", "mi a helyzet", "how are you"
    )

    private val thanksPhrases = setOf(
        "koszonom", "koszi", "nagyon koszonom", "koszonom szepen",
        "thanks", "thank you"
    )

    private val byePhrases = setOf(
        "viszlat", "viszontlatasra", "jo ejt", "jo ejszakat", "bye", "goodbye"
    )

    /**
     * Beszélgetéstörlési parancs felismerése ékezet nélkül és
     * elütéssel is. Csak akkor törlési parancs, ha a beszélgetésre,
     * előzményre vagy minden üzenetre vonatkozik; a „hogyan
     * törölhetem a kommentem?” típusú tudáskérdés nem az.
     */
    fun isDeleteCommand(question: String): Boolean {
        val normalized = KnowledgeRetriever.normalize(question)
        if (normalized.isEmpty()) return false
        val tokens = normalized.split(" ").filter { it.isNotEmpty() }
        fun fuzzy(target: String) = tokens.any {
            KnowledgeRetriever.tokenScore(it, target) >= 2.5
        }
        val deleteVerb = listOf("torold", "torol", "torolni", "torles", "toroljuk")
            .any { fuzzy(it) }
        val conversationWord = listOf(
            "beszelgetes", "beszelgeteseinket", "beszelgetesunket",
            "elozmeny", "elozmenyt", "chat", "chatet", "uzeneteket",
            "mindent", "eddigi", "eddigieket"
        ).any { fuzzy(it) }
        if (deleteVerb && conversationWord) return true
        // „Új beszélgetés”, „kezdjük újra”, „felejtsd el” típusú parancsok.
        if (normalized.contains("uj beszelgetes")) return true
        if ((normalized.contains("kezdjuk ujra") ||
                normalized.contains("kezdd ujra") ||
                normalized.contains("felejtsd el")) &&
            (conversationWord || tokens.size <= 4)
        ) return true
        return false
    }

    /** Érzés/smalltalk folytatás természetes rövid válasza, vagy null. */
    private fun smalltalkReply(normalized: String): String? = when {
        normalized.contains("hogy erzed magad") ||
            normalized.contains("erzed magad") ->
            "Jól érzem magam, köszönöm! 😊 Örülök, hogy kérdezed. " +
                "Te hogy vagy?"
        normalized.contains("kivancsi voltam") ||
            normalized.contains("csak kerdeztem") ||
            normalized.contains("csak erdeklodtem") ->
            "Semmi gond, szívesen válaszolok! 😊 Kérdezz nyugodtan " +
                "bármi mást is."
        normalized.contains("mi ujsag") || normalized.contains("mi a helyzet") ->
            "Minden rendben, itt vagyok és figyelek rád. 😊 Veled mi újság?"
        normalized.contains("jol vagy") ->
            "Igen, jól vagyok, köszönöm! 😊 Miben segíthetek?"
        normalized.contains("faradt vagy") ->
            "Nem fáradok el, bármikor kérdezhetsz. 😊"
        normalized.contains("unatkozol") ->
            "Nem unatkozom, mindig örülök egy jó kérdésnek. 😊"
        normalized.contains("boldog vagy") ->
            "Igen, különösen amikor segíteni tudok. 😊"
        normalized == "unatkozom" || normalized.contains("nagyon unatkozom") ||
            normalized.contains("unalmas") ->
            "Akkor dobjunk fel egy gyors témát! 😊 Viccet, találós " +
                "kérdést vagy egy rövid történetet szeretnél?"
        normalized.contains("beszelgessunk") ||
            normalized.contains("beszelgetni szeretnek") ->
            "Persze, szívesen beszélgetek veled! 😊 Mi történt veled ma?"
        normalized.contains("mit csinaljak") ->
            "Attól függ, mihez van kedved. 😊 Pihennél, mozognál, " +
                "vagy inkább valami vicceset csinálnál?"
        normalized.contains("szomoru vagyok") ||
            normalized.contains("rossz kedvem") ||
            normalized.contains("rosszul erzem magam") ->
            "Sajnálom, hogy így érzed magad. 😊 Itt vagyok, " +
                "beszélgethetünk róla, vagy elterelhetem a figyelmedet " +
                "egy viccel. Melyik segítene jobban?"
        normalized.contains("meselj valamit") ->
            "Rendben! 😊 Vicces, izgalmas vagy nyugodt történetet meséljek?"
        else -> null
    }

    /**
     * Rövid közvetlen válasz köszönésre/identitásra, vagy null, ha a
     * kérdés valódi kérdés (ilyenkor a modell válaszol).
     */
    fun directReply(question: String): String? {
        val normalized = KnowledgeRetriever.normalize(question)
        if (normalized.isEmpty()) return null

        if (normalized in identityPhrases) {
            return if (normalized.startsWith("who") || normalized.startsWith("what")) {
                "I'm VORQI, your VORQYNE assistant. 😊 How can I help?"
            } else {
                "VORQI vagyok, a VORQYNE Segéded. 😊 Miben segíthetek?"
            }
        }
        smalltalkReply(normalized)?.let { return it }
        if (normalized in howAreYouPhrases) {
            return if (normalized == "how are you") {
                "I'm doing well, thanks! 😊 How can I help?"
            } else {
                "Jól vagyok, köszönöm! 😊 Miben segíthetek?"
            }
        }
        greetingReplies[normalized]?.let { return it }
        // „Szia VORQI”, „hello vorqi” típusú rövid köszönés.
        val withoutName = normalized
            .removeSuffix(" vorqi").removeSuffix(" vorki").trim()
        greetingReplies[withoutName]?.let { return it }
        if (normalized in thanksPhrases) {
            return if (normalized.startsWith("thank")) {
                "You're welcome! 😊"
            } else {
                "Szívesen! 😊"
            }
        }
        if (normalized in byePhrases) {
            return if (normalized == "bye" || normalized == "goodbye") {
                "Bye! 👋"
            } else {
                "Szia, szép napot! 👋"
            }
        }
        return null
    }

    fun isDirectReply(question: String): Boolean = directReply(question) != null

    /**
     * Közvetlen válasz a választott nyelven. Magyar, német és angol
     * nyelven teljes; más nyelven köszönés és bemutatkozás az adott
     * nyelven, a többi a modellhez megy válasznyelv-utasítással.
     */
    fun directReply(question: String, language: AppLanguage): String? {
        if (language.code == "hu") return directReply(question)
        val normalized = KnowledgeRetriever.normalize(question)
        if (normalized.isEmpty()) return null
        val german = language.code == "de"
        val identity = normalized in identityPhrases ||
            normalized in setOf(
                "wer bist du", "wie heisst du", "wie heißt du",
                "who are you", "what is your name"
            )
        if (identity) {
            return when {
                german -> "Ich bin VORQI, deine VORQYNE-Assistentin. 😊 " +
                    "Wie kann ich helfen?"
                language.code == "en" ->
                    "I'm VORQI, your VORQYNE assistant. 😊 How can I help?"
                else -> "${language.greeting}! VORQI 😊"
            }
        }
        val greetingWords = setOf(
            "hallo", "hello", "hi", "hey", "guten morgen", "guten tag",
            "guten abend", "szia", "bonjour", "ciao", "hola", "ola"
        )
        val withoutName = normalized
            .removeSuffix(" vorqi").removeSuffix(" vorki").trim()
        if (withoutName in greetingWords || normalized in greetingWords) {
            return when {
                german -> "Hallo! 😊 Wie kann ich helfen?"
                language.code == "en" -> "Hello! 😊 How can I help?"
                else -> "${language.greeting}! 😊"
            }
        }
        if (normalized in setOf("wie geht es dir", "wie gehts", "how are you")) {
            return if (german) {
                "Mir geht es gut, danke! 😊 Wie kann ich helfen?"
            } else {
                "I'm doing well, thanks! 😊 How can I help?"
            }
        }
        if (normalized in setOf("danke", "vielen dank", "thanks", "thank you")) {
            return if (german) "Gern geschehen! 😊" else "You're welcome! 😊"
        }
        if (normalized in setOf("tschuss", "auf wiedersehen", "bye", "goodbye")) {
            return if (german) "Tschüss! 👋" else "Bye! 👋"
        }
        if (normalized.contains("mir ist langweilig") ||
            normalized.contains("i am bored") || normalized.contains("im bored")
        ) {
            return if (german) {
                "Dann lass uns ein schnelles Thema starten! 😊 Witz, " +
                    "Rätsel oder eine kurze Geschichte?"
            } else {
                "Let's start a quick topic then! 😊 A joke, a riddle, " +
                    "or a short story?"
            }
        }
        return null
    }

    /**
     * Nyers markdown jelek eltávolítása a megjelenítés előtt, hogy a
     * kis modell **-os formázása ne jelenjen meg csúnyán a buborékban.
     */
    fun cleanMarkdown(text: String): String {
        var cleaned = text
        // Félkövér/dőlt **szöveg**, __szöveg__, *szöveg*
        cleaned = cleaned.replace(Regex("\\*\\*([^*]+)\\*\\*"), "$1")
        cleaned = cleaned.replace(Regex("__([^_]+)__"), "$1")
        cleaned = cleaned.replace(Regex("(?<!\\w)\\*([^*\\n]+)\\*(?!\\w)"), "$1")
        // Címsorok és kódjelölések
        cleaned = cleaned.replace(Regex("(?m)^#{1,6}\\s+"), "")
        cleaned = cleaned.replace("```", "")
        cleaned = cleaned.replace(Regex("`([^`]+)`"), "$1")
        // Maradék páratlan ** jelek
        cleaned = cleaned.replace("**", "")
        // Túl sok üres sor összevonása
        cleaned = cleaned.replace(Regex("\\n{3,}"), "\n\n")
        // Ismétlődő sorok kiszűrése (kis modell versismétlése ellen):
        // ugyanaz a nem üres sor csak egyszer jelenjen meg.
        val seenLines = mutableSetOf<String>()
        cleaned = cleaned.lines().filter { line ->
            val key = line.trim().lowercase().trim('.', ',', '!', '?', ';', ':')
            key.isEmpty() || seenLines.add(key)
        }.joinToString("\n")
        // Mondatszintű ismétlésszűrés és belső üzleti részletek
        // eltávolítása: felhasználói válaszban nem szerepelhet Gewerbe,
        // ELSTER, adóügyi/vállalkozói regisztráció vagy belső zsargon.
        val internalTerms = listOf(
            "gewerbe", "elster", "adougyi", "vallalkozoi regisztracio"
        )
        val seenSentences = mutableSetOf<String>()
        cleaned = cleaned.lines().joinToString("\n") { line ->
            line.split(Regex("(?<=[.!?])\\s+")).filter { sentence ->
                val key = KnowledgeRetriever.normalize(sentence)
                if (internalTerms.any { key.contains(it) }) return@filter false
                key.isEmpty() || seenSentences.add(key)
            }.joinToString(" ")
        }
        return cleaned.trim()
    }
}
