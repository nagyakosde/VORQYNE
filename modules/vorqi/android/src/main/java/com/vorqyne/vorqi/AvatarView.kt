package com.vorqyne.vorqi

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.os.SystemClock
import android.view.View
import kotlin.math.PI
import kotlin.math.sin

/**
 * VORQYNE-stílusú kis VORQI avatár, natívan rétegelve rajzolva.
 *
 * Ákos végleges döntése: VORQI legyen az avatár, mert jobban
 * mozog, mint az emberi karakter. Neon rózsaszín–lila–kék, füles-
 * fejhallgatós kis karakter üveges arccal; nem Muse másolata, és a
 * szárnyas V logót nem módosítja és nem rajzolja újra.
 *
 * Állapotok (később VORQYNE React Native felületre is átvihetők):
 * - LISTENING: pislog, füle mozog, finoman lebeg („Figyelek rád…”).
 * - TYPING: kezei külön mozognak, három pötty látszik („Gépel…”),
 *   miközben a válasz streamelődik.
 * - IDLE/DONE: nyugodt arc, alkalmi pislogás.
 *
 * Az animáció finom, az olvasást nem zavarja: nincs folyamatos ugrálás.
 */
class AvatarView(context: Context) : View(context) {

    var state: AvatarState = AvatarState.IDLE
        set(value) {
            field = value
            invalidate()
        }

    private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
    private var running = false

    private val frameRunnable = object : Runnable {
        override fun run() {
            if (!running) return
            invalidate()
            postDelayed(this, FRAME_MS)
        }
    }

    override fun onAttachedToWindow() {
        super.onAttachedToWindow()
        running = true
        post(frameRunnable)
    }

    override fun onDetachedFromWindow() {
        running = false
        removeCallbacks(frameRunnable)
        super.onDetachedFromWindow()
    }

    override fun onDraw(canvas: Canvas) {
        super.onDraw(canvas)
        val t = SystemClock.uptimeMillis() / 1000.0
        val w = width.toFloat()
        val h = height.toFloat()
        val cx = w / 2f
        val unit = minOf(w, h) / 100f

        // Finom lebegés figyeléskor és nyugalomban; gépeléskor a test
        // mozdulatlan, csak a kezek mozognak.
        val floatY = when (state) {
            AvatarState.LISTENING -> (sin(t * 2.2) * 2.2 * unit).toFloat()
            AvatarState.SPEAKING -> (sin(t * 3.0) * 1.6 * unit).toFloat()
            AvatarState.IDLE -> (sin(t * 1.6) * 1.4 * unit).toFloat()
            else -> 0f
        }
        canvas.save()
        canvas.translate(0f, floatY)

        drawEars(canvas, cx, unit, t)
        drawHeadphones(canvas, cx, unit)
        drawFace(canvas, cx, unit, t)
        drawHands(canvas, cx, unit, t)
        if (state == AvatarState.TYPING) drawTypingDots(canvas, cx, unit, t)
        if (state == AvatarState.SPEAKING) drawSoundWaves(canvas, cx, unit, t)

        canvas.restore()
    }

    private fun drawEars(canvas: Canvas, cx: Float, unit: Float, t: Double) {
        // Fülek a fej tetején; figyeléskor finoman mozognak.
        val wiggle = if (state == AvatarState.LISTENING) {
            (sin(t * 6.0) * 4.0 * unit).toFloat()
        } else 0f
        paint.style = Paint.Style.FILL
        paint.color = Color.parseColor("#8B3DFF")
        for (side in listOf(-1f, 1f)) {
            val baseX = cx + side * 26f * unit
            val path = Path().apply {
                moveTo(baseX - 9f * unit, 30f * unit)
                lineTo(baseX + side * 4f * unit + wiggle * side, 6f * unit)
                lineTo(baseX + 11f * unit, 28f * unit)
                close()
            }
            canvas.drawPath(path, paint)
            paint.color = Color.parseColor("#FF2E9A")
            val inner = Path().apply {
                moveTo(baseX - 4f * unit, 27f * unit)
                lineTo(baseX + side * 3f * unit + wiggle * side, 13f * unit)
                lineTo(baseX + 6f * unit, 26f * unit)
                close()
            }
            canvas.drawPath(inner, paint)
            paint.color = Color.parseColor("#8B3DFF")
        }
    }

    private fun drawHeadphones(canvas: Canvas, cx: Float, unit: Float) {
        // Fejhallgató pántja és fülpárnái.
        paint.style = Paint.Style.STROKE
        paint.strokeWidth = 6f * unit
        paint.strokeCap = Paint.Cap.ROUND
        paint.color = Color.parseColor("#00C2FF")
        canvas.drawArc(
            RectF(cx - 38f * unit, 14f * unit, cx + 38f * unit, 78f * unit),
            180f, 180f, false, paint
        )
        paint.style = Paint.Style.FILL
        for (side in listOf(-1f, 1f)) {
            paint.color = if (side < 0) Color.parseColor("#FF2E9A")
            else Color.parseColor("#00C2FF")
            canvas.drawRoundRect(
                RectF(
                    cx + side * 38f * unit - 8f * unit, 42f * unit,
                    cx + side * 38f * unit + 8f * unit, 68f * unit
                ),
                7f * unit, 7f * unit, paint
            )
        }
    }

    private fun drawFace(canvas: Canvas, cx: Float, unit: Float, t: Double) {
        // Üveges arc.
        paint.style = Paint.Style.FILL
        paint.color = Color.argb(215, 43, 16, 84)
        canvas.drawRoundRect(
            RectF(cx - 34f * unit, 24f * unit, cx + 34f * unit, 84f * unit),
            26f * unit, 26f * unit, paint
        )
        paint.style = Paint.Style.STROKE
        paint.strokeWidth = 2f * unit
        paint.color = Color.argb(170, 255, 255, 255)
        canvas.drawRoundRect(
            RectF(cx - 34f * unit, 24f * unit, cx + 34f * unit, 84f * unit),
            26f * unit, 26f * unit, paint
        )
        // Üvegfény.
        paint.style = Paint.Style.FILL
        paint.color = Color.argb(70, 255, 255, 255)
        canvas.drawOval(
            RectF(cx - 26f * unit, 30f * unit, cx - 6f * unit, 46f * unit),
            paint
        )

        // Szemek pislogással (kb. 3,2 másodpercenként, rövid zárással).
        val blinkPhase = (t % 3.2)
        val eyeOpen = if (blinkPhase < 0.12) 0.12f else 1f
        paint.color = Color.WHITE
        for (side in listOf(-1f, 1f)) {
            val eyeCx = cx + side * 14f * unit
            val eyeH = 9f * unit * eyeOpen
            canvas.drawOval(
                RectF(eyeCx - 5.5f * unit, 52f * unit - eyeH / 2,
                    eyeCx + 5.5f * unit, 52f * unit + eyeH / 2),
                paint
            )
            if (eyeOpen > 0.5f) {
                paint.color = Color.parseColor("#1B0533")
                canvas.drawCircle(eyeCx, 52f * unit, 2.6f * unit, paint)
                paint.color = Color.WHITE
            }
        }
        // Arcpirosság.
        paint.color = Color.argb(150, 255, 46, 154)
        for (side in listOf(-1f, 1f)) {
            canvas.drawOval(
                RectF(cx + side * 22f * unit - 6f * unit, 62f * unit,
                    cx + side * 22f * unit + 6f * unit, 69f * unit),
                paint
            )
        }
        // Száj: gépeléskor kis „o”, beszédkor mozgó száj, egyébként mosoly.
        paint.style = Paint.Style.STROKE
        paint.strokeWidth = 3f * unit
        paint.strokeCap = Paint.Cap.ROUND
        paint.color = Color.WHITE
        if (state == AvatarState.TYPING) {
            canvas.drawCircle(cx, 68f * unit, 3.5f * unit, paint)
        } else if (state == AvatarState.SPEAKING) {
            val mouthOpen = (2.5 + maxOf(0.0, sin(t * 10.0)) * 3.5).toFloat()
            paint.style = Paint.Style.FILL
            canvas.drawOval(
                RectF(
                    cx - 5f * unit, 68f * unit - mouthOpen * unit,
                    cx + 5f * unit, 68f * unit + mouthOpen * unit
                ),
                paint
            )
        } else {
            canvas.drawArc(
                RectF(cx - 8f * unit, 60f * unit, cx + 8f * unit, 74f * unit),
                20f, 140f, false, paint
            )
        }
    }

    private fun drawHands(canvas: Canvas, cx: Float, unit: Float, t: Double) {
        // Kezek: gépeléskor külön, váltakozva mozognak; figyeléskor pihennek.
        paint.style = Paint.Style.FILL
        for ((index, side) in listOf(-1f, 1f).withIndex()) {
            val lift = if (state == AvatarState.TYPING) {
                val phase = t * 9.0 + index * PI
                (maxOf(0.0, sin(phase)) * 7.0 * unit).toFloat()
            } else 0f
            paint.color = if (side < 0) Color.parseColor("#FF2E9A")
            else Color.parseColor("#00C2FF")
            canvas.drawCircle(
                cx + side * 30f * unit,
                88f * unit - lift,
                8f * unit,
                paint
            )
            paint.color = Color.argb(200, 255, 255, 255)
            canvas.drawCircle(
                cx + side * 30f * unit - 2f * unit,
                85f * unit - lift,
                2.5f * unit,
                paint
            )
        }
    }

    private fun drawTypingDots(canvas: Canvas, cx: Float, unit: Float, t: Double) {
        paint.style = Paint.Style.FILL
        for (i in 0..2) {
            val phase = t * 5.0 + i * 0.9
            val bounce = (maxOf(0.0, sin(phase)) * 3.0 * unit).toFloat()
            paint.color = Color.WHITE
            canvas.drawCircle(
                cx + (i - 1) * 11f * unit,
                96f * unit - bounce,
                2.6f * unit,
                paint
            )
        }
    }

    /** Beszédkor hanghullámok az arc két oldalán. */
    private fun drawSoundWaves(canvas: Canvas, cx: Float, unit: Float, t: Double) {
        paint.style = Paint.Style.STROKE
        paint.strokeCap = Paint.Cap.ROUND
        for (side in listOf(-1f, 1f)) {
            for (i in 0..1) {
                val pulse = (0.55 + 0.45 * sin(t * 7.0 + i * 1.1)).toFloat()
                paint.strokeWidth = 2.4f * unit
                paint.color = Color.argb(
                    (90 + 120 * pulse).toInt(), 125, 232, 255
                )
                val radius = (42f + i * 7f) * unit
                val start = if (side < 0) 145f else -35f
                canvas.drawArc(
                    RectF(cx - radius, 54f * unit - radius,
                        cx + radius, 54f * unit + radius),
                    start, 70f, false, paint
                )
            }
        }
    }

    companion object {
        private const val FRAME_MS = 33L
    }
}
