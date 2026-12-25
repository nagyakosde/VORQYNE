package com.vorqyne.vorqi

/**
 * Nyelvváltó földgömbbel: 32 európai nyelv kereshető listával.
 *
 * Teljes felületfordítás magyar, német és angol nyelven van; a többi
 * nyelvnél VORQI válasznyelve és a Wikipédia-kiadás vált, a felület
 * angol marad — kész fordítást nem állítunk ott, ahol nincs.
 * A választott nyelv újraindítás után is megmarad (SharedPreferences).
 */
data class AppLanguage(
    val code: String,
    val nativeName: String,
    val englishName: String,
    /** Wikipédia-kiadás kódja (általában azonos a nyelvkóddal). */
    val wikiCode: String = code,
    /** Van-e teljes felületfordítás erre a nyelvre. */
    val fullUi: Boolean = false,
    /** Köszönés az adott nyelven VORQI bemutatkozásához. */
    val greeting: String = "Hello"
)

object Languages {
    val all: List<AppLanguage> = listOf(
        AppLanguage("hu", "Magyar", "Hungarian", fullUi = true, greeting = "Szia"),
        AppLanguage("de", "Deutsch", "German", fullUi = true, greeting = "Hallo"),
        AppLanguage("en", "English", "English", fullUi = true, greeting = "Hello"),
        AppLanguage("sq", "Shqip", "Albanian", greeting = "Përshëndetje"),
        AppLanguage("bs", "Bosanski", "Bosnian", greeting = "Zdravo"),
        AppLanguage("bg", "Български", "Bulgarian", greeting = "Здравей"),
        AppLanguage("hr", "Hrvatski", "Croatian", greeting = "Bok"),
        AppLanguage("cs", "Čeština", "Czech", greeting = "Ahoj"),
        AppLanguage("da", "Dansk", "Danish", greeting = "Hej"),
        AppLanguage("nl", "Nederlands", "Dutch", greeting = "Hallo"),
        AppLanguage("et", "Eesti", "Estonian", greeting = "Tere"),
        AppLanguage("fi", "Suomi", "Finnish", greeting = "Hei"),
        AppLanguage("fr", "Français", "French", greeting = "Bonjour"),
        AppLanguage("el", "Ελληνικά", "Greek", greeting = "Γεια σου"),
        AppLanguage("is", "Íslenska", "Icelandic", greeting = "Halló"),
        AppLanguage("ga", "Gaeilge", "Irish", greeting = "Dia duit"),
        AppLanguage("it", "Italiano", "Italian", greeting = "Ciao"),
        AppLanguage("lv", "Latviešu", "Latvian", greeting = "Sveiki"),
        AppLanguage("lt", "Lietuvių", "Lithuanian", greeting = "Labas"),
        AppLanguage("mk", "Македонски", "Macedonian", greeting = "Здраво"),
        AppLanguage("mt", "Malti", "Maltese", greeting = "Bonġu"),
        AppLanguage("no", "Norsk", "Norwegian", greeting = "Hei"),
        AppLanguage("pl", "Polski", "Polish", greeting = "Cześć"),
        AppLanguage("pt", "Português", "Portuguese", greeting = "Olá"),
        AppLanguage("ro", "Română", "Romanian", greeting = "Salut"),
        AppLanguage("ru", "Русский", "Russian", greeting = "Привет"),
        AppLanguage("sr", "Српски", "Serbian", greeting = "Здраво"),
        AppLanguage("sk", "Slovenčina", "Slovak", greeting = "Ahoj"),
        AppLanguage("sl", "Slovenščina", "Slovenian", greeting = "Živjo"),
        AppLanguage("es", "Español", "Spanish", greeting = "Hola"),
        AppLanguage("sv", "Svenska", "Swedish", greeting = "Hej"),
        AppLanguage("uk", "Українська", "Ukrainian", greeting = "Привіт")
    )

    val default: AppLanguage = all.first()

    fun byCode(code: String?): AppLanguage =
        all.firstOrNull { it.code == code } ?: default

    /** Keresés nyelvnévre ékezet nélkül is. */
    fun search(query: String): List<AppLanguage> {
        val normalized = KnowledgeRetriever.normalize(query)
        if (normalized.isBlank()) return all
        return all.filter { language ->
            KnowledgeRetriever.normalize(language.nativeName).contains(normalized) ||
                KnowledgeRetriever.normalize(language.englishName).contains(normalized) ||
                language.code == normalized
        }
    }

    /**
     * Wikipédia-kiadások sorrendje: választott nyelv először, utána
     * magyar és angol tartalék ésszerű sorrendben.
     */
    fun wikiOrder(language: AppLanguage): List<String> =
        listOf(language.wikiCode, "hu", "en").distinct()
}

/** Felületszövegek magyar, német és angol nyelven. */
data class UiStrings(
    val listening: String,
    val typing: String,
    val idle: String,
    val done: String,
    val newChat: String,
    val chats: String,
    val inputHint: String,
    val greeting: String,
    val searching: String,
    val deleteChatTitle: String,
    val deleteChatMessage: String,
    val deleteAllTitle: String,
    val deleteAllMessage: String,
    val delete: String,
    val cancel: String,
    val deleteAllChats: String,
    val clearMemories: String,
    val noChats: String,
    val languageTitle: String,
    val languageSearchHint: String,
    val settings: String,
    val generalInfoTitle: String,
    val generalInfoSubtitle: String,
    val generalInfoText: String,
    val wikipediaMode: String,
    val wikipediaOn: String,
    val wikipediaOff: String,
    val answerLanguageOnly: String,
    val chipPoem: String,
    val chipPoemPrompt: String,
    val chipTranslate: String,
    val chipTranslatePrefill: String,
    val chipIdea: String,
    val chipIdeaPrompt: String,
    val deletedMessage: String,
    val memorySaved: String,
    val modelDownloadTitle: String,
    val modelDownloadButton: String,
    val loadingModel: String,
    val queuedMessage: String,
    val errorAnswer: String,
    val clarification: String,
    val chooseHelp: String,
    val writeOwnWords: String,
    val infoSourceTitle: String,
    val infoSourceSubtitle: String,
    val voiceTitle: String,
    val voiceSubtitle: String,
    val voiceMale: String,
    val voiceFemale: String,
    val voicePreview: String,
    val voiceSavedNote: String
)

object UiText {
    fun forLanguage(language: AppLanguage): UiStrings = when (language.code) {
        "de" -> german
        "hu" -> hungarian
        else -> english
    }

    private val hungarian = UiStrings(
        listening = "Figyelek rád…",
        typing = "Gépel…",
        idle = "Itt vagyok 😊",
        done = "Kész 😊",
        newChat = "↺ Új beszélgetés",
        chats = "Csevegések",
        inputHint = "Kérdezz bármit…",
        greeting = "Szia, VORQI vagyok, a VORQYNE Segéded! Kérdezz bármit, " +
            "random témában is.",
        searching = "Utánanézek… 😊",
        deleteChatTitle = "Beszélgetés törlése",
        deleteChatMessage = "Töröljem ezt a beszélgetést? " +
            "A letöltött AI-modell megmarad, nem kell újra letölteni.",
        deleteAllTitle = "Összes csevegés törlése",
        deleteAllMessage = "Töröljem az összes csevegést és a megjegyzett " +
            "preferenciákat? A letöltött AI-modell megmarad.",
        delete = "Törlés",
        cancel = "Mégse",
        deleteAllChats = "Összes törlése",
        clearMemories = "Emlékek törlése",
        noChats = "Még nincs mentett csevegés.",
        languageTitle = "Nyelv",
        languageSearchHint = "Nyelv keresése…",
        settings = "Beállítások",
        generalInfoTitle = "Általános információ",
        generalInfoSubtitle = "Információforrások és adatvédelem",
        generalInfoText = "VORQI a VORQYNE-ról szóló kérdésekre a saját " +
            "tudásából válaszol. Általános ismereteknél – például " +
            "személyekről, helyekről vagy történelmi eseményekről – a " +
            "Wikipédia nyilvánosan elérhető cikkeiből is meríthet, és " +
            "ilyenkor a válasz alatt megmutatja a forrást. Internet " +
            "nélkül VORQI továbbra is a telefonon tárolt tudásával segít. " +
            "Fontos döntéseknél érdemes a forrást is megnyitni és " +
            "ellenőrizni.\n\nAdatvédelem: kereséskor csak a kérdéshez " +
            "tartozó rövid keresőkifejezés kerül elküldésre, a " +
            "beszélgetési előzmény nem.\n\nHangfunkciók: a " +
            "beszédfelismerést és a felolvasást a telefonod " +
            "szolgáltatása végzi; a felismerő a telefon beállításaitól " +
            "függően internetet is használhat.",
        wikipediaMode = "Wikipédia-mód",
        wikipediaOn = "be",
        wikipediaOff = "ki",
        answerLanguageOnly = "VORQI válasznyelve",
        chipPoem = "Írj egy verset",
        chipPoemPrompt = "Írj egy rövid, 4 soros, rímelő, vicces verset egy " +
            "macskáról, aki fél az uborkától! Minden sor legyen különböző.",
        chipTranslate = "Fordíts le valamit",
        chipTranslatePrefill = "Fordítsd németre: ",
        chipIdea = "Adj ötletet",
        chipIdeaPrompt = "Adj 5 ötletet, mit főzzek csirkéből és krumpliból!",
        deletedMessage = "Rendben, töröltem az eddigi beszélgetést. 😊",
        memorySaved = "Rendben, megjegyeztem. 😊",
        modelDownloadTitle = "AI-modell letöltése (egyszeri)",
        modelDownloadButton = "Letöltés Wi-Fi-n",
        loadingModel = "AI-modell betöltése…",
        queuedMessage = "Betöltés… a kérdésedet sorba tettem, és amint kész " +
            "vagyok, válaszolok rá. 😊",
        errorAnswer = "Erre most nem tudtam választ adni. Próbáld újra!",
        clarification = QuestionClarity.CLARIFICATION,
        chooseHelp = "Semmi gond, segítek választani. ",
        writeOwnWords = "Rendben, írd le kérlek saját szavaiddal, lehetőleg " +
            "érthetően. Ha VORQYNE-ról vagy a boltról kérdezel, azt is írd bele!",
        infoSourceTitle = "Információforrás",
        infoSourceSubtitle = "Wikipédia + offline tudás",
        voiceTitle = "🎙️ VORQI hangja",
        voiceSubtitle = "Élő csevegésben és felolvasásban",
        voiceMale = "Férfi",
        voiceFemale = "Női",
        voicePreview = "▶ Hangminta lejátszása",
        voiceSavedNote = "A beállítás azonnal érvényesül és megmarad."
    )

    private val german = UiStrings(
        listening = "Ich höre dir zu…",
        typing = "Schreibt…",
        idle = "Ich bin da 😊",
        done = "Fertig 😊",
        newChat = "↺ Neuer Chat",
        chats = "Chats",
        inputHint = "Frag mich etwas…",
        greeting = "Hallo, ich bin VORQI, deine VORQYNE-Assistentin! Frag mich " +
            "alles, auch zu zufälligen Themen.",
        searching = "Ich schaue nach… 😊",
        deleteChatTitle = "Chat löschen",
        deleteChatMessage = "Soll ich diesen Chat löschen? Das heruntergeladene " +
            "KI-Modell bleibt erhalten.",
        deleteAllTitle = "Alle Chats löschen",
        deleteAllMessage = "Soll ich alle Chats und gemerkten Vorlieben löschen? " +
            "Das heruntergeladene KI-Modell bleibt erhalten.",
        delete = "Löschen",
        cancel = "Abbrechen",
        deleteAllChats = "Alle löschen",
        clearMemories = "Erinnerungen löschen",
        noChats = "Noch keine gespeicherten Chats.",
        languageTitle = "Sprache",
        languageSearchHint = "Sprache suchen…",
        settings = "Einstellungen",
        generalInfoTitle = "Allgemeine Informationen",
        generalInfoSubtitle = "Informationsquellen und Datenschutz",
        generalInfoText = "VORQI beantwortet Fragen zu VORQYNE aus ihrem " +
            "eigenen Wissen. Bei allgemeinen Themen – zum Beispiel zu " +
            "Personen, Orten oder historischen Ereignissen – kann sie " +
            "auch öffentlich verfügbare Wikipedia-Artikel nutzen; die " +
            "Quelle zeigt sie dann unter der Antwort. Ohne Internet " +
            "hilft VORQI weiterhin mit dem Wissen auf deinem Handy. Bei " +
            "wichtigen Entscheidungen lohnt es sich, die Quelle zu " +
            "öffnen und zu prüfen.\n\nDatenschutz: Bei einer Suche wird " +
            "nur ein kurzer Suchbegriff zur Frage gesendet, nicht dein " +
            "Chatverlauf.\n\nSprachfunktionen: Spracherkennung und " +
            "Vorlesen übernimmt der Dienst deines Handys; die " +
            "Erkennung kann je nach Handy-Einstellung Internet nutzen.",
        wikipediaMode = "Wikipedia-Modus",
        wikipediaOn = "an",
        wikipediaOff = "aus",
        answerLanguageOnly = "VORQIs Antwortsprache",
        chipPoem = "Schreib ein Gedicht",
        chipPoemPrompt = "Schreib ein kurzes, lustiges Gedicht mit 4 Zeilen " +
            "über eine Katze, die Angst vor Gurken hat! Jede Zeile soll " +
            "anders sein.",
        chipTranslate = "Übersetze etwas",
        chipTranslatePrefill = "Übersetze ins Ungarische: ",
        chipIdea = "Gib mir eine Idee",
        chipIdeaPrompt = "Gib mir 5 Ideen, was ich aus Hähnchen und " +
            "Kartoffeln kochen kann!",
        deletedMessage = "In Ordnung, ich habe den Chat gelöscht. 😊",
        memorySaved = "In Ordnung, ich habe es mir gemerkt. 😊",
        modelDownloadTitle = "KI-Modell herunterladen (einmalig)",
        modelDownloadButton = "Über WLAN herunterladen",
        loadingModel = "KI-Modell wird geladen…",
        queuedMessage = "Lädt… ich habe deine Frage in die Warteschlange " +
            "gestellt und antworte, sobald ich bereit bin. 😊",
        errorAnswer = "Darauf konnte ich jetzt nicht antworten. Versuch es erneut!",
        clarification = "Entschuldigung, das habe ich nicht genau verstanden. " +
            "Kannst du es bitte verständlicher schreiben? So kann ich dir " +
            "sicher gut helfen.",
        chooseHelp = "Kein Problem, ich helfe dir beim Auswählen. ",
        writeOwnWords = "In Ordnung, schreib es bitte mit eigenen Worten, " +
            "möglichst verständlich.",
        infoSourceTitle = "Informationsquelle",
        infoSourceSubtitle = "Wikipedia + Offline-Wissen",
        voiceTitle = "🎙️ VORQIs Stimme",
        voiceSubtitle = "Im Live-Chat und beim Vorlesen",
        voiceMale = "Männlich",
        voiceFemale = "Weiblich",
        voicePreview = "▶ Hörprobe abspielen",
        voiceSavedNote = "Die Einstellung gilt sofort und bleibt gespeichert."
    )

    private val english = UiStrings(
        listening = "Listening…",
        typing = "Typing…",
        idle = "I'm here 😊",
        done = "Done 😊",
        newChat = "↺ New chat",
        chats = "Chats",
        inputHint = "Ask anything…",
        greeting = "Hi, I'm VORQI, your VORQYNE assistant! Ask me anything, " +
            "even random topics.",
        searching = "Let me check… 😊",
        deleteChatTitle = "Delete chat",
        deleteChatMessage = "Delete this chat? The downloaded AI model " +
            "will be kept.",
        deleteAllTitle = "Delete all chats",
        deleteAllMessage = "Delete all chats and remembered preferences? " +
            "The downloaded AI model will be kept.",
        delete = "Delete",
        cancel = "Cancel",
        deleteAllChats = "Delete all",
        clearMemories = "Clear memories",
        noChats = "No saved chats yet.",
        languageTitle = "Language",
        languageSearchHint = "Search language…",
        settings = "Settings",
        generalInfoTitle = "General information",
        generalInfoSubtitle = "Information sources and privacy",
        generalInfoText = "VORQI answers questions about VORQYNE from its " +
            "own knowledge. For general topics – such as people, places " +
            "or historical events – it may also draw on publicly " +
            "available Wikipedia articles, and it shows the source below " +
            "the answer. Without internet, VORQI still helps with the " +
            "knowledge stored on your phone. For important decisions, " +
            "it is worth opening and checking the source.\n\nPrivacy: " +
            "when searching, only a short search term related to the " +
            "question is sent, not your chat history.\n\nVoice " +
            "features: speech recognition and reading aloud are handled " +
            "by your phone's service; recognition may use the internet " +
            "depending on your phone settings.",
        wikipediaMode = "Wikipedia mode",
        wikipediaOn = "on",
        wikipediaOff = "off",
        answerLanguageOnly = "VORQI's answer language",
        chipPoem = "Write a poem",
        chipPoemPrompt = "Write a short, funny 4-line rhyming poem about a " +
            "cat that is afraid of cucumbers! Every line should be different.",
        chipTranslate = "Translate something",
        chipTranslatePrefill = "Translate into Hungarian: ",
        chipIdea = "Give me an idea",
        chipIdeaPrompt = "Give me 5 ideas for what to cook with chicken " +
            "and potatoes!",
        deletedMessage = "Okay, I deleted the chat. 😊",
        memorySaved = "Okay, I'll remember that. 😊",
        modelDownloadTitle = "Download AI model (once)",
        modelDownloadButton = "Download over Wi-Fi",
        loadingModel = "Loading AI model…",
        queuedMessage = "Loading… I queued your question and will answer " +
            "as soon as I'm ready. 😊",
        errorAnswer = "I couldn't answer that just now. Please try again!",
        clarification = "Sorry, I didn't understand that exactly. Could you " +
            "write it more clearly, please? Then I can surely help you.",
        chooseHelp = "No problem, I'll help you choose. ",
        writeOwnWords = "Okay, please write it in your own words, as " +
            "clearly as you can.",
        infoSourceTitle = "Information source",
        infoSourceSubtitle = "Wikipedia + offline knowledge",
        voiceTitle = "🎙️ VORQI's voice",
        voiceSubtitle = "In live chat and when reading aloud",
        voiceMale = "Male",
        voiceFemale = "Female",
        voicePreview = "▶ Play voice sample",
        voiceSavedNote = "The setting applies immediately and is saved."
    )
}


/** Egy Beállítások-menüpont; az azonosító dönti el, mi nyílik meg. */
data class SettingsItem(
    val id: String,
    val title: String,
    val subtitle: String
)

/**
 * Beállítások menüje: külön Általános információ menüpont az
 * információforrásokról, és a Wikipédia-mód ki/be kapcsolója.
 */
object SettingsMenu {
    const val GENERAL_INFO_ID = "general_info"
    const val WIKIPEDIA_ID = "wikipedia_mode"

    fun items(ui: UiStrings, wikipediaEnabled: Boolean): List<SettingsItem> =
        listOf(
            SettingsItem(
                id = GENERAL_INFO_ID,
                title = ui.generalInfoTitle,
                subtitle = ui.generalInfoSubtitle
            ),
            SettingsItem(
                id = WIKIPEDIA_ID,
                title = ui.wikipediaMode,
                subtitle = if (wikipediaEnabled) ui.wikipediaOn else ui.wikipediaOff
            )
        )
}
