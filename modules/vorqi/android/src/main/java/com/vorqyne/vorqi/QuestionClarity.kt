package com.vorqyne.vorqi

/**
 * Determinisztikus érthetőség-előszűrő a kis helyi modell elé.
 *
 * Alapelv Ákos kérése szerint: előbb mindig megpróbáljuk megérteni az
 * ékezet nélküli, elütéses és szlenges kérdést. Érthető kérdésnél soha
 * nem kérünk ékezetet és nem oktatjuk ki a felhasználót. Csak valóban
 * érthetetlen, túl rövid, ellentmondásos vagy többféleképpen érthető
 * kérdésnél kérünk udvariasan pontosítást, hibáztatás nélkül, hogy a
 * modell ne találjon ki választ betűhalmazra.
 */
object QuestionClarity {

    const val CLARIFICATION =
        "Elnézést, ezt nem értettem pontosan. Megírnád kérlek érthetőbben, " +
            "lehetőleg ékezetekkel? Így biztosan jól tudok segíteni."

    /** Rövid, önmagában többféleképpen érthető megfogalmazások. */
    private val ambiguousPhrases: Map<String, List<String>> = mapOf(
        "ez" to emptyList(),
        "az" to emptyList(),
        "ezt" to emptyList(),
        "azt" to emptyList(),
        "hogyan" to emptyList(),
        "mennyi" to emptyList(),
        "miert" to emptyList(),
        "segits" to emptyList(),
        "nem mukodik" to listOf("LIVE", "videófeltöltés", "bejelentkezés"),
        "hiba van" to listOf("LIVE", "videófeltöltés", "bejelentkezés"),
        "coin" to listOf(
            "LIVE ajándékok ára",
            "VORQYNE COIN szerzése",
            "a két COIN-rendszer különbsége"
        ),
        "live" to listOf("LIVE indítása", "LIVE nézése", "ajándék küldése LIVE-ban"),
        "lajv" to listOf("LIVE indítása", "LIVE nézése", "ajándék küldése LIVE-ban"),
        "keret" to listOf("keret vásárlása", "keret váltása", "keretek ára"),
        "ajandek" to listOf("LIVE ajándékok", "ajándék küldése", "ajándékok ára"),
        "bolt" to listOf("termékek és méretek", "rendelés menete", "szállítás"),
        "webshop" to listOf("termékek és méretek", "rendelés menete", "szállítás"),
        "rendeles" to listOf(
            "rendelés leadása",
            "rendelés állapotának követése",
            "visszaküldés vagy méretcsere"
        ),
        "rendelesem" to listOf(
            "rendelés állapotának követése",
            "szállítás",
            "visszaküldés vagy méretcsere"
        )
    )

    private val greetings = setOf(
        "szia", "sziasztok", "hali", "csao", "hello", "hi", "hey",
        "jo reggelt", "jo napot", "jo estet", "szep napot",
        "hogy vagy", "mi ujsag", "ki vagy", "mi a neved", "hogy hivnak",
        "koszonom", "koszi", "viszlat", "jo ejt",
        "ok", "oke", "rendben", "igen", "nem"
    )

    /**
     * Gyakori magyar és idegen nyelvű szavak: ha ilyen szerepel a kérdésben,
     * az nyelvszerűnek számít akkor is, ha nem VORQYNE-téma.
     */
    private val commonWords = setOf(
        // magyar kérdő- és segédszavak
        "mi", "mit", "miert", "hogyan", "hogy", "mikor", "hol", "honnan",
        "hova", "ki", "kik", "mennyi", "mennyibe", "hany", "milyen", "melyik",
        "lehet", "tudok", "tudom", "tudsz", "kell", "van", "vannak", "lesz",
        "volt", "nem", "igen", "kerem", "szeretnem", "akarok", "segits",
        "mond", "mondd", "adj", "otlet", "otletet", "csinaljak", "csinalni",
        "kesziteni", "irj", "irni", "forditsd", "fordits", "magyarazd",
        "meselj", "tervezz", "szamold", "mennyire", "miert",
        // gyakori tartalomszavak random kérdésekhez
        "eg", "kek", "hold", "nap", "ido", "idojaras", "recept", "fozzek",
        "csirke", "csirkebol", "krumpli", "krumplibol", "verset", "vers",
        "macska", "macskarol", "kutya", "auto", "dizel", "motor", "gyerek",
        "kirandulas", "kirandulast", "tortenet", "tortenetet", "iskola",
        "munka", "penz", "egeszseg", "sport", "zene", "film", "konyv",
        "orszag", "varos", "budapest", "magyarorszag", "nemetorszag",
        "petofi", "sandor", "tortenelem", "matematika", "szamitas",
        // angol / német alapok
        "what", "why", "how", "when", "where", "who", "can", "could",
        "please", "help", "write", "tell", "explain", "the", "is", "are",
        "was", "ich", "wie", "warum", "was", "kannst", "bitte", "danke",
        "bonjour", "comment", "merci"
    )

    private val keyboardSequences = listOf(
        "qwert", "wertz", "asdf", "sdfg", "zxcv", "yxcv", "xcvb",
        "hjkl", "jkl;", "12345", "67890"
    )

    /**
     * Visszaadja az udvarias pontosításkérést, ha a kérdés valóban
     * érthetetlen vagy túl kétértelmű; különben null-t (a modell válaszol).
     */
    fun clarificationFor(question: String): String? {
        val trimmed = question.trim()
        val normalized = KnowledgeRetriever.normalize(trimmed)
        if (normalized.isEmpty()) return CLARIFICATION
        if (normalized in greetings) return null

        // Rövid, önmagában kétértelmű megfogalmazás: választási lehetőségekkel.
        ambiguousPhrases[normalized]?.let { options ->
            return withOptions(options)
        }

        val retrieval = KnowledgeRetriever.retrieve(trimmed)
        // Biztosan felismert VORQYNE/bolt kérdés: érthető, soha nem kérünk
        // ékezetet, akkor sem, ha ékezet nélkül vagy elütéssel írták.
        if (retrieval.confident) return null

        val rawTokens = normalized.split(" ").filter { it.isNotEmpty() }
        val contentTokens = KnowledgeRetriever.tokens(trimmed)

        // Csak mutató-/kérdőszó, tartalom nélkül: nem tudjuk, mire gondol.
        if (contentTokens.isEmpty()) return CLARIFICATION

        // VORQYNE-jel van, de a téma bizonytalan: pontosítás a valószínű
        // témákkal, kitalált válasz helyett.
        if (retrieval.uncertainVorqyne) {
            val options = retrieval.candidates.map { it.title }.distinct().take(3)
            return withOptions(
                options.ifEmpty {
                    listOf("LIVE", "ajándékok és COIN", "webshop és rendelés")
                }
            )
        }

        // Ellentmondásos megfogalmazás, ahol nem világos a szándék.
        if (isContradictory(normalized)) return CLARIFICATION

        // Betűhalmaz / billentyűzet-verés felismerése.
        if (looksLikeGibberish(trimmed, normalized, rawTokens)) return CLARIFICATION

        // Egyetlen rövid, ismeretlen szó: túl kevés információ.
        if (rawTokens.size == 1 && rawTokens[0].length <= 3 &&
            rawTokens[0] !in commonWords && !rawTokens[0].any { it.isDigit() }
        ) return CLARIFICATION

        // Minden más érthetőnek számít: a modell válaszol, ékezetkérés nélkül.
        return null
    }

    private fun withOptions(options: List<String>): String {
        if (options.isEmpty()) return CLARIFICATION
        return CLARIFICATION +
            " Esetleg ezek valamelyikére gondoltál: " +
            options.joinToString(", ") + "?"
    }

    private fun isContradictory(normalized: String): Boolean {
        val pairs = listOf(
            "ingyen" to "fizetos",
            "offline" to "interneten keresztul",
            "nem akarok rendelni" to "rendelest adok le",
            "torolni akarom a fiokom" to "uj fiokot akarok"
        )
        return pairs.any { (a, b) -> normalized.contains(a) && normalized.contains(b) }
    }

    private fun looksLikeGibberish(
        original: String,
        normalized: String,
        rawTokens: List<String>
    ): Boolean {
        val lettersOnly = normalized.replace(" ", "").filter { it.isLetter() }
        if (lettersOnly.isEmpty()) {
            // Csak szám/írásjel: számolás lehet, azt a modellre bízzuk.
            return !original.any { it.isDigit() }
        }
        val compact = normalized.replace(" ", "")
        if (keyboardSequences.any { compact.contains(it) }) return true

        // Ismert szó szerepel benne: nyelvszerű, nem betűhalmaz.
        val knownCount = rawTokens.count { token ->
            token in commonWords ||
                KnowledgeRetriever.tokens(token).any { it in commonWords }
        }
        if (knownCount > 0) return false

        // Magánhangzó-arány: magyar/európai nyelven jellemzően 30-45%.
        val vowels = lettersOnly.count { it in "aeiou" }
        val vowelRatio = vowels.toDouble() / lettersOnly.length
        if (lettersOnly.length >= 6 && vowelRatio < 0.18) return true

        // Hosszú mássalhangzó-torlódás minden tokenben.
        val maxCluster = rawTokens.maxOfOrNull { token ->
            var best = 0
            var current = 0
            for (ch in token) {
                if (ch.isLetter() && ch !in "aeiou") {
                    current++
                    best = maxOf(best, current)
                } else current = 0
            }
            best
        } ?: 0
        if (maxCluster >= 6) return true

        // Egyetlen nagyon hosszú, szóköz nélküli betűsor ismert szó nélkül.
        if (rawTokens.size == 1 && rawTokens[0].length >= 18) return true

        // Ugyanaz a karakter ismétlődik végig.
        if (lettersOnly.length >= 6 && lettersOnly.toSet().size <= 2) return true

        return false
    }
}
