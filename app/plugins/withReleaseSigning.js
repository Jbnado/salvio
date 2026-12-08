const { withAppBuildGradle } = require('expo/config-plugins')

/**
 * Signs release builds with Salvio's own key, read from Gradle properties (e.g. ~/.gradle/gradle.properties):
 * SALVIO_STORE_FILE, SALVIO_STORE_PASSWORD, SALVIO_KEY_ALIAS, SALVIO_KEY_PASSWORD. Without them, release falls
 * back to the debug key, so a fresh clone still builds. Wallets verify the app against this key through
 * https://salvio.jbnado.dev/.well-known/assetlinks.json.
 */
const SIGNING = `
        release {
            if (project.hasProperty('SALVIO_STORE_FILE')) {
                storeFile file(SALVIO_STORE_FILE)
                storePassword SALVIO_STORE_PASSWORD
                keyAlias SALVIO_KEY_ALIAS
                keyPassword SALVIO_KEY_PASSWORD
            }
        }`

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (c) => {
    let g = c.modResults.contents
    if (g.includes('SALVIO_STORE_FILE')) return c
    g = g.replace(/signingConfigs\s*\{/, (m) => `${m}${SIGNING}`)
    g = g.replace(
      /(release\s*\{[^}]*?)signingConfig signingConfigs\.debug/,
      "$1signingConfig project.hasProperty('SALVIO_STORE_FILE') ? signingConfigs.release : signingConfigs.debug",
    )
    c.modResults.contents = g
    return c
  })
}
