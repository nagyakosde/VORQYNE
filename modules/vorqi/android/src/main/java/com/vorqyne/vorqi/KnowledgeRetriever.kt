package com.vorqyne.vorqi

import java.text.Normalizer

/**
 * Ékezet- és elütés-tűrő VORQYNE-tudás visszakeresés.
 *
 * - Unicode-normalizálás és ékezetlehántás (á→a, ő→o, ű→u stb.)
 * - kisbetűsítés, írásjel- és szóköz-normalizálás
 * - magyar szinonimák/szleng kanonizálása (lájv→live, érme→coin, frame→keret)
 * - fuzzy tokenillesztés elütésekre, betűkihagyásra és betűcserére
 *   (Levenshtein-távolság + előtag-illesztés)
 *
 * A visszakeresett tudásrészek kontextusként mennek a helyi AI-modellnek;
 * a végső választ az AI fogalmazza szabadon, nem rögzített sablonszöveg.
 */
object KnowledgeRetriever {

    data class Result(
        val entries: List<KnowledgeEntry>,
        val bestScore: Double,
        val looksVorqyneRelated: Boolean,
        /** Legvalószínűbb témák bizonytalan kérdésnél is, pontosításhoz. */
        val candidates: List<KnowledgeEntry> = entries
    ) {
        /** Van elég biztos tudás a válaszhoz. */
        val confident: Boolean get() = entries.isNotEmpty() && bestScore >= CONFIDENT_SCORE

        /** VORQYNE-kérdésnek tűnik, de bizonytalan: vissza kell kérdezni. */
        val uncertainVorqyne: Boolean get() = looksVorqyneRelated && !confident
    }

    private const val CONFIDENT_SCORE = 2.5

    /**
     * Aktív tudásbázis. Alapértelmezésben a beépített másolat; az app
     * induláskor a verziózott JSON assetből tölti be, így a tudás a modell
     * újratanítása nélkül frissíthető.
     */
    var knowledgeBase: KnowledgeBase =
        KnowledgeBase(version = 1, updatedAt = "2026-12-20", entries = VorqyneKnowledge.entries)

    private val stopwords = setOf(
        "a", "az", "es", "hogy", "hogyan", "mit", "mi", "miert", "mikor",
        "hol", "honnan", "hova", "ki", "kik", "mennyi", "mennyibe", "hany",
        "lehet", "tudok", "tudom", "kell", "van", "vannak", "lesz", "volt",
        "meg", "el", "le", "fel", "ki", "be", "at", "ra", "re", "rol",
        "bol", "tol", "hoz", "nal", "val", "ba", "ban", "ben", "ig",
        "kerem", "szeretnem", "akarok", "segits", "mond", "mondd", "adj", "otlet", "otletet",
        "vorqyne", "vorqynba", "vorqynban", "appban", "appba", "alkalmazasban"
    )

    /** Szinonima/szleng → kanonikus alak (ékezetlehántott formában). */
    private val synonyms = mapOf(
        "lajv" to "live", "lajvot" to "live", "liveot" to "live",
        "liveozni" to "live", "liveozas" to "live", "streamelni" to "live",
        "stream" to "live", "kozvetiteni" to "live", "elozo" to "live",
        "erme" to "coin", "penz" to "coin", "coinba" to "coin",
        "coint" to "coin", "coinnal" to "coin", "coinert" to "coin",
        "frame" to "keret", "keretet" to "keret", "keretek" to "keret",
        "profilkeretet" to "keret", "profilkeret" to "keret",
        "gift" to "ajandek", "ajandekot" to "ajandek", "ajandekok" to "ajandek",
        "shop" to "webshop", "bolt" to "webshop", "boltbol" to "webshop",
        "aruhaz" to "webshop", "rendelni" to "rendeles", "rendelek" to "rendeles",
        "rendeltem" to "rendeles", "megrendeles" to "rendeles",
        "porgetni" to "porgetes", "porgethetem" to "porgetes",
        "kereket" to "szerencsekerek", "kerek" to "szerencsekerek",
        "jatekot" to "jatek", "jatszani" to "jatek", "parbajt" to "parbaj",
        "feltolteni" to "feltoltes", "feltoltom" to "feltoltes",
        "videot" to "video", "videok" to "video",
        "kommentet" to "komment", "hozzaszolast" to "komment",
        "uzenetet" to "uzenet", "irni" to "uzenet",
        "kovetni" to "kovetes", "kovetem" to "kovetes",
        "regisztralni" to "regisztracio", "regisztralok" to "regisztracio",
        "belepni" to "bejelentkezes", "bejelentkezni" to "bejelentkezes",
        "jelszot" to "jelszo", "jelszavam" to "jelszo",
        "eves" to "korhatar", "evesen" to "korhatar", "koru" to "korhatar",
        "szallitast" to "szallitas", "kiszallitas" to "szallitas",
        "visszakuldeni" to "visszakuldes", "visszakuldom" to "visszakuldes",
        "fizetni" to "fizetes", "kartyaval" to "fizetes",
        "kosarba" to "kosar", "kosarat" to "kosar",
        "meretet" to "meret", "meretben" to "meret",
        "bogret" to "bogre", "matricat" to "matrica",
        "pulover" to "kapucnis", "pulcsit" to "kapucnis",
        "frissiteni" to "frissites", "frissul" to "frissites",
        "hibas" to "hiba", "rossz" to "hiba", "nemjo" to "hiba",
        "nyelvet" to "nyelv", "forditani" to "forditas",
        "profilkepet" to "profilkep", "avatarom" to "profilkep",
        "vendeg" to "vendegek", "vendegem" to "vendegek",
        "moderator" to "moderacio", "nemitas" to "moderacio",
        "jelenteni" to "jelentes", "panaszt" to "panasz",
        "beallitasokban" to "beallitasok", "ertesitest" to "ertesites",
        "profikeretet" to "keret", "profikeret" to "keret",
        "tolthetek" to "feltoltes", "megosztasa" to "megosztas",
        "jelenthetek" to "jelentes", "kerekkel" to "szerencsekerek",
        "kovethetek" to "kovetes", "valtok" to "keret",
        "androidra" to "android", "iphone-ra" to "iphone", "iphonera" to "iphone",
        "vorki" to "vorqi", "vorqit" to "vorqi", "nevedet" to "neved"
    )

    /**
     * Túl általános kulcsszavak: önmagukban nem bizonyítják, hogy a
     * kérdés VORQYNE-ról szól (pl. „Magyarázd el, miért kék az ég?”
     * nem nyelvi/fordítási kérdés). Több szavas kulcsszóban továbbra
     * is számítanak pontos egyezésként.
     */
    private val genericKeywordTokens = setOf(
        "magyar", "angol", "nemet", "app", "seged", "kerdes", "valasz",
        "indul", "mukodik", "nincs", "van"
    )

    private val vorqyneSignals = setOf(
        "vorqyne", "live", "coin", "keret", "gemstorm", "szerencsekerek",
        "ajandek", "webshop", "nexus", "aether", "prisma", "ignis",
        "velocity", "noctis", "langorveny", "feed", "trending", "felfedezes", "vorqi"
    )

    fun normalize(text: String): String {
        val decomposed = Normalizer.normalize(text.lowercase(), Normalizer.Form.NFD)
        val stripped = decomposed.replace(Regex("\\p{Mn}+"), "")
        return stripped
            .replace(Regex("[^a-z0-9]+"), " ")
            .trim()
            .replace(Regex("\\s+"), " ")
    }

    fun tokens(text: String): List<String> =
        normalize(text).split(" ")
            .filter { it.length >= 2 && it !in stopwords }
            .map { synonyms[it] ?: it }

    /** Levenshtein-távolság, korai kilépéssel a megengedett maximum felett. */
    internal fun editDistance(a: String, b: String, max: Int): Int {
        if (kotlin.math.abs(a.length - b.length) > max) return max + 1
        var prev = IntArray(b.length + 1) { it }
        for (i in 1..a.length) {
            val curr = IntArray(b.length + 1)
            curr[0] = i
            var rowMin = curr[0]
            for (j in 1..b.length) {
                val cost = if (a[i - 1] == b[j - 1]) 0 else 1
                curr[j] = minOf(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost)
                rowMin = minOf(rowMin, curr[j])
            }
            if (rowMin > max) return max + 1
            prev = curr
        }
        return prev[b.length]
    }

    /** Egy kérdéstoken és egy kulcsszó illeszkedési pontszáma 0..3. */
    internal fun tokenScore(queryToken: String, keywordToken: String): Double {
        if (queryToken == keywordToken) return 3.0
        // Előtag-illesztés ragozásra: liveozas ~ live, keretek ~ keret.
        if (queryToken.length >= 4 && keywordToken.length >= 4 &&
            (queryToken.startsWith(keywordToken) || keywordToken.startsWith(queryToken))
        ) return 2.5
        val maxDist = when {
            keywordToken.length >= 8 -> 2
            keywordToken.length >= 5 -> 1
            else -> 0
        }
        if (maxDist == 0) return 0.0
        // Betűcsere (transzpozíció) egy hibának számít.
        if (queryToken.length == keywordToken.length) {
            val diffs = queryToken.indices.filter { queryToken[it] != keywordToken[it] }
            if (diffs.size == 2 && diffs[1] == diffs[0] + 1 &&
                queryToken[diffs[0]] == keywordToken[diffs[1]] &&
                queryToken[diffs[1]] == keywordToken[diffs[0]]
            ) return 2.5
        }
        return if (editDistance(queryToken, keywordToken, maxDist) <= maxDist) 1.5 else 0.0
    }

    fun retrieve(
        question: String,
        limit: Int = 3,
        entries: List<KnowledgeEntry> = knowledgeBase.entries
    ): Result {
        val queryTokens = tokens(question)
        val normalized = normalize(question)
        val related = vorqyneSignals.any { signal ->
            queryTokens.any { tokenScore(it, signal) >= 2.5 } ||
                normalized.contains(signal)
        }
        if (queryTokens.isEmpty()) {
            if (normalized.contains("vorqyne")) {
                val intro = entries.first { it.id == "mi-a-vorqyne" }
                return Result(listOf(intro), CONFIDENT_SCORE, true)
            }
            return Result(emptyList(), 0.0, related)
        }

        val scored = entries.map { entry ->
            val keywordTokens = entry.keywords.flatMap { tokens(it) }
                .filter { it !in genericKeywordTokens }.distinct()
            val titleTokens = tokens(entry.title)
            var score = 0.0
            for (qt in queryTokens) {
                val bestKeyword = keywordTokens.maxOfOrNull { tokenScore(qt, it) } ?: 0.0
                val bestTitle = titleTokens.maxOfOrNull { tokenScore(qt, it) } ?: 0.0
                score += maxOf(bestKeyword, bestTitle)
            }
            // Több szavas kulcsszó pontos egyezése extra pont.
            for (keyword in entry.keywords) {
                val nk = normalize(keyword)
                if (nk.contains(" ") && normalized.contains(nk)) score += 3.0
            }
            val exactMatches = queryTokens.count { it in keywordTokens }
            Triple(entry, score, exactMatches)
        }.filter { it.second > 0.0 }
            .sortedWith(compareByDescending<Triple<KnowledgeEntry, Double, Int>> { it.second }
                .thenByDescending { it.third })

        val best = scored.firstOrNull()?.second ?: 0.0
        val selected = if (best >= CONFIDENT_SCORE) {
            scored.filter { it.second >= maxOf(CONFIDENT_SCORE, best * 0.5) }
                .take(limit).map { it.first }
        } else emptyList()
        val candidates = scored.take(3).map { it.first }
        return Result(selected, best, related || selected.isNotEmpty(), candidates)
    }

    /**
     * A modellnek átadott kontextusblokk. Nem sablonválasz: a modell ebből
     * fogalmaz szabadon, a saját szavaival.
     */
    fun contextFor(question: String): String? {
        val normalizedEarly = normalize(question)
        // Muse-kérdés: nem VORQYNE-leírás jár rá. Tényseedet kap a
        // modell, a választ természetesen, saját szavaival fogalmazza.
        if (normalizedEarly.split(" ").any { it == "muse" || it.startsWith("muse") }) {
            return "Tények a kérdéshez (csak ezeket használd, de a választ " +
                "természetesen, a saját szavaiddal fogalmazd, ne másolj " +
                "sablonszöveget, és ne adj általános VORQYNE-leírást): " +
                "A Muse a Meta személyes AI asszisztense. Segít " +
                "kérdésekben, feladatokban, tervezésben, írásban, " +
                "kódolásban és appfejlesztésben, és a felhasználó " +
                "eszközeivel, fájljaival is tud dolgozni. Te VORQI vagy, " +
                "külön segéd a VORQYNE appban, a felhasználó telefonján " +
                "futsz offline; nem vagy Muse. Ha a felhasználó " +
                "ugyanazt kérdezi újra, ne szó szerint ugyanazt válaszold: " +
                "fogalmazd másképp, vagy tegyél hozzá egy új részletet.\n\n" +
                "A felhasználó kérdése: $question"
        }
        // „Miben tudsz segíteni?”: képességekről válaszolj konkrét
        // példákkal, ne általános VORQYNE-leírással.
        val helpPhrases = listOf(
            "miben tudsz segiteni", "miben tudsz nekem segiteni",
            "hogyan tudsz segiteni", "mit tudsz csinalni",
            "mire vagy kepes", "miben segithetsz", "mit tudsz"
        )
        if (helpPhrases.any { normalizedEarly.contains(it) }) {
            return "Tények a kérdéshez (csak ezeket használd, de a választ " +
                "természetesen, a saját szavaiddal fogalmazd, ne másolj " +
                "sablonszöveget, és ne adj általános VORQYNE-leírást): " +
                "VORQI képességei: válaszol VORQYNE-kérdésekre (videó " +
                "feltöltése, LIVE, coin és ajándékok, keretek, " +
                "szerencsekerék, GEMSTORM játék, webshop állapota), " +
                "általános kérdésekre is, fordít, verset és ötleteket " +
                "ír, beszélget, diktálást és élő hangcsevegést tud, 32 " +
                "európai nyelven beszél, és offline, a telefonon fut. " +
                "Friss híreket, időjárást és mai árakat forrás nélkül " +
                "nem tud. A válasz végén kérdezz vissza természetesen, " +
                "hogy most miben segítsen. Ha a felhasználó ugyanazt " +
                "kérdezi újra, fogalmazd másképp, más példákkal.\n\n" +
                "A felhasználó kérdése: $question"
        }
        // Köszönés/smalltalk/identitás: nincs tudásbázis-injektálás,
        // a modell válaszol természetesen.
        if (ResponsePolicy.isDirectReply(question)) return null
        // Általános ötletkérés (játékötlet, programötlet) nem VORQYNE-
        // kérdés, hacsak kifejezetten nem a VORQYNE-ról szól.
        val normalizedQuestion = normalize(question)
        if (normalizedQuestion.contains("otlet") &&
            !normalizedQuestion.contains("vorqyne") &&
            !normalizedQuestion.contains("gemstorm")
        ) return null
        val result = retrieve(question)
        if (result.confident) {
            val blocks = result.entries.joinToString("\n\n") { entry ->
                "[${entry.title}]\n${entry.content}"
            }
            return "VORQYNE-tudásbázis a kérdéshez (csak ezt használd VORQYNE-" +
                "tényekhez, ne találj ki funkciót, árat vagy feltételt; ha valami " +
                "még nem elérhető, azt őszintén jelezd. A tényeket tartsd meg, " +
                "de a választ természetesen, a saját szavaiddal fogalmazd, " +
                "ne másold a tudásbázis szövegét, és ne ismételd szó szerint " +
                "a korábbi válaszodat; ugyanarra a kérdésre másképp válaszolj. Csak az " +
                "aktuális kérdésre " +
                "válaszolj, korábbi témát ne hozz fel):\n$blocks\n\n" +
                "A felhasználó kérdése: $question"
        }
        if (result.uncertainVorqyne) {
            return "A felhasználó kérdése VORQYNE-val kapcsolatosnak tűnik, de " +
                "bizonytalan, pontosan mire gondol. Ne találj ki funkciót, árat " +
                "vagy feltételt. Udvariasan, hibáztatás nélkül kérj pontosítást, " +
                "például: „Elnézést, ezt nem értettem pontosan. Megírnád kérlek " +
                "érthetőbben, lehetőleg ékezetekkel? Így biztosan jól tudok " +
                "segíteni.” Ha vannak valószínű témák, kínálj fel 2-3 konkrét " +
                "választási lehetőséget is.\n\n" +
                "A felhasználó kérdése: $question"
        }
        return null
    }
}
