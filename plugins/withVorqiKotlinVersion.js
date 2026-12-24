const { withGradleProperties } = require("@expo/config-plugins");

// A VORQI natív modul litertlm-android 0.19.1 függősége Kotlin 2.4.0
// metadata-val készült. A projekt alap Kotlin fordítója (2.2.0) legfeljebb
// 2.3.0 metadata-t olvas, ezért a :vorqi:compileReleaseKotlin
// „Unresolved reference” hibákkal elhasalt. A VORQI tesztapp ugyanezzel a
// litertlm verzióval Kotlin 2.3.21-gyel sikeresen épült, ezért a projekt
// Kotlin verzióját erre a bizonyított szintre emeljük. Ez csak a natív
// fordítót érinti, a JS/OTA runtime verziót nem.
const KOTLIN_VERSION = "2.3.21";

function withVorqiKotlinVersion(config) {
  return withGradleProperties(config, (config) => {
    const existing = config.modResults.find(
      (item) => item.type === "property" && item.key === "android.kotlinVersion"
    );
    if (existing) {
      existing.value = KOTLIN_VERSION;
    } else {
      config.modResults.push({
        type: "property",
        key: "android.kotlinVersion",
        value: KOTLIN_VERSION,
      });
    }
    return config;
  });
}

module.exports = withVorqiKotlinVersion;
