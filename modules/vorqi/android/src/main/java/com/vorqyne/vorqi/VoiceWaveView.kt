package com.vorqyne.vorqi

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.os.SystemClock
import android.view.View
import kotlin.math.sin

/**
 * Diszkrét hanghullám-ikon és élő mód animációja.
 *
 * A kezdőlapon felirat nélküli indítógombként, teljes képernyős élő
 * módban pedig nagyobb, állapotot követő hullámként jelenik meg.
 */
class VoiceWaveView(context: Context) : View(context) {

    var phase: VoicePhase = VoicePhase.IDLE
        set(value) {
            field = value
            invalidate()
        }

    /** Igaz a beviteli mező melletti kis indítóikonon. */
    var compact: Boolean = false
        set(value) {
            field = value
            invalidate()
        }

    private val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.FILL
        strokeCap = Paint.Cap.ROUND
    }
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
        val centerY = height / 2f
        val barCount = 5
        val spacing = width / (barCount + 1f)
        val barWidth = if (compact) width * 0.075f else width * 0.055f
        val maxHalfHeight = height * if (compact) 0.30f else 0.42f
        val minHalfHeight = height * 0.07f

        for (index in 0 until barCount) {
            val centerBias = 1f - kotlin.math.abs(index - 2) * 0.16f
            val motion = when (phase) {
                VoicePhase.LISTENING ->
                    0.48f + 0.38f * sin(t * 5.2 + index * 0.85).toFloat()
                VoicePhase.SPEAKING ->
                    0.58f + 0.42f * sin(t * 8.4 + index * 1.05).toFloat()
                VoicePhase.THINKING ->
                    0.34f + 0.20f * sin(t * 3.4 + index * 0.7).toFloat()
                VoicePhase.ERROR, VoicePhase.PERMISSION_DENIED -> 0.18f
                VoicePhase.IDLE -> 0.42f
            }.coerceIn(0.12f, 1f)
            val halfHeight = minHalfHeight +
                (maxHalfHeight - minHalfHeight) * motion * centerBias
            val x = spacing * (index + 1)
            paint.color = when (index) {
                0, 4 -> Color.parseColor("#FF2E9A")
                1, 3 -> Color.parseColor("#B45CFF")
                else -> Color.parseColor("#00C2FF")
            }
            canvas.drawRoundRect(
                x - barWidth / 2f,
                centerY - halfHeight,
                x + barWidth / 2f,
                centerY + halfHeight,
                barWidth / 2f,
                barWidth / 2f,
                paint
            )
        }
    }

    companion object {
        private const val FRAME_MS = 40L
    }
}
