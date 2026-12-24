package com.vorqyne.vorqi

import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder

/**
 * Wikipédiás mód: EXTRA forrás a meglévő offline működés fölé.
 *
 * A jelenlegi offline Qwen-modell, a VORQYNE/bolt tudásbázis és minden
 * korábbi javítás változatlan marad. A Wikipédia csak általános,
 * tényszerű random kérdéseknél segít: először magyar, ha nincs
 * releváns találat, angol Wikipédián keresünk a hivatalos
 * MediaWiki API-val (kulcs nélkül, scraping és fizetős szolgáltatás
 * nélkül). VORQYNE/bolt kérdésre továbbra is a helyi tudásbázis az
 * elsődleges, köszönésre/csevegésre/kreatív feladatra nem keresünk.
 *
 * Adatvédelem: csak az aktuális kérdés rövid keresőkifejezése megy ki,
 * beszélgetési előzmény, személyes adat és VORQYNE-fiókadat soha.
 * Érzékenynek tűnő személyes kérdést nem küldünk ki.
 *
 * Ha nincs internet, timeout van vagy nincs releváns találat, az app
 * csendben visszaáll a jelenlegi offline válaszra.
 */

/** Egy lekért Wikipédia-cikk kivonata forráslinkkel. */
data class WikiArticle(
    val title: String,
    val extract: String,
    val url: String,
    val language: String
) {
    /** Rövid forrásjelölés a válasz végére, a választott nyelven. */
    fun sourceLine(language: AppLanguage = Languages.default): String {
        val label = when (language.code) {
            "hu" -> "Forrás: Wikipédia"
            "de" -> "Quelle: Wikipedia"
            else -> "Source: Wikipedia"
        }
        return "$label – $title"
    }

    /** Előzménybe menthető forrásjelölés kattintható linkkel. */
    fun sourceLineWithUrl(language: AppLanguage = Languages.default): String =
        "${sourceLine(language)}\n$url"
}

/** Hálózati réteg határa, hogy a keresés mockolt válaszokkal tesztelhető legyen. */
fun interface WikiTransport {
    /** Blokkoló GET; hiba esetén kivételt dob (offline tartalék). */
    fun get(url: String): String
}

/** Valódi HTTP-szállítás rövid timeouttal és leíró User-Agenttel. */
class HttpWikiTransport : WikiTransport {
    override fun get(url: String): String {
        val connection = URL(url).openConnection() as HttpURLConnection
        try {
            connection.connectTimeout = CONNECT_TIMEOUT_MS
            connection.readTimeout = READ_TIMEOUT_MS
            connection.requestMethod = "GET"
            connection.setRequestProperty("User-Agent", USER_AGENT)
            connection.setRequestProperty("Accept", "application/json")
            val code = connection.responseCode
            if (code !in 200..299) throw IOException("Wikipédia HTTP $code")
            return connection.inputStream.bufferedReader(Charsets.UTF_8).use { it.readText() }
        } finally {
            connection.disconnect()
        }
    }

    companion object {
        const val CONNECT_TIMEOUT_MS = 3_500
        const val READ_TIMEOUT_MS = 4_500
        // A Wikimedia leíró User-Agentet kér az API-használathoz.
        const val USER_AGENT =
            "VORQI-AiSegedTeszt/0.2.5 (VORQYNE AI seged tesztapp; " +
                "https://hu.wikipedia.org/wiki/Wikip%C3%A9dia:API) Kotlin"
    }
}

/**
 * Mikor szabad/érdemes Wikipédián keresni. Determinisztikus előszűrő,
 * hogy a keresés soha ne menjen ki VORQYNE/bolt kérdésre, köszönésre,
 * csevegésre, kreatív feladatra vagy érzékeny személyes kérdésre.
 */
object WikipediaPolicy {

    enum class Decision {
        /** Általános tényszerű kérdés: mehet a Wikipédia-keresés. */
        SEARCH,
        /** Nem keresünk: a jelenlegi offline működés válaszol. */
        OFFLINE,
        /**
         * Friss információt igénylő kérdés forrás nélkül: offline válasz,
         * de őszinte korláttal, kitalálás helyett.
         */
        OFFLINE_FRESH
    }

    /** Kreatív/csevegős feladatok: ezekre nem keresünk. */
    private val creativeSignals = listOf(
        "vicc", "vers", "mese", "tortenet", "novella", "dal", "enek",
        "fordits", "forditas", "forditsd", "otlet", "otletet",
        "unatkozom", "beszelgessunk", "beszelgetni", "mit csinaljak",
        "szomoru", "rossz kedvem", "faradt vagyok", "jatekot",
        "talaljunk ki", "kepzeld el", "irj egy", "irj nekem",
        "fogalmazz", "koszonto", "uzenetet irj", "szerelmes"
    )

    /** Érzékeny személyes tartalom: ilyet soha nem küldünk ki. */
    private val sensitiveSignals = listOf(
        "lakcim", "cimem", "telefonszam", "telefonom", "jelszo",
        "bankkartya", "bankszamla", "szemelyi", "taj szam", "tajszam",
        "adoazonosito", "email cimem", "e mail cimem", "hol lakom",
        "a nevem", "en vagyok", "rolam", "csaladom", "felesegem",
        "ferjem", "gyerekem", "kislanyom", "kisfiam", "anyukam",
        "apukam", "munkahelyem", "fizetesem", "mennyit keresek",
        "betegsegem", "orvosom", "gyogyszerem", "rendszamom"
    )

    /** Friss információt igénylő kérdések: a Wikipédia nem forrás rájuk. */
    private val freshSignals = listOf(
        "idojaras", "idojarast", "ma lesz", "holnap lesz", "hirek",
        "friss hir", "aktualis", "jelenleg", "most eppen", "arfolyam",
        "euro ara", "dollar ara", "benzin ara", "uzemanyag ara",
        "tozsde", "eredmeny", "meccs", "gyozott", "nyert ma",
        "mennyi az ido", "hany ora", "milyen nap van ma", "mai nap",
        "akcio", "leertekel", "mennyibe kerul most", "nyitva van e most"
    )

    /** Tényszerű kérdésjelzések (ékezetlehántott alakban). */
    private val factualSignals = listOf(
        "ki volt", "ki az", "ki a", "mi az", "mi a", "mit jelent",
        "mikor", "hol van", "hol talalhato", "miert", "hogyan mukodik",
        "hogy mukodik", "mennyi", "hany", "melyik", "milyen",
        "mondj valamit", "meselj", "mit tudsz", "magyarazd el",
        "magyarazd", "honnan ered", "mibol van", "mibol keszul",
        "mire jo", "mire hasznaljak", "ki irta", "ki festette",
        "ki talalta fel", "mikor szuletett", "mikor halt meg",
        "mi a fovarosa", "fovarosa", "legnagyobb", "legmagasabb",
        "leghosszabb", "who is", "who was", "what is", "when was",
        "where is", "why is", "how does"
    )

    private val queryStopwords = setOf(
        "ki", "volt", "az", "a", "mi", "mit", "jelent", "mikor", "hol",
        "van", "vannak", "miert", "hogyan", "hogy", "mukodik", "mennyi",
        "hany", "melyik", "milyen", "mondj", "valamit", "meselj",
        "tudsz", "magyarazd", "el", "kerem", "szeretnem", "tudni",
        "honnan", "ered", "mibol", "mire", "jo", "hasznaljak", "irta",
        "festette", "talalta", "fel", "szuletett", "halt", "meg",
        "fovarosa", "es", "is", "vagy", "de", "hogyha", "ha", "akkor",
        "who", "was", "is", "the", "what", "when", "where", "why",
        "how", "does", "about", "tell", "me"
    )

    fun decision(question: String, internetEnabled: Boolean): Decision {
        if (!internetEnabled) return Decision.OFFLINE
        val normalized = KnowledgeRetriever.normalize(question)
        if (normalized.isBlank()) return Decision.OFFLINE
        // Köszönés, smalltalk, identitás, törlés: jelenlegi kezelés marad.
        if (ResponsePolicy.isDirectReply(question)) return Decision.OFFLINE
        if (ResponsePolicy.isDeleteCommand(question)) return Decision.OFFLINE
        // Érzékeny személyes kérdés soha nem megy ki.
        if (sensitiveSignals.any { normalized.contains(it) }) return Decision.OFFLINE
        // Friss információ (időjárás, árfolyam, hír): Wikipédia nem
        // forrás, őszinte offline korlát. VORQYNE-témánál a helyi
        // tudásbázis dönt, ezért ott nem ez az ág érvényes.
        val vorqyneWords = listOf("vorqyne", "live", "lajv", "coin", "bolt", "rendeles")
        if (freshSignals.any { normalized.contains(it) } &&
            vorqyneWords.none { normalized.contains(it) }
        ) {
            return Decision.OFFLINE_FRESH
        }
        // VORQYNE/bolt kérdés: helyi tudásbázis az elsődleges, bizonytalan
        // VORQYNE-gyanúnál sem küldjük ki a kérdést.
        val retrieval = KnowledgeRetriever.retrieve(question)
        if (retrieval.confident || retrieval.looksVorqyneRelated) {
            return Decision.OFFLINE
        }
        // Kreatív feladat és unalomból írt csevegés: nem keresünk.
        if (creativeSignals.any { normalized.contains(it) }) return Decision.OFFLINE
        // Friss információ: Wikipédia nem forrás, őszinte offline korlát.
        if (freshSignals.any { normalized.contains(it) }) {
            return Decision.OFFLINE_FRESH
        }
        // Matematikai művelet nem igényel keresést.
        if (Regex("\\d\\s*[-+*/x×]\\s*\\d").containsMatchIn(question)) {
            return Decision.OFFLINE
        }
        val contentTokens = searchQuery(question)
            .split(" ").filter { it.length >= 2 }
        if (contentTokens.isEmpty()) return Decision.OFFLINE
        val factual = factualSignals.any { normalized.contains(it) }
        // Tényszerű kérdésjelzés vagy legalább kétszavas tartalmi kifejezés
        // (pl. „Petőfi Sándor”) esetén érdemes keresni.
        return if (factual || contentTokens.size >= 2) {
            Decision.SEARCH
        } else {
            Decision.OFFLINE
        }
    }

    fun shouldSearch(question: String, internetEnabled: Boolean): Boolean =
        decision(question, internetEnabled) == Decision.SEARCH

    /**
     * Rövid keresőkifejezés az aktuális kérdésből: kérdés-szavak nélkül,
     * legfeljebb 6 tartalmi szó / 80 karakter. Az eredeti (ékezetes)
     * alak marad, ékezet nélküli és elütéses kérdéssel is működik,
     * mert a Wikipédia keresője azokra is találatot ad.
     */
    fun searchQuery(question: String): String {
        val words = question
            .replace(Regex("[?!.…,:;\"'„”«»()\\[\\]]"), " ")
            .split(Regex("\\s+"))
            .map { it.trim() }
            .filter { it.isNotEmpty() }
            .filter { KnowledgeRetriever.normalize(it) !in queryStopwords }
        return words.take(6).joinToString(" ").take(80).trim()
    }

    /**
     * A modellnek adott kontextus Wikipédia-találat esetén: csak a
     * kivonat alapján válaszoljon, új tényt ne találjon ki.
     */
    fun promptFor(
        question: String,
        article: WikiArticle,
        answerLanguage: AppLanguage = Languages.default
    ): String =
        "Wikipédia-kivonat a kérdéshez (cikk: „${article.title}”). " +
            "Csak ebből a kivonatból válaszolj, új tényt, dátumot vagy " +
            "számot ne találj ki. Ha a kivonat nem válaszolja meg a " +
            "kérdést, mondd meg őszintén, hogy erre nem találtál biztos " +
            "választ. Fogalmazz röviden, egyszerű és helyes mondatokban, " +
            "a saját szavaiddal, ${answerLanguage.englishName} nyelven " +
            "(${answerLanguage.nativeName}). Forrásjelölést ne írj, " +
            "azt az app teszi hozzá.\n\n" +
            "Kivonat:\n${article.extract}\n\n" +
            "A felhasználó kérdése: $question"

    /**
     * Friss információt igénylő kérdés forrás nélkül: a modell őszintén
     * jelezze a korlátot, ne találjon ki mai adatot.
     */
    fun freshInfoPrompt(
        question: String,
        answerLanguage: AppLanguage = Languages.default
    ): String =
        "A felhasználó friss információt kérdez, amihez most nincs " +
            "elérhető forrásod. Ne találj ki mai hírt, időjárást, árat " +
            "vagy eredményt. Röviden és őszintén mondd meg " +
            "${answerLanguage.englishName} nyelven " +
            "(${answerLanguage.nativeName}), hogy friss információt nem " +
            "tudsz biztosan, és ajánld fel, hogy általános kérdésben " +
            "szívesen segítesz.\n\n" +
            "A felhasználó kérdése: $question"
}

/**
 * Wikipédia-kereső: magyar Wikipédia először, angol tartalékkal,
 * eredmény-gyorsítótárral. Bármilyen hiba esetén null-t ad vissza,
 * a hívó ilyenkor csendben offline válaszra áll vissza.
 */
class WikipediaClient(
    private val transport: WikiTransport = HttpWikiTransport()
) {
    private val cache = object : LinkedHashMap<String, WikiArticle?>(
        16, 0.75f, true
    ) {
        override fun removeEldestEntry(
            eldest: MutableMap.MutableEntry<String, WikiArticle?>
        ): Boolean = size > MAX_CACHE_ENTRIES
    }

    /**
     * Keresés a kérdéshez a választott nyelv Wikipédia-kiadásában
     * először, magyar/angol tartalékkal. Null = nincs releváns
     * találat vagy hiba (offline tartalék).
     */
    fun search(
        question: String,
        preferredLanguage: AppLanguage = Languages.default
    ): WikiArticle? {
        val query = WikipediaPolicy.searchQuery(question)
        if (query.isBlank()) return null
        val cacheKey = preferredLanguage.wikiCode + ":" +
            KnowledgeRetriever.normalize(query)
        synchronized(cache) {
            if (cache.containsKey(cacheKey)) return cache[cacheKey]
        }
        val article = runCatching {
            var found: WikiArticle? = null
            for (language in Languages.wikiOrder(preferredLanguage)) {
                found = searchLanguage(language, query, question)
                if (found != null) break
            }
            found
        }.getOrNull()
        synchronized(cache) { cache[cacheKey] = article }
        return article
    }

    private fun searchLanguage(
        language: String,
        query: String,
        question: String
    ): WikiArticle? {
        val encoded = URLEncoder.encode(query, "UTF-8")
        val url = "https://$language.wikipedia.org/w/api.php" +
            "?action=query&generator=search&gsrsearch=$encoded" +
            "&gsrlimit=3&prop=extracts%7Cinfo&exintro=1&explaintext=1" +
            "&inprop=url&format=json&formatversion=2"
        val json = transport.get(url)
        val pages = MiniJson.pages(json)
        return pages
            .mapNotNull { page ->
                val title = page["title"] as? String ?: return@mapNotNull null
                val extract = (page["extract"] as? String)?.trim().orEmpty()
                if (extract.length < MIN_EXTRACT_LENGTH) return@mapNotNull null
                val fullUrl = page["fullurl"] as? String
                    ?: "https://$language.wikipedia.org/wiki/" +
                        URLEncoder.encode(title.replace(" ", "_"), "UTF-8")
                val index = (page["index"] as? Number)?.toInt() ?: Int.MAX_VALUE
                Triple(
                    WikiArticle(title, truncateExtract(extract), fullUrl, language),
                    relevance(query, title, extract),
                    index
                )
            }
            .filter { it.second > 0 }
            .sortedWith(
                compareByDescending<Triple<WikiArticle, Int, Int>> { it.second }
                    .thenBy { it.third }
            )
            .firstOrNull()?.first
    }

    /**
     * Relevancia: hány keresőszó szerepel a címben/kivonatban
     * (ékezet- és elütés-tűrően). Nulla esetén a találat nem releváns,
     * így angol tartalékként sem kapunk véletlen cikket.
     */
    private fun relevance(query: String, title: String, extract: String): Int {
        val queryTokens = KnowledgeRetriever.normalize(query)
            .split(" ").filter { it.length >= 3 }
        if (queryTokens.isEmpty()) return 0
        val titleTokens = KnowledgeRetriever.normalize(title)
            .split(" ").filter { it.length >= 2 }
        val extractTokens = KnowledgeRetriever.normalize(extract.take(600))
            .split(" ").filter { it.length >= 3 }.toSet()
        var score = 0
        for (token in queryTokens) {
            when {
                titleTokens.any {
                    KnowledgeRetriever.tokenScore(token, it) >= 2.5
                } -> score += 3
                token in extractTokens -> score += 1
                extractTokens.any {
                    KnowledgeRetriever.tokenScore(token, it) >= 2.5
                } -> score += 1
            }
        }
        return score
    }

    private fun truncateExtract(extract: String): String {
        if (extract.length <= MAX_EXTRACT_LENGTH) return extract
        val cut = extract.take(MAX_EXTRACT_LENGTH)
        val lastSentence = maxOf(
            cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? ")
        )
        return if (lastSentence > MAX_EXTRACT_LENGTH / 2) {
            cut.take(lastSentence + 1).trim()
        } else {
            cut.trim() + "…"
        }
    }

    companion object {
        const val MAX_CACHE_ENTRIES = 32
        const val MIN_EXTRACT_LENGTH = 80
        const val MAX_EXTRACT_LENGTH = 1_200
    }
}

/**
 * Minimális JSON-olvasó a MediaWiki API válaszához (query.pages lista).
 * Azért saját, hogy egységtesztben mockolt válasszal is fusson, és ne
 * kelljen új függőség az appba.
 */
internal object MiniJson {

    fun pages(json: String): List<Map<String, Any?>> {
        val root = parse(json) as? Map<*, *> ?: return emptyList()
        val query = root["query"] as? Map<*, *> ?: return emptyList()
        val pages = query["pages"] as? List<*> ?: return emptyList()
        return pages.mapNotNull { page ->
            (page as? Map<*, *>)?.entries?.associate { (key, value) ->
                key.toString() to value
            }
        }
    }

    private class Parser(private val text: String) {
        private var pos = 0

        fun parseValue(): Any? {
            skipWhitespace()
            if (pos >= text.length) return null
            return when (text[pos]) {
                '{' -> parseObject()
                '[' -> parseArray()
                '"' -> parseString()
                't' -> parseLiteral("true", true)
                'f' -> parseLiteral("false", false)
                'n' -> parseLiteral("null", null)
                else -> parseNumber()
            }
        }

        private fun skipWhitespace() {
            while (pos < text.length && text[pos].isWhitespace()) pos++
        }

        private fun parseObject(): Map<String, Any?> {
            val result = mutableMapOf<String, Any?>()
            pos++ // {
            skipWhitespace()
            if (pos < text.length && text[pos] == '}') {
                pos++
                return result
            }
            while (pos < text.length) {
                skipWhitespace()
                val key = parseString()
                skipWhitespace()
                if (pos < text.length && text[pos] == ':') pos++
                result[key] = parseValue()
                skipWhitespace()
                if (pos < text.length && text[pos] == ',') {
                    pos++
                } else {
                    if (pos < text.length && text[pos] == '}') pos++
                    break
                }
            }
            return result
        }

        private fun parseArray(): List<Any?> {
            val result = mutableListOf<Any?>()
            pos++ // [
            skipWhitespace()
            if (pos < text.length && text[pos] == ']') {
                pos++
                return result
            }
            while (pos < text.length) {
                result.add(parseValue())
                skipWhitespace()
                if (pos < text.length && text[pos] == ',') {
                    pos++
                } else {
                    if (pos < text.length && text[pos] == ']') pos++
                    break
                }
            }
            return result
        }

        private fun parseString(): String {
            val builder = StringBuilder()
            pos++ // nyitó idézőjel
            while (pos < text.length) {
                val char = text[pos++]
                when (char) {
                    '"' -> return builder.toString()
                    '\\' -> {
                        if (pos >= text.length) break
                        when (val escaped = text[pos++]) {
                            '"' -> builder.append('"')
                            '\\' -> builder.append('\\')
                            '/' -> builder.append('/')
                            'b' -> builder.append('\b')
                            'f' -> builder.append('\u000C')
                            'n' -> builder.append('\n')
                            'r' -> builder.append('\r')
                            't' -> builder.append('\t')
                            'u' -> {
                                if (pos + 4 <= text.length) {
                                    val hex = text.substring(pos, pos + 4)
                                    builder.append(hex.toInt(16).toChar())
                                    pos += 4
                                }
                            }
                            else -> builder.append(escaped)
                        }
                    }
                    else -> builder.append(char)
                }
            }
            return builder.toString()
        }

        private fun parseLiteral(literal: String, value: Any?): Any? {
            if (text.startsWith(literal, pos)) pos += literal.length
            return value
        }

        private fun parseNumber(): Number? {
            val start = pos
            while (pos < text.length && text[pos] in "-+0123456789.eE") pos++
            return text.substring(start, pos).toDoubleOrNull()
        }
    }

    private fun parse(json: String): Any? = parseAny(json)

    /** Általános JSON-olvasás a csevegéstároló számára is. */
    fun parseAny(json: String): Any? =
        runCatching { Parser(json).parseValue() }.getOrNull()
}
