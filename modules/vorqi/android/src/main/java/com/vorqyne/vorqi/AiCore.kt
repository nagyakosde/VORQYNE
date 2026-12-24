package com.vorqyne.vorqi

import java.io.File
import java.time.LocalDateTime
import kotlinx.coroutines.flow.Flow

/**
 * Hordozható AI-mag határai a későbbi VORQYNE (React Native/Expo)
 * beépítéshez. A maglogika (tudásbázis, visszakereső, pontosítás- és
 * opcióvezetés, beszélgetésvezérlés) nem függ a tesztapp Activityjétől,
 * csomagnevétől vagy navigációjától; a felület csak ezeket az
 * interfészeket használja. Részletek: INTEGRATION.md.
 */

/** Verziózott, modell-újratanítás nélkül frissíthető tudásbázis. */
data class KnowledgeBase(
    val version: Int,
    val updatedAt: String,
    val entries: List<KnowledgeEntry>
)

/** Modellfájl állapota és letöltése (Wi-Fi figyelmeztetés a felület dolga). */
interface ModelStore {
    val modelFile: File
    fun isModelReady(): Boolean
    fun downloadedBytes(): Long
    /** Blokkoló letöltés folytatással és SHA-256 ellenőrzéssel. */
    fun download(onProgress: (Long) -> Unit)
}

/**
 * Helyi AI-motor adapter (jelenleg LiteRT-LM). Expo Modules API natív
 * modulban ugyanezek a műveletek lesznek: állapot, inicializálás,
 * streamelt válasz, megszakítás, hibaállapotok eseményként.
 */
interface AiEngine {
    val isReady: Boolean
    val backendName: String
    fun initialize(history: List<ChatTurn>)
    /**
     * Modellkontextus újraépítése a megadott (korlátozott) előzménnyel
     * és válasznyelvvel. Kifejezett fordításkérésnél a célnyelv érvényes.
     */
    fun resetContext(history: List<ChatTurn>, language: AppLanguage = Languages.default) {}
    /**
     * Streamelt válasz. [externalContext] esetén (pl. Wikipédia-kivonat)
     * a modell abból válaszol; null esetén a VORQYNE-tudásbázis vagy
     * az általános offline tudás érvényes, ahogy eddig.
     */
    fun send(message: String, externalContext: String? = null): Flow<String>
    fun cancel()
    fun close()
}

/**
 * Beszélgetési logika felületfüggetlenül: érthetőség-előszűrő,
 * pontosításkérés és egymásra épülő opcióvezetés állapotgépe.
 * A felület (tesztapp vagy később React Native) csak megjeleníti a
 * döntéseket és az opcióchipeket.
 */
class ChatController(
    private val clock: () -> LocalDateTime = { LocalDateTime.now() }
) {

    val session = ClarificationSession()

    /** Választott válasznyelv; köszönés/pontosítás ezen a nyelven megy. */
    var language: AppLanguage = Languages.default

    sealed class InputDecision {
        /** Beszélgetéstörlési parancs: megerősítés után törlendő. */
        object DeleteConversation : InputDecision()
        /** Köszönés/identitás: rövid közvetlen válasz, modell és tudásbázis nélkül. */
        data class DirectReply(val text: String) : InputDecision()
        /** Első érthetetlen üzenet: udvarias pontosításkérés. */
        data class AskClarification(val text: String) : InputDecision()
        /**
         * Opciós vezetés indítása: második érthetetlen üzenetnél, vagy
         * azonnal rövid, felismerhető szándéknál (pl. „Rendelésem”).
         * [localized] esetén a csomópont a választott nyelven van,
         * ezért nem magyar felületen is megjeleníthető.
         */
        data class ShowOptions(
            val node: GuidedQuestionFlow.Node,
            val localized: Boolean = false
        ) : InputDecision()
        /** Érthető kérdés: mehet a visszakeresőhöz és a modellhez. */
        object Proceed : InputDecision()
    }

    fun onFreeText(text: String): InputDecision {
        if (ResponsePolicy.isDeleteCommand(text)) {
            session.registerUnderstood()
            return InputDecision.DeleteConversation
        }
        // Aktuális idő/dátum/nap: telefon rendszerideje, modell és
        // Wikipédia nélkül, a választott nyelven.
        DateTimePolicy.reply(text, language, clock())?.let { reply ->
            session.registerUnderstood()
            return InputDecision.DirectReply(reply)
        }
        // Rövid, felismerhető rendelési szándék: azonnali rövid
        // opcióvezetés, ékezetkérés és hosszú magyarázat nélkül.
        if (GuidedQuestionFlow.isShortOrderIntent(text)) {
            val node = session.startWith(GuidedQuestionFlow.orderNode(language))
            return InputDecision.ShowOptions(node, localized = true)
        }
        ResponsePolicy.directReply(text, language)?.let { reply ->
            session.registerUnderstood()
            return InputDecision.DirectReply(reply)
        }
        val clarification = QuestionClarity.clarificationFor(text)
            ?.let { UiText.forLanguage(language).clarification }
            ?: run {
                session.registerUnderstood()
                return InputDecision.Proceed
            }
        return when (session.registerUnclear()) {
            ClarificationSession.UnclearOutcome.ASK_CLARIFICATION ->
                InputDecision.AskClarification(clarification)
            ClarificationSession.UnclearOutcome.SHOW_OPTIONS ->
                InputDecision.ShowOptions(
                    session.currentNode
                        ?: GuidedQuestionFlow.node(GuidedQuestionFlow.ROOT_ID)
                )
        }
    }

    fun onOptionSelected(
        option: GuidedQuestionFlow.Option
    ): ClarificationSession.Selection = session.select(option)
}

/** Modell életciklus-állapotai: a felület és a küldés ugyanazt használja. */
enum class ModelState { NO_MODEL, DOWNLOADING, LOADING, READY, ERROR }

/**
 * Betöltés közben küldött kérdések sora. Kész állapotban a felület
 * automatikusan lefuttatja őket, így kész modellnél soha nem jelenik
 * meg téves „töltsd le” üzenet.
 */
class PendingQuestionQueue {
    private val queue = ArrayDeque<String>()
    val size: Int get() = queue.size
    fun enqueue(question: String) { queue.addLast(question) }
    fun poll(): String? = if (queue.isEmpty()) null else queue.removeFirst()
    fun clear() = queue.clear()
}

/** Gyorsindító chipek: azonnali prompt vagy folytatható előtöltés. */
data class StarterChip(
    val label: String,
    val prompt: String? = null,
    val prefill: String? = null
)

object StarterChips {
    val all = listOf(
        StarterChip(
            label = "Írj egy verset",
            prompt = "Írj egy rövid, 4 soros, rímelő, vicces verset egy " +
                "macskáról, aki fél az uborkától! Minden sor legyen különböző."
        ),
        StarterChip(
            label = "Fordíts le valamit",
            prefill = "Fordítsd németre: "
        ),
        StarterChip(
            label = "Adj ötletet",
            prompt = "Adj 5 ötletet, mit főzzek csirkéből és krumpliból!"
        )
    )
}

/**
 * Billentyűzet-feletti beviteli mező elrendezési logikája.
 * Csak amíg a billentyűzet nyitva van, a tartalom alja a billentyűzet
 * fölé emelkedik; bezáráskor az eredeti helyére tér vissza.
 */
object KeyboardLayout {
    /** Alsó padding: a nagyobbik a navigációs sáv és a billentyűzet közül. */
    fun bottomPadding(basePx: Int, systemBarsBottomPx: Int, imeBottomPx: Int): Int =
        basePx + maxOf(systemBarsBottomPx, imeBottomPx)

    fun isKeyboardOpen(imeBottomPx: Int, thresholdPx: Int): Boolean =
        imeBottomPx > thresholdPx

    /** Nyitott billentyűzetnél a chipek és a tájékoztató elrejtendők. */
    fun hideSecondaryUi(imeBottomPx: Int, thresholdPx: Int): Boolean =
        isKeyboardOpen(imeBottomPx, thresholdPx)
}

/**
 * Felugró panelek görgethető listájának magassága.
 *
 * A rögzített listamagasság alacsony képernyőn, nagy betűméretnél vagy
 * nyitott billentyűzetnél a panel alsó részét levághatná. Ezért a lista
 * legfeljebb a kívánt magasságot kapja, de a címnek, keresőnek, panel-
 * paddingnak és margóknak fenntartott helyet mindig szabadon hagyja.
 */
object PanelLayout {
    fun listHeightPx(
        screenHeightPx: Int,
        desiredPx: Int,
        reservedPx: Int,
        minPx: Int
    ): Int = minOf(desiredPx, maxOf(minPx, screenHeightPx - reservedPx))
}

/**
 * Modellnek adott előzmény korlátozása témaváltáskor.
 *
 * A kis modell a korábbi témát (pl. rendelés) hajlamos továbbvinni
 * az új kérdésre (pl. LIVE). Ezért minden küldés előtt újraépítjük
 * a kontextust: legfeljebb az utolsó 2 kör megy át, és ha az aktuális
 * kérdés biztos témaköre eltér az előző felhasználói kérdés
 * témakörétől, az előzmény üres. Sorbaállítási és belső részleteket
 * tartalmazó korábbi válaszok soha nem kerülnek vissza kontextusként.
 */
object ContextPolicy {

    const val MAX_TURNS = 4

    fun historyFor(currentQuestion: String, history: List<ChatTurn>): List<ChatTurn> {
        val clean = history.filterNot { turn ->
            !turn.fromUser && (
                turn.text.contains("sorba tettem") ||
                    KnowledgeRetriever.normalize(turn.text).let {
                        it.contains("gewerbe") || it.contains("elster") ||
                            it.contains("adougyi") ||
                            it.contains("vallalkozoi regisztracio")
                    }
                )
        }
        val currentTopic = KnowledgeRetriever.retrieve(currentQuestion)
            .takeIf { it.confident }?.entries?.firstOrNull()?.id
        val previousUser = clean.lastOrNull { it.fromUser }
        val previousTopic = previousUser?.let {
            KnowledgeRetriever.retrieve(it.text)
                .takeIf { r -> r.confident }?.entries?.firstOrNull()?.id
        }
        if (currentTopic != null && previousTopic != null &&
            currentTopic != previousTopic
        ) {
            return emptyList()
        }
        return clean.takeLast(MAX_TURNS)
    }
}
