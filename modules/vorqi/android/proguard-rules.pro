# VORQI / LiteRT-LM R8 keep szabályok (consumer rules).
#
# Bizonyíték: a VORQYNE release APK (assembleRelease) R8-cal obfuszkál,
# a külön VORQI tesztapp debug build volt minify nélkül, és ott a modell
# betöltése Ákos S23-án működött. A litertlm-android 0.19.1 AAR nem
# tartalmaz consumer ProGuard szabályokat, ezért a release dexben a
# LiteRT osztályok átneveződtek (Engine, EngineConfig, Backend,
# Conversation, LiteRtLmJniException stb. eredeti néven nem szerepeltek).
# A natív liblitertlm_jni.so viszont név szerint keres Java osztályokat
# (pl. com/google/ai/edge/litertlm/LiteRtLmJniException,
# InputData$Text/Image/Audio, BenchmarkInfo, EmbeddingResponse):
# ha a betöltés hibával zárulna, a kivétel-osztály hiánya natív
# összeomlást okoz ahelyett, hogy a hiba elkapható lenne és a CPU
# tartalék backend indulhatna. Ezért a teljes LiteRT-LM és VORQI
# csomagot eredeti néven tartjuk meg.
-keep class com.google.ai.edge.litertlm.** { *; }
-keep class com.vorqyne.vorqi.** { *; }
-keepattributes Signature
-keepattributes *Annotation*
