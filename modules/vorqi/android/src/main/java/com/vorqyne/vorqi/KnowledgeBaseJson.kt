package com.vorqyne.vorqi

/**
 * A verziózott JSON tudásbázis (assets/vorqyne-knowledge.json) betöltője.
 * Tiszta Kotlin, Android-függőség nélkül, hogy a maglogika tesztapp-UI
 * nélkül is futtatható és később Expo natív modulba csomagolható legyen.
 * A tudásbázis így a modell újratanítása nélkül frissíthető; a
 * kész/tesztelés alatt/tervezett állapotjelzések megmaradnak.
 */
object KnowledgeBaseJson {

    fun parse(json: String): KnowledgeBase {
        val root = JsonParser(json).parseValue() as? Map<*, *>
            ?: throw IllegalArgumentException("A tudásbázis gyökere nem objektum.")
        val version = (root["version"] as? Number)?.toInt() ?: 0
        val updatedAt = root["updatedAt"] as? String ?: ""
        val rawEntries = root["entries"] as? List<*>
            ?: throw IllegalArgumentException("Hiányzik az entries lista.")
        val entries = rawEntries.map { raw ->
            val obj = raw as? Map<*, *>
                ?: throw IllegalArgumentException("Hibás tudásbejegyzés.")
            KnowledgeEntry(
                id = obj["id"] as? String
                    ?: throw IllegalArgumentException("Bejegyzés id nélkül."),
                title = obj["title"] as? String ?: "",
                keywords = (obj["keywords"] as? List<*>)
                    ?.filterIsInstance<String>() ?: emptyList(),
                status = obj["status"] as? String ?: "tesztelés alatt",
                content = obj["content"] as? String ?: ""
            )
        }
        require(entries.isNotEmpty()) { "Üres tudásbázis." }
        require(entries.all { it.status in setOf("kész", "tesztelés alatt", "tervezett") }) {
            "Ismeretlen állapotjelzés a tudásbázisban."
        }
        return KnowledgeBase(version, updatedAt, entries)
    }

    /** Minimális JSON-olvasó: objektum, lista, szöveg, szám, bool, null. */
    private class JsonParser(private val text: String) {
        private var pos = 0

        fun parseValue(): Any? {
            skipWhitespace()
            val value = readValue()
            skipWhitespace()
            return value
        }

        private fun skipWhitespace() {
            while (pos < text.length && text[pos].isWhitespace()) pos++
        }

        private fun readValue(): Any? {
            skipWhitespace()
            if (pos >= text.length) throw IllegalArgumentException("Váratlan JSON-vég.")
            return when (text[pos]) {
                '{' -> readObject()
                '[' -> readArray()
                '"' -> readString()
                't' -> { expect("true"); true }
                'f' -> { expect("false"); false }
                'n' -> { expect("null"); null }
                else -> readNumber()
            }
        }

        private fun expect(literal: String) {
            require(text.startsWith(literal, pos)) { "Hibás JSON $pos pozíciónál." }
            pos += literal.length
        }

        private fun readObject(): Map<String, Any?> {
            val map = linkedMapOf<String, Any?>()
            pos++ // {
            skipWhitespace()
            if (pos < text.length && text[pos] == '}') { pos++; return map }
            while (true) {
                skipWhitespace()
                val key = readString()
                skipWhitespace()
                require(pos < text.length && text[pos] == ':') { "Hiányzó ':' JSON-ban." }
                pos++
                map[key] = readValue()
                skipWhitespace()
                if (pos < text.length && text[pos] == ',') { pos++; continue }
                if (pos < text.length && text[pos] == '}') { pos++; break }
                throw IllegalArgumentException("Hibás JSON objektum $pos pozíciónál.")
            }
            return map
        }

        private fun readArray(): List<Any?> {
            val list = mutableListOf<Any?>()
            pos++ // [
            skipWhitespace()
            if (pos < text.length && text[pos] == ']') { pos++; return list }
            while (true) {
                list.add(readValue())
                skipWhitespace()
                if (pos < text.length && text[pos] == ',') { pos++; continue }
                if (pos < text.length && text[pos] == ']') { pos++; break }
                throw IllegalArgumentException("Hibás JSON lista $pos pozíciónál.")
            }
            return list
        }

        private fun readString(): String {
            require(pos < text.length && text[pos] == '"') { "Szöveg várt $pos pozíciónál." }
            pos++
            val sb = StringBuilder()
            while (pos < text.length) {
                val c = text[pos++]
                when (c) {
                    '"' -> return sb.toString()
                    '\\' -> {
                        if (pos >= text.length) break
                        when (val e = text[pos++]) {
                            '"' -> sb.append('"')
                            '\\' -> sb.append('\\')
                            '/' -> sb.append('/')
                            'b' -> sb.append('\b')
                            'f' -> sb.append('\u000C')
                            'n' -> sb.append('\n')
                            'r' -> sb.append('\r')
                            't' -> sb.append('\t')
                            'u' -> {
                                val hex = text.substring(pos, pos + 4)
                                sb.append(hex.toInt(16).toChar())
                                pos += 4
                            }
                            else -> throw IllegalArgumentException("Hibás JSON escape: \\$e")
                        }
                    }
                    else -> sb.append(c)
                }
            }
            throw IllegalArgumentException("Lezáratlan JSON szöveg.")
        }

        private fun readNumber(): Double {
            val start = pos
            while (pos < text.length && text[pos] in "-+0123456789.eE") pos++
            return text.substring(start, pos).toDouble()
        }
    }
}
