const fs = require('fs')
const path = require('path')
const { withAndroidManifest, withDangerousMod } = require('expo/config-plugins')

/**
 * "Check with Salvio" from any app: select text (a token address in a chat, a tweet, a site) or share it, and Salvio
 * opens the risk report. A tiny invisible activity receives the text and forwards it to salvio://scan?q=<text>;
 * the scan route finds the address in it, or searches by name.
 */
const ACTIVITY = '.CheckActivity'
const LABELS = { values: 'Check with Salvio', 'values-pt': 'Checar com o Salvio' }

const kotlin = (pkg) => `package ${pkg}

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Bundle

/** Receives selected or shared text and hands it to the app's scan screen. Shows nothing itself. */
class CheckActivity : Activity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    val text = when (intent?.action) {
      Intent.ACTION_PROCESS_TEXT -> intent.getCharSequenceExtra(Intent.EXTRA_PROCESS_TEXT)?.toString()
      Intent.ACTION_SEND -> intent.getStringExtra(Intent.EXTRA_TEXT)
      else -> null
    }?.trim()?.take(500)
    if (!text.isNullOrEmpty()) {
      val uri = Uri.Builder().scheme("salvio").authority("scan").appendQueryParameter("q", text).build()
      startActivity(Intent(Intent.ACTION_VIEW, uri).setPackage(packageName).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }
    finish()
  }
}
`

const filter = (action) => ({
  action: [{ $: { 'android:name': action } }],
  category: [{ $: { 'android:name': 'android.intent.category.DEFAULT' } }],
  data: [{ $: { 'android:mimeType': 'text/plain' } }],
})

module.exports = function withCheckFromAnywhere(config) {
  config = withAndroidManifest(config, (c) => {
    const app = c.modResults.manifest.application[0]
    app.activity = (app.activity ?? []).filter((a) => a.$['android:name'] !== ACTIVITY)
    app.activity.push({
      $: {
        'android:name': ACTIVITY,
        'android:exported': 'true',
        'android:label': '@string/check_with_salvio',
        'android:theme': '@android:style/Theme.NoDisplay',
        'android:excludeFromRecents': 'true',
        'android:noHistory': 'true',
      },
      'intent-filter': [filter('android.intent.action.PROCESS_TEXT'), filter('android.intent.action.SEND')],
    })
    return c
  })
  return withDangerousMod(config, [
    'android',
    (c) => {
      const pkg = c.android.package
      const main = path.join(c.modRequest.platformProjectRoot, 'app/src/main')
      const src = path.join(main, 'java', ...pkg.split('.'))
      fs.mkdirSync(src, { recursive: true })
      fs.writeFileSync(path.join(src, 'CheckActivity.kt'), kotlin(pkg))
      for (const [dir, label] of Object.entries(LABELS)) {
        fs.mkdirSync(path.join(main, 'res', dir), { recursive: true })
        fs.writeFileSync(
          path.join(main, 'res', dir, 'check_strings.xml'),
          `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n  <string name="check_with_salvio">${label}</string>\n</resources>\n`,
        )
      }
      return c
    },
  ])
}
