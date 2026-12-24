package com.vorqyne.vorqi

import java.time.LocalDateTime
import java.time.format.DateTimeFormatter
import java.util.Locale

/**
 * Aktuális idő, dátum és nap determinisztikus megválaszolása a telefon
 * rendszeridejéből. Ilyen kérdésre sem a kis modell, sem Wikipédia nem
 * válaszolhat, mert mindkettő kitalált vagy elavult időt adhatna.
 */
object DateTimePolicy {

    private val timePhrases = listOf(
        "hany ora van", "hany ora van most", "mennyi az ido",
        "mennyi az ido most", "pontos ido", "aktualis ido",
        "wie spat ist es", "wie viel uhr", "wieviel uhr",
        "aktuelle uhrzeit", "what time is it", "current time",
        "what is the time"
    )

    private val datePhrases = listOf(
        "hanyadika van", "hanyadika van ma", "mi a mai datum",
        "milyen datum van ma", "mai datum", "welches datum",
        "welches datum ist heute", "what date is it",
        "what is todays date", "today s date", "current date"
    )

    private val dayPhrases = listOf(
        "milyen nap van ma", "mi a mai nap", "milyen nap van",
        "welcher wochentag", "welcher tag ist heute",
        "what day is it", "what day is today"
    )

    fun reply(
        question: String,
        language: AppLanguage,
        now: LocalDateTime = LocalDateTime.now()
    ): String? {
        val normalized = KnowledgeRetriever.normalize(question)
        if (normalized.isEmpty()) return null
        val asksTime = timePhrases.any { normalized.contains(it) }
        val asksDate = datePhrases.any { normalized.contains(it) }
        val asksDay = dayPhrases.any { normalized.contains(it) }
        if (!asksTime && !asksDate && !asksDay) return null

        val locale = when (language.code) {
            "hu" -> Locale.forLanguageTag("hu-HU")
            "de" -> Locale.GERMANY
            else -> Locale.US
        }
        val time = now.format(
            DateTimeFormatter.ofPattern(
                if (language.code == "en") "h:mm a" else "HH:mm",
                locale
            )
        )
        val weekday = now.format(DateTimeFormatter.ofPattern("EEEE", locale))
        val date = when (language.code) {
            "hu" -> now.format(
                DateTimeFormatter.ofPattern("yyyy. MMMM d.", locale)
            )
            "de" -> now.format(
                DateTimeFormatter.ofPattern("d. MMMM yyyy", locale)
            )
            else -> now.format(
                DateTimeFormatter.ofPattern("MMMM d, yyyy", locale)
            )
        }

        return when (language.code) {
            "hu" -> when {
                asksTime && (asksDate || asksDay) ->
                    "Most $time van. Ma $date, $weekday van. 😊"
                asksTime -> "Most $time van. 😊"
                asksDate -> "Ma $date, $weekday van. 😊"
                else -> "Ma $weekday van. 😊"
            }
            "de" -> when {
                asksTime && (asksDate || asksDay) ->
                    "Es ist jetzt $time Uhr. Heute ist $weekday, der $date. 😊"
                asksTime -> "Es ist jetzt $time Uhr. 😊"
                asksDate -> "Heute ist $weekday, der $date. 😊"
                else -> "Heute ist $weekday. 😊"
            }
            else -> when {
                asksTime && (asksDate || asksDay) ->
                    "It's $time now. Today is $weekday, $date. 😊"
                asksTime -> "It's $time now. 😊"
                asksDate -> "Today is $weekday, $date. 😊"
                else -> "Today is $weekday. 😊"
            }
        }
    }
}
