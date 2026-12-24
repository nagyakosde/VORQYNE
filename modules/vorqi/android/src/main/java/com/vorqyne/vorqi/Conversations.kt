package com.vorqyne.vorqi

/**
 * Csevegés mód és emlékezet: több külön beszélgetés helyi tárolása.
 *
 * - Új csevegés indítása, régi csevegések listája címmel/dátummal,
 *   megnyitás és folytatás, egyenkénti és összes törlés.
 * - A meglévő egyetlen előzmény frissítéskor az első tárolt
 *   csevegésbe migrálódik, nem vész el.
 * - VORQI az adott csevegés kontextusára emlékszik folytatáskor is:
 *   korlátozott kontextusablak (ContextPolicy) és hosszú csevegésnél
 *   helyi, kivonatos összefoglaló a korábbi témákról.
 * - A felhasználó által kifejezetten megadott tartós preferenciákat
 *   helyben megjegyezzük; ezek külön is és az összes csevegéssel
 *   együtt is törölhetők. Személyes adat Wikipédiára nem megy ki.
 *
 * A tárolás kulcs-érték alapon történik (SharedPreferences az appban),
 * így a logika egységtesztben is ellenőrizhető.
 */

data class Conversation(
    val id: String,
    val title: String,
    val createdAt: Long,
    val updatedAt: Long,
    val turns: List<ChatTurn>,
    /** Helyi összefoglaló a régebbi körökről, kontextus-emlékezethez. */
    val summary: String = ""
)

/** Egyszerű kulcs-érték tároló határa (appban SharedPreferences). */
interface KeyValueStore {
    fun get(key: String): String?
    fun put(key: String, value: String?)
}

class ConversationStore(private val store: KeyValueStore) {

    private var conversations: MutableList<Conversation> = mutableListOf()
    private var activeId: String? = null
    private var memories: MutableList<String> = mutableListOf()
    private var loaded = false

    fun load() {
        if (loaded) return
        loaded = true
        val raw = store.get(KEY_CONVERSATIONS)
        if (raw != null) {
            conversations = parseConversations(raw).toMutableList()
            activeId = store.get(KEY_ACTIVE)
            memories = parseStringList(store.get(KEY_MEMORIES)).toMutableList()
            return
        }
        // Migráció: a 0.2.3 egyetlen előzménye az első csevegésbe kerül.
        val legacy = parseTurns(store.get(KEY_LEGACY_HISTORY))
        if (legacy.isNotEmpty()) {
            val now = System.currentTimeMillis()
            val migrated = Conversation(
                id = newId(now),
                title = titleFor(legacy),
                createdAt = now,
                updatedAt = now,
                turns = legacy,
                summary = summarize(legacy)
            )
            conversations = mutableListOf(migrated)
            activeId = migrated.id
            persist()
        }
        memories = parseStringList(store.get(KEY_MEMORIES)).toMutableList()
    }

    fun all(): List<Conversation> {
        load()
        return conversations.sortedByDescending { it.updatedAt }
    }

    fun active(): Conversation? {
        load()
        return conversations.firstOrNull { it.id == activeId }
            ?: conversations.maxByOrNull { it.updatedAt }
    }

    /** Új, üres csevegés indítása; a régiek megmaradnak a listában. */
    fun startNew(now: Long = System.currentTimeMillis()): Conversation {
        load()
        // Üres aktív csevegés esetén nem halmozunk üres csevegéseket.
        active()?.takeIf { it.turns.isEmpty() }?.let { return it }
        val conversation = Conversation(
            id = newId(now),
            title = "",
            createdAt = now,
            updatedAt = now,
            turns = emptyList()
        )
        conversations.add(conversation)
        activeId = conversation.id
        persist()
        return conversation
    }

    /** Meglévő csevegés megnyitása folytatáshoz. */
    fun open(id: String): Conversation? {
        load()
        val conversation = conversations.firstOrNull { it.id == id } ?: return null
        activeId = id
        persist()
        return conversation
    }

    /** Aktív csevegés előzményének mentése (cím és összefoglaló frissül). */
    fun saveActive(turns: List<ChatTurn>, now: Long = System.currentTimeMillis()) {
        load()
        val current = active() ?: startNew(now)
        val updated = current.copy(
            title = titleFor(turns),
            updatedAt = now,
            turns = turns.takeLast(MAX_STORED_TURNS),
            summary = summarize(turns)
        )
        conversations = conversations
            .map { if (it.id == current.id) updated else it }
            .toMutableList()
        activeId = current.id
        persist()
    }

    /** Egy csevegés törlése. */
    fun delete(id: String) {
        load()
        conversations.removeAll { it.id == id }
        if (activeId == id) {
            activeId = conversations.maxByOrNull { it.updatedAt }?.id
        }
        persist()
    }

    /** Összes csevegés és a megjegyzett preferenciák törlése. */
    fun deleteAll() {
        load()
        conversations.clear()
        memories.clear()
        activeId = null
        persist()
    }

    fun memories(): List<String> {
        load()
        return memories.toList()
    }

    fun addMemory(memory: String) {
        load()
        val cleaned = memory.trim().take(200)
        if (cleaned.isEmpty()) return
        if (memories.none {
                KnowledgeRetriever.normalize(it) ==
                    KnowledgeRetriever.normalize(cleaned)
            }
        ) {
            memories.add(cleaned)
            if (memories.size > MAX_MEMORIES) {
                memories = memories.takeLast(MAX_MEMORIES).toMutableList()
            }
            persist()
        }
    }

    fun clearMemories() {
        load()
        memories.clear()
        persist()
    }

    private fun persist() {
        store.put(KEY_CONVERSATIONS, serializeConversations(conversations))
        store.put(KEY_ACTIVE, activeId)
        store.put(KEY_MEMORIES, serializeStringList(memories))
    }

    companion object {
        const val KEY_CONVERSATIONS = "conversations_v1"
        const val KEY_ACTIVE = "active_conversation"
        const val KEY_MEMORIES = "vorqi_memories"
        const val KEY_LEGACY_HISTORY = "history"
        const val MAX_STORED_TURNS = 200
        const val MAX_MEMORIES = 20

        private var counter = 0L
        fun newId(now: Long): String = "c${now}_${counter++}"

        /** Cím az első felhasználói üzenetből. */
        fun titleFor(turns: List<ChatTurn>): String {
            val first = turns.firstOrNull { it.fromUser }?.text?.trim().orEmpty()
            if (first.isEmpty()) return ""
            val oneLine = first.replace(Regex("\\s+"), " ")
            return if (oneLine.length <= 42) oneLine
            else oneLine.take(42).trimEnd() + "…"
        }

        /**
         * Helyi, kivonatos összefoglaló hosszú csevegéshez: a régebbi
         * felhasználói témák röviden, hogy folytatáskor VORQI emlékezzen
         * a kontextusra anélkül, hogy minden kör a modellhez menne.
         */
        fun summarize(turns: List<ChatTurn>): String {
            if (turns.size <= 12) return ""
            val olderTopics = turns.dropLast(8)
                .filter { it.fromUser }
                .map { it.text.trim().replace(Regex("\\s+"), " ").take(80) }
                .filter { it.isNotEmpty() }
                .distinct()
                .takeLast(6)
            if (olderTopics.isEmpty()) return ""
            return "Korábbi témák ebben a beszélgetésben: " +
                olderTopics.joinToString("; ")
        }

        /**
         * Kifejezetten megadott tartós preferencia felismerése:
         * „jegyezd meg, hogy …”, „emlékezz rá, hogy …” és német/angol
         * megfelelői. Csak kifejezett kérésre jegyzünk meg bármit.
         */
        fun extractMemory(text: String): String? {
            val patterns = listOf(
                Regex("(?i)jegyezd meg[,:]?\\s*(hogy\\s*)?(.+)"),
                Regex("(?i)eml[ée]kezz r[áa][,:]?\\s*(hogy\\s*)?(.+)"),
                Regex("(?i)merk dir[,:]?\\s*(dass\\s*)?(.+)"),
                Regex("(?i)remember[,:]?\\s*(that\\s*)?(.+)")
            )
            for (pattern in patterns) {
                val match = pattern.find(text.trim()) ?: continue
                val memory = match.groupValues.last().trim().trim('.', '!')
                if (memory.length >= 3) return memory
            }
            return null
        }

        /** Megjegyzett preferenciák kontextusblokkja a modellnek. */
        fun memoryContext(memories: List<String>): String? {
            if (memories.isEmpty()) return null
            return "A felhasználó által kifejezetten megjegyzett " +
                "preferenciák (vedd figyelembe, de ne sorold fel " +
                "kérés nélkül): " + memories.joinToString("; ")
        }

        // -------------------------------------------------- Szerializálás

        private fun escape(text: String): String = buildString {
            for (char in text) {
                when (char) {
                    '"' -> append("\\\"")
                    '\\' -> append("\\\\")
                    '\n' -> append("\\n")
                    '\r' -> append("\\r")
                    '\t' -> append("\\t")
                    else -> if (char.code < 0x20) {
                        append("\\u%04x".format(char.code))
                    } else append(char)
                }
            }
        }

        fun serializeTurns(turns: List<ChatTurn>): String =
            turns.joinToString(",", "[", "]") { turn ->
                "{\"user\":${turn.fromUser},\"text\":\"${escape(turn.text)}\"}"
            }

        fun serializeStringList(values: List<String>): String =
            values.joinToString(",", "[", "]") { "\"${escape(it)}\"" }

        fun serializeConversations(conversations: List<Conversation>): String =
            conversations.joinToString(",", "[", "]") { conversation ->
                "{\"id\":\"${escape(conversation.id)}\"," +
                    "\"title\":\"${escape(conversation.title)}\"," +
                    "\"createdAt\":${conversation.createdAt}," +
                    "\"updatedAt\":${conversation.updatedAt}," +
                    "\"summary\":\"${escape(conversation.summary)}\"," +
                    "\"turns\":${serializeTurns(conversation.turns)}}"
            }

        fun parseTurns(raw: String?): List<ChatTurn> {
            if (raw.isNullOrBlank()) return emptyList()
            val parsed = MiniJson.parseAny(raw) as? List<*> ?: return emptyList()
            return parsed.mapNotNull { item ->
                val map = item as? Map<*, *> ?: return@mapNotNull null
                val text = map["text"] as? String ?: return@mapNotNull null
                ChatTurn(fromUser = map["user"] as? Boolean ?: false, text = text)
            }
        }

        fun parseStringList(raw: String?): List<String> {
            if (raw.isNullOrBlank()) return emptyList()
            val parsed = MiniJson.parseAny(raw) as? List<*> ?: return emptyList()
            return parsed.mapNotNull { it as? String }
        }

        fun parseConversations(raw: String?): List<Conversation> {
            if (raw.isNullOrBlank()) return emptyList()
            val parsed = MiniJson.parseAny(raw) as? List<*> ?: return emptyList()
            return parsed.mapNotNull { item ->
                val map = item as? Map<*, *> ?: return@mapNotNull null
                val id = map["id"] as? String ?: return@mapNotNull null
                val turnsRaw = map["turns"] as? List<*> ?: emptyList<Any>()
                Conversation(
                    id = id,
                    title = map["title"] as? String ?: "",
                    createdAt = (map["createdAt"] as? Number)?.toLong() ?: 0L,
                    updatedAt = (map["updatedAt"] as? Number)?.toLong() ?: 0L,
                    turns = turnsRaw.mapNotNull { turnItem ->
                        val turnMap = turnItem as? Map<*, *>
                            ?: return@mapNotNull null
                        val text = turnMap["text"] as? String
                            ?: return@mapNotNull null
                        ChatTurn(
                            fromUser = turnMap["user"] as? Boolean ?: false,
                            text = text
                        )
                    },
                    summary = map["summary"] as? String ?: ""
                )
            }
        }
    }
}
