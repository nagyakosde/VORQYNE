const { withAndroidManifest } = require("@expo/config-plugins");

// VORQI modellje (Qwen3-1.7B INT4) betöltéskor nagy natív memóriát kér
// (GPU kb. 1 GB, CPU kb. 2,5 GB a modellkártya mérései alapján). A külön
// VORQI tesztapp kicsi volt, a VORQYNE viszont React Native + LiveKit
// mellett tölti be ugyanezt a modellt, ezért az alkalmazás largeHeap
// jelzőt kap, hogy a betöltés ne memóriahiány miatt szakadjon meg.
function withVorqiLargeHeap(config) {
  return withAndroidManifest(config, (config) => {
    const application = config.modResults.manifest.application?.[0];
    if (application) {
      application.$["android:largeHeap"] = "true";
    }
    return config;
  });
}

module.exports = withVorqiLargeHeap;
