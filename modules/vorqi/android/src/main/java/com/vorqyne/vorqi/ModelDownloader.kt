package com.vorqyne.vorqi

import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.Proxy
import java.net.URL
import java.security.MessageDigest

/**
 * A modell egyszeri letöltése ellenőrzött forrásból, folytathatóan,
 * SHA-256 ellenőrzéssel. Csak a felhasználó kifejezett gombnyomására indul
 * (a felület előtte Wi-Fi figyelmeztetést mutat a mérettel).
 */
class ModelDownloader(
    override val modelFile: File,
    private val url: String = ModelConfig.MODEL_URL,
    private val expectedSize: Long = ModelConfig.MODEL_SIZE_BYTES,
    private val expectedSha256: String = ModelConfig.MODEL_SHA256
) : ModelStore {

    private val partFile: File get() = File(modelFile.parentFile, modelFile.name + ".part")

    override fun isModelReady(): Boolean =
        modelFile.isFile && modelFile.length() == expectedSize

    /**
     * Betöltés előtti integritás-ellenőrzés: méret ÉS SHA-256.
     * Az isModelReady() csak méretet néz; egy azonos méretű, de sérült
     * fájl natív betöltéskor összeomlást okozhatna. Blokkoló, háttér-
     * szálról hívandó. Igaz, ha a fájl ép.
     */
    fun verifyIntegrity(): Boolean {
        if (!isModelReady()) return false
        return sha256(modelFile).equals(expectedSha256, ignoreCase = true)
    }

    /** Sérült modellfájl törlése, hogy újraletölthető legyen. */
    fun deleteModel() {
        runCatching { if (modelFile.exists()) modelFile.delete() }
        runCatching { if (partFile.exists()) partFile.delete() }
    }

    override fun downloadedBytes(): Long = when {
        isModelReady() -> expectedSize
        partFile.isFile -> partFile.length()
        else -> 0L
    }

    /**
     * Letölti (vagy folytatja) a modellt. [onProgress] a letöltött bájtok
     * számát kapja. Hiba esetén kivételt dob; a részfájl megmarad folytatáshoz.
     */
    override fun download(onProgress: (Long) -> Unit) {
        modelFile.parentFile?.mkdirs()
        if (isModelReady()) {
            onProgress(expectedSize)
            return
        }

        var existing = if (partFile.isFile) partFile.length() else 0L
        if (existing > expectedSize) {
            partFile.delete()
            existing = 0L
        }

        val connection = URL(url).openConnection(Proxy.NO_PROXY) as HttpURLConnection
        connection.connectTimeout = 30_000
        connection.readTimeout = 60_000
        connection.instanceFollowRedirects = true
        if (existing > 0) {
            connection.setRequestProperty("Range", "bytes=$existing-")
        }
        connection.connect()

        val append = when (connection.responseCode) {
            HttpURLConnection.HTTP_PARTIAL -> existing > 0
            HttpURLConnection.HTTP_OK -> false
            else -> throw IllegalStateException(
                "A modell letöltése sikertelen (HTTP ${connection.responseCode})."
            )
        }
        if (!append) existing = 0L

        connection.inputStream.use { input ->
            FileOutputStream(partFile, append).use { output ->
                val buffer = ByteArray(256 * 1024)
                var total = existing
                onProgress(total)
                while (true) {
                    val read = input.read(buffer)
                    if (read < 0) break
                    output.write(buffer, 0, read)
                    total += read
                    onProgress(total)
                }
                output.flush()
            }
        }

        verifyAndFinalize()
        onProgress(expectedSize)
    }

    /**
     * Ellenőrzi a részfájl méretét és SHA-256 összegét, majd véglegesíti.
     * Külön függvény, hogy hálózat nélkül is tesztelhető legyen.
     */
    internal fun verifyAndFinalize() {
        if (partFile.length() != expectedSize) {
            throw IllegalStateException(
                "A letöltés megszakadt (${partFile.length()} / " +
                    "${expectedSize} bájt). Újraindítva folytatható."
            )
        }
        val sha = sha256(partFile)
        if (!sha.equals(expectedSha256, ignoreCase = true)) {
            partFile.delete()
            throw IllegalStateException(
                "A letöltött modell ellenőrző összege nem egyezik, ezért töröltem. " +
                    "Próbáld újra Wi-Fi-n."
            )
        }
        if (modelFile.exists()) modelFile.delete()
        if (!partFile.renameTo(modelFile)) {
            throw IllegalStateException("A modell fájl véglegesítése sikertelen.")
        }
    }

    private fun sha256(file: File): String {
        val digest = MessageDigest.getInstance("SHA-256")
        FileInputStream(file).use { input ->
            val buffer = ByteArray(256 * 1024)
            while (true) {
                val read = input.read(buffer)
                if (read < 0) break
                digest.update(buffer, 0, read)
            }
        }
        return digest.digest().joinToString("") { "%02x".format(it) }
    }
}
