package com.vorqyne.targetedshare

import android.content.ActivityNotFoundException
import android.content.Intent
import android.content.pm.PackageManager
import android.util.Base64
import androidx.core.content.FileProvider
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.io.FileOutputStream

/**
 * VorqyneTargetedShare — célzott natív megosztás egy kiválasztott
 * alkalmazásba (VORQYNE, QR-profil kártyakép).
 *
 * Miért saját modul: a react-native-share a TikTokot nem támogatja
 * (nincs TikTok a Social listájában és a natív osztályai között
 * sem), általános „csomagra célzott" megosztást pedig nem kínál.
 * Ez a modul pontosan azt az egy műveletet végzi, amit a
 * react-native-share Instagram-ága is tesz natívan: a képet a saját
 * gyorsítótárába írja, FileProvider content URI-t ad rá, és célzott
 * ACTION_SEND intentet indít a megadott csomagra, olvasási
 * engedéllyel. A célalkalmazás (TikTok) így közvetlenül, választó
 * nélkül nyílik meg a képpel a saját feltöltési felületén.
 *
 * A JS-oldal (lib/nativeShare) a modult opcionálisként tölti be:
 * ahol a natív oldal nincs belefordítva a buildbe (OTA-only
 * környezet, Expo Go), a hívás el sem jut idáig, és a felület a
 * rendszer-megosztóra esik vissza.
 */
class VorqyneTargetedShareModule : Module() {

    override fun definition() = ModuleDefinition {
        Name("VorqyneTargetedShare")

        // A kártyakép (nyers base64) átadása a megadott csomagú
        // alkalmazásnak. Sikernél true; ha a célapp nincs telepítve
        // vagy az intent nem indítható, a Promise elutasít — a
        // JS-oldal ilyenkor a következő csomagnevet, végül a
        // rendszer-megosztót próbálja.
        AsyncFunction("shareImageToPackage") { base64: String, packageName: String, mimeType: String, promise: Promise ->
            val context = appContext.reactContext
            if (context == null) {
                promise.reject("no_context", "Nincs aktív alkalmazás-kontextus.", null)
                return@AsyncFunction
            }
            try {
                val dir = File(context.cacheDir, "vorqyne-targeted-share")
                if (!dir.exists()) dir.mkdirs()
                val extension = when {
                    mimeType.contains("png") -> "png"
                    mimeType.contains("webp") -> "webp"
                    else -> "jpg"
                }
                val file = File(dir, "vorqyne-kartya.$extension")
                FileOutputStream(file).use { out ->
                    out.write(Base64.decode(base64, Base64.DEFAULT))
                }
                val authority = context.packageName + ".vorqynetargetedshare.provider"
                val uri = FileProvider.getUriForFile(context, authority, file)

                val intent = Intent(Intent.ACTION_SEND).apply {
                    type = mimeType
                    setPackage(packageName)
                    putExtra(Intent.EXTRA_STREAM, uri)
                    addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                }
                context.grantUriPermission(packageName, uri, Intent.FLAG_GRANT_READ_URI_PERMISSION)

                val activity = appContext.currentActivity
                if (activity != null) {
                    activity.startActivity(intent)
                } else {
                    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    context.startActivity(intent)
                }
                promise.resolve(true)
            } catch (e: ActivityNotFoundException) {
                promise.reject("app_not_found", "A célalkalmazás nem érhető el.", e)
            } catch (e: IllegalArgumentException) {
                // FileProvider/Base64 hiba: a kép nem adható át ezen az úton.
                promise.reject("share_failed", e.message ?: "A kép átadása nem sikerült.", e)
            } catch (e: Exception) {
                promise.reject("share_failed", e.message ?: "A megosztás nem sikerült.", e)
            }
        }

        // Telepítve van-e a megadott csomagú alkalmazás? Android 11+
        // alatt a válasz csak a manifeszt <queries> listájában
        // szereplő csomagokra megbízható — a modul saját
        // manifesztje a TikTok- és Instagram-csomagokat tartalmazza.
        AsyncFunction("isPackageInstalled") { packageName: String ->
            val context = appContext.reactContext
            if (context == null) {
                false
            } else {
                try {
                    context.packageManager.getPackageInfo(packageName, 0)
                    true
                } catch (e: PackageManager.NameNotFoundException) {
                    false
                } catch (e: Exception) {
                    false
                }
            }
        }
    }
}
