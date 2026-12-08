const fs = require('fs')
const path = require('path')
const { withDangerousMod } = require('expo/config-plugins')

/**
 * Names and descriptions of the home-screen widgets in the phone's language. app.json points each widget's label and
 * description at these resources (@string/widget_*), so the widget picker reads English by default and Portuguese
 * on a phone set to Portuguese.
 */
const STRINGS = {
  values: {
    widget_portfolio_label: 'Salvio',
    widget_portfolio_desc: 'Your coins today and a quick token scanner',
    widget_gainers_label: 'Salvio · Rising',
    widget_gainers_desc: 'Top 5 rising Solana tokens today, with a tap to check the risk',
    widget_scan_label: 'Salvio · Scan',
    widget_scan_desc: 'One tap to check a token before you buy',
  },
  'values-pt': {
    widget_portfolio_label: 'Salvio',
    widget_portfolio_desc: 'Suas moedas hoje e um atalho para checar tokens',
    widget_gainers_label: 'Salvio · Em alta',
    widget_gainers_desc: 'Os 5 tokens da Solana que mais sobem hoje, com um toque para ver o risco',
    widget_scan_label: 'Salvio · Escanear',
    widget_scan_desc: 'Um toque para checar um token antes de comprar',
  },
}

const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/'/g, "\'")

module.exports = function withWidgetStrings(config) {
  return withDangerousMod(config, [
    'android',
    (c) => {
      const res = path.join(c.modRequest.platformProjectRoot, 'app/src/main/res')
      for (const [dir, strings] of Object.entries(STRINGS)) {
        fs.mkdirSync(path.join(res, dir), { recursive: true })
        const body = Object.entries(strings)
          .map(([name, text]) => `  <string name="${name}">${escape(text)}</string>`)
          .join('\n')
        fs.writeFileSync(
          path.join(res, dir, 'widget_strings.xml'),
          `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n${body}\n</resources>\n`,
        )
      }
      return c
    },
  ])
}
