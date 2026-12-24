package com.vorqyne.vorqi

/**
 * Egymásra épülő, előre megírt opciós kérdésvezetés.
 *
 * Ha a felhasználó üzenete másodszor sem érthető, nem kérjük harmadszor
 * ugyanazt: koppintható opciók vezetik rá lépésről lépésre egy érthető
 * kérdésre. A végső, érthető magyar kérdés a tudásbázis-visszakeresőhöz
 * és a helyi AI-modellhez kerül, a válasz szabad AI-fogalmazás marad,
 * nem sablonválasz.
 */
object GuidedQuestionFlow {

    enum class Action { NONE, BACK, RESTART, WRITE_OWN_WORDS }

    data class Option(
        val label: String,
        val nextNodeId: String? = null,
        val finalQuestion: String? = null,
        val action: Action = Action.NONE
    )

    data class Node(
        val id: String,
        val prompt: String,
        val options: List<Option>
    )

    private fun branch(label: String, nodeId: String) = Option(label, nextNodeId = nodeId)
    private fun question(label: String, question: String = label) =
        Option(label, finalQuestion = question)

    private fun withNavigation(options: List<Option>): List<Option> = options + listOf(
        Option("Vissza", action = Action.BACK),
        Option("Újrakezdés", action = Action.RESTART),
        Option("Inkább leírom saját szavakkal", action = Action.WRITE_OWN_WORDS)
    )

    val ROOT_ID = "root"

    val nodes: Map<String, Node> = listOf(
        Node(
            ROOT_ID,
            "Miről szeretnél kérdezni?",
            listOf(
                branch("VORQYNE app", "vorqyne"),
                branch("Bolt és rendelés", "bolt"),
                branch("Random kérdés", "random"),
                Option("Egyéb, saját szavakkal", action = Action.WRITE_OWN_WORDS)
            )
        ),
        // ---- VORQYNE ág ----
        Node(
            "vorqyne",
            "A VORQYNE melyik részéről kérdezel?",
            withNavigation(
                listOf(
                    branch("LIVE", "vorqyne-live"),
                    branch("COIN és ajándék", "vorqyne-coin"),
                    branch("Profil és keret", "vorqyne-profil"),
                    branch("Videó és feed", "vorqyne-video"),
                    branch("Játék és szerencsekerék", "vorqyne-jatek"),
                    branch("Fiók és biztonság", "vorqyne-fiok"),
                    branch("Hiba az appban", "vorqyne-hiba")
                )
            )
        ),
        Node(
            "vorqyne-live",
            "LIVE-val kapcsolatban mi érdekel?",
            withNavigation(
                listOf(
                    question("Hogyan indítok LIVE-ot?"),
                    question("Hány vendég lehet a LIVE-ban?"),
                    question("Hogyan küldök ajándékot LIVE-ban?"),
                    question("Hogyan némíthatok vagy tilthatok ki egy zavaró nézőt?")
                )
            )
        ),
        Node(
            "vorqyne-coin",
            "COIN-nal és ajándékkal kapcsolatban mi érdekel?",
            withNavigation(
                listOf(
                    question("Mi a különbség a két COIN-rendszer között?"),
                    question("Mennyi COIN-ba kerül a NEXUS ajándék?"),
                    question("Hogyan szerezhetek VORQYNE COIN-t?"),
                    question("Milyen LIVE ajándékok vannak?")
                )
            )
        ),
        Node(
            "vorqyne-profil",
            "Profiddal és kerettel kapcsolatban mi érdekel?",
            withNavigation(
                listOf(
                    question("Hogyan cserélhetem le a profilképemet?"),
                    question("Hogyan válthatok profilkép-keretet?"),
                    question("Hogyan vásárolhatok keretet?"),
                    question("Mi az a Lángörvény keret?")
                )
            )
        ),
        Node(
            "vorqyne-video",
            "Videóval és feeddel kapcsolatban mi érdekel?",
            withNavigation(
                listOf(
                    question("Hogyan tölthetek fel videót?"),
                    question("Mi az a Neked feed és a Trending?"),
                    question("Hol találom az élő adásokat?"),
                    question("Hogyan kommentelhetek vagy küldhetek privát üzenetet?")
                )
            )
        ),
        Node(
            "vorqyne-jatek",
            "Játékkal és szerencsekerékkel kapcsolatban mi érdekel?",
            withNavigation(
                listOf(
                    question("Mikor pörgethetem újra a szerencsekereket?"),
                    question("Mik a GEMSTORM szabályai?"),
                    question("Mennyi VORQYNE COIN-t kap a GEMSTORM győztese?"),
                    question("Mit lehet nyerni a szerencsekerékkel?")
                )
            )
        ),
        Node(
            "vorqyne-fiok",
            "Fiókkal és biztonsággal kapcsolatban mi érdekel?",
            withNavigation(
                listOf(
                    question("Hogyan tudok regisztrálni vagy bejelentkezni?"),
                    question("Elfelejtettem a jelszavamat, mit tegyek?"),
                    question("Hány éves kortól lehet LIVE-ozni?"),
                    question("Hogyan jelenthetek sértő tartalmat?")
                )
            )
        ),
        Node(
            "vorqyne-hiba",
            "Milyen hibát tapasztalsz az appban?",
            withNavigation(
                listOf(
                    question("Miért nem tudok feltölteni videót?"),
                    question("Szürke képernyőt kapok LIVE után, mit tegyek?"),
                    question("Nem frissül az app, mit tegyek?"),
                    question("Lefagy az alkalmazás, mit tegyek?")
                )
            )
        ),
        // ---- Bolt ág ----
        Node(
            "bolt",
            "A bolttal és rendeléssel kapcsolatban mi érdekel?",
            withNavigation(
                listOf(
                    branch("Termék és méret", "bolt-termek"),
                    branch("Kosár", "bolt-kosar"),
                    branch("Fizetés", "bolt-fizetes"),
                    branch("Szállítás", "bolt-szallitas"),
                    branch("Csere és visszaküldés", "bolt-csere"),
                    branch("Hibás termék", "bolt-hibas")
                )
            )
        ),
        Node(
            "bolt-termek",
            "Termékkel és mérettel kapcsolatban mi érdekel?",
            withNavigation(
                listOf(
                    question("Milyen kategóriák vannak a webshopban?"),
                    question("Mekkora a bögre milliliterben?"),
                    question("Milyen EU méretek vannak ruhából és cipőből?"),
                    question("A matrica bírja az autómosást?")
                )
            )
        ),
        Node(
            "bolt-kosar",
            "Kosárral kapcsolatban mi érdekel?",
            withNavigation(
                listOf(
                    question("Hogyan tehetek terméket a kosárba?"),
                    question("Hogyan szerkeszthetem vagy törölhetem a kosaramat?"),
                    question("Hol látom a kosaram végösszegét?")
                )
            )
        ),
        Node(
            "bolt-fizetes",
            "Fizetéssel kapcsolatban mi érdekel?",
            withNavigation(
                listOf(
                    question("Hogyan tudok rendelni a boltból?"),
                    question("Kártyával lehet fizetni?"),
                    question("Kapok számlát a rendelésről?"),
                    question("Fiók nélkül is vásárolhatok?")
                )
            )
        ),
        Node(
            "bolt-szallitas",
            "Szállítással kapcsolatban mi érdekel?",
            withNavigation(
                listOf(
                    question("Mennyibe kerül a szállítás?"),
                    question("Hány nap alatt érkezik meg a rendelésem?"),
                    question("Hol látom a rendelésem állapotát?"),
                    question("Melyik országokba szállítotok?")
                )
            )
        ),
        Node(
            "bolt-csere",
            "Cserével és visszaküldéssel kapcsolatban mi érdekel?",
            withNavigation(
                listOf(
                    question("Rossz méretet rendeltem, mit tegyek?"),
                    question("Vissza tudom küldeni, ha nem jó a méret?"),
                    question("Hogyan működik a méretcsere?"),
                    question("Hogyan mondhatom le vagy módosíthatom a rendelésemet?")
                )
            )
        ),
        Node(
            "bolt-hibas",
            "Hibás termékkel kapcsolatban mi érdekel?",
            withNavigation(
                listOf(
                    question("Lyukas termék érkezett, mit tegyek?"),
                    question("Rossz színt vagy méretet kaptam, mit tegyek?"),
                    question("A matrica lekopik, mit tegyek?"),
                    question("Hogyan tehetek panaszt a rendelésem miatt?")
                )
            )
        ),
        // ---- Random ág ----
        Node(
            "random",
            "Miben segítsek?",
            withNavigation(
                listOf(
                    branch("Ötletadás", "random-otlet"),
                    branch("Magyarázat", "random-magyarazat"),
                    branch("Fordítás", "random-forditas"),
                    branch("Szövegírás", "random-szoveg"),
                    Option("Egyéb, saját szavakkal", action = Action.WRITE_OWN_WORDS)
                )
            )
        ),
        Node(
            "random-otlet",
            "Milyen ötletre van szükséged?",
            withNavigation(
                listOf(
                    question("Adj 5 ötletet, mit főzzek csirkéből és krumpliból!"),
                    question("Adj ötletet egy egynapos kiránduláshoz gyerekkel!"),
                    question("Adj 3 címet egy esti LIVE közvetítéshez!")
                )
            )
        ),
        Node(
            "random-magyarazat",
            "Mit magyarázzak el?",
            withNavigation(
                listOf(
                    question("Miért kék az ég? Magyarázd el egyszerűen!"),
                    question("Mi lehet az oka, ha egy dízel autó nehezen indul hidegen?"),
                    question("Ki volt Petőfi Sándor, és miért fontos?")
                )
            )
        ),
        Node(
            "random-forditas",
            "Mit fordítsak le?",
            withNavigation(
                listOf(
                    question("Fordítsd németre: „Holnap reggel hatkor indulok dolgozni.”"),
                    question("Fordítsd angolra: „Köszönöm szépen a segítséget!”")
                )
            )
        ),
        Node(
            "random-szoveg",
            "Milyen szöveget írjak?",
            withNavigation(
                listOf(
                    question("Írj egy rövid, vicces verset egy macskáról!"),
                    question("Írj egy rövid születésnapi köszöntőt!"),
                    question("Írj egy rövid bemutatkozást egy LIVE közvetítéshez!")
                )
            )
        )
    ).associateBy { it.id }

    fun node(id: String): Node = nodes.getValue(id)

    const val ORDER_ID = "rendelesem"

    /**
     * Rövid, de felismerhető rendelési szándék („Rendelésem”) azonnali,
     * rövid opcióvezetése. Nem kérünk ékezetet és nem magyarázunk
     * hosszan: a felhasználó koppintással pontosít. A végső kérdés
     * magyarul megy a tudásbázishoz akkor is, ha a felirat német/angol.
     */
    fun orderNode(language: AppLanguage): Node {
        val labels = when (language.code) {
            "de" -> listOf(
                "Bestellstatus", "Versand", "Rücksendung", "Größentausch"
            )
            "en" -> listOf(
                "Order status", "Shipping", "Returns", "Size exchange"
            )
            else -> listOf(
                "Rendelés állapota", "Szállítás", "Visszaküldés",
                "Méretcsere"
            )
        }
        val prompt = when (language.code) {
            "de" -> "Gern! 😊 Worum geht es bei deiner Bestellung?"
            "en" -> "Of course! 😊 What is your order question about?"
            else -> "Rendben! 😊 A rendeléseddel kapcsolatban mi érdekel?"
        }
        val questions = listOf(
            "Hol látom a rendelésem állapotát?",
            "Mennyibe kerül a szállítás és hány nap alatt érkezik meg a rendelésem?",
            "Vissza tudom küldeni a rendelésemet, ha nem jó?",
            "Hogyan működik a méretcsere a rendelésemnél?"
        )
        return Node(
            ORDER_ID,
            prompt,
            labels.zip(questions).map { (label, question) ->
                Option(label, finalQuestion = question)
            } + Option(
                when (language.code) {
                    "de" -> "Lieber selbst beschreiben"
                    "en" -> "I'll describe it myself"
                    else -> "Inkább leírom saját szavakkal"
                },
                action = Action.WRITE_OWN_WORDS
            )
        )
    }

    /** Rövid rendelési szándék felismerése ékezet nélkül is. */
    fun isShortOrderIntent(question: String): Boolean {
        val normalized = KnowledgeRetriever.normalize(question)
        return normalized in setOf(
            "rendelesem", "a rendelesem", "rendeles", "a rendeles",
            "rendelesemmel kapcsolatban", "rendelesemrol",
            "meine bestellung", "bestellung",
            "my order", "order"
        )
    }
}

/**
 * Az egymást követő érthetetlen próbálkozások és az opciós vezetés állapota.
 * Első érthetetlen üzenet: udvarias pontosításkérés. Második: opciók.
 * Megértés után a számláló nullázódik.
 */
class ClarificationSession {

    enum class UnclearOutcome { ASK_CLARIFICATION, SHOW_OPTIONS }

    var unclearAttempts: Int = 0
        private set

    private val stack = mutableListOf<String>()
    private val customNodes = mutableMapOf<String, GuidedQuestionFlow.Node>()

    val isGuiding: Boolean get() = stack.isNotEmpty()
    val depth: Int get() = stack.size
    val currentNode: GuidedQuestionFlow.Node?
        get() = stack.lastOrNull()?.let { nodeById(it) }

    private fun nodeById(id: String): GuidedQuestionFlow.Node =
        customNodes[id] ?: GuidedQuestionFlow.node(id)

    /** Azonnali opcióvezetés indítása egy konkrét csomóponttal. */
    fun startWith(node: GuidedQuestionFlow.Node): GuidedQuestionFlow.Node {
        unclearAttempts = 0
        stack.clear()
        customNodes.clear()
        customNodes[node.id] = node
        stack.add(node.id)
        return node
    }

    fun registerUnclear(): UnclearOutcome {
        unclearAttempts++
        return if (unclearAttempts >= 2) {
            if (stack.isEmpty()) stack.add(GuidedQuestionFlow.ROOT_ID)
            UnclearOutcome.SHOW_OPTIONS
        } else {
            UnclearOutcome.ASK_CLARIFICATION
        }
    }

    /** Sikeres megértés: számláló nullázódik, vezetés lezárul. */
    fun registerUnderstood() {
        unclearAttempts = 0
        stack.clear()
        customNodes.clear()
    }

    sealed class Selection {
        data class NextNode(val node: GuidedQuestionFlow.Node) : Selection()
        data class FinalQuestion(val question: String) : Selection()
        object WriteOwnWords : Selection()
        object BackToRoot : Selection()
    }

    fun select(option: GuidedQuestionFlow.Option): Selection {
        return when (option.action) {
            GuidedQuestionFlow.Action.BACK -> {
                if (stack.size > 1) stack.removeAt(stack.lastIndex)
                Selection.NextNode(
                    nodeById(stack.lastOrNull() ?: GuidedQuestionFlow.ROOT_ID)
                )
            }
            GuidedQuestionFlow.Action.RESTART -> {
                stack.clear()
                stack.add(GuidedQuestionFlow.ROOT_ID)
                Selection.NextNode(GuidedQuestionFlow.node(GuidedQuestionFlow.ROOT_ID))
            }
            GuidedQuestionFlow.Action.WRITE_OWN_WORDS -> {
                // A számláló marad: ha újra érthetetlen, újra opciók jönnek.
                stack.clear()
                Selection.WriteOwnWords
            }
            GuidedQuestionFlow.Action.NONE -> when {
                option.finalQuestion != null -> {
                    registerUnderstood()
                    Selection.FinalQuestion(option.finalQuestion)
                }
                option.nextNodeId != null -> {
                    stack.add(option.nextNodeId)
                    Selection.NextNode(nodeById(option.nextNodeId))
                }
                else -> Selection.WriteOwnWords
            }
        }
    }

    /** Samsung vissza gomb az opciós vezetésben: egy szinttel vissza. */
    fun goBack(): GuidedQuestionFlow.Node? {
        if (stack.isEmpty()) return null
        if (stack.size > 1) stack.removeAt(stack.lastIndex)
        return nodeById(stack.last())
    }
}
