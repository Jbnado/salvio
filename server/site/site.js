// "Cilada ou não?" on the landing page: today's most searched Solana tokens and the same verdict as the app.
// scoreRisk mirrors app/src/lib/risk.ts; keep the thresholds in step with it.
;(() => {
  const RED_LIQUIDITY_USD = 10_000
  const YELLOW_LIQUIDITY_USD = 100_000
  const RED_TOP10_PCT = 80
  const YELLOW_TOP10_PCT = 50
  const NEW_POOL_DAYS = 7
  const LOW_GT_SCORE = 50
  const ESTABLISHED_LIQUIDITY_USD = 1_000_000
  const ESTABLISHED_POOL_DAYS = 180
  const TRUSTED_ISSUED_MINTS = new Set([
    'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
    'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB',
    '2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo',
    'SKRbvo6Gf7GondiT3BbTfuRDPqLWei4j2Qy2NPGZhW3',
    'J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn',
    'mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So',
    'jupSoLaHXQiZZTSfEWMTRRgpnyFm8f6sZdosWBjx93v',
    'bSo13r4TkiE4KumL71LsHTPpL2euBYLFx6h9HP3piy1',
  ])
  // The page's own lang picks the copy: index.html is pt-BR, en/index.html is en.
  const EN = document.documentElement.lang.startsWith('en')
  const LOCALE = EN ? 'en-US' : 'pt-BR'
  const COPY = {
    pt: {
      level: {
        green: {
          word: 'Parece OK',
          meaning: 'Menos armadilhas conhecidas. Não quer dizer que vai subir.',
        },
        yellow: {
          word: 'Cuidado',
          meaning: 'Tem sinais de risco. Entenda os motivos antes de comprar.',
        },
        red: { word: 'Risco alto', meaning: 'Sinais fortes de armadilha. O app bloqueia a compra.' },
      },
      reason: {
        mint_authority: 'O criador ainda pode criar mais tokens.',
        freeze_authority: 'O criador pode congelar seus tokens.',
        honeypot: 'Talvez você não consiga vender.',
        concentrated: 'Poucas carteiras têm metade ou mais do token.',
        very_concentrated: '10 carteiras têm 80% ou mais do token.',
        low_liquidity: 'Pouco dinheiro na pool: seu preço pode variar muito.',
        very_low_liquidity: 'Quase nenhum dinheiro na pool: você pode perder muito negociando.',
        new_pool: 'O mercado dele tem menos de uma semana.',
        low_trust_score: 'Nota de confiança baixa no GeckoTerminal.',
        not_enough_data: 'Não há dados suficientes para avaliar este token.',
      },
      facts: ['Dinheiro na pool', '10 maiores carteiras', 'Idade do mercado'],
      pool: 'Pool',
      fresh: 'Novo',
      lessThanDay: 'menos de 1 dia',
      daysUnit: 'dias',
      noTraps: 'Nenhuma das armadilhas que o Salvio confere apareceu.',
      noMarket: 'Não achamos mercado para este endereço na Solana.',
      failed: 'Não deu para checar agora. Tente de novo em instantes.',
      trendingFailed: 'Os mais buscados não carregaram. Cole um endereço.',
      notAddress: 'Isso não parece um endereço de token da Solana.',
    },
    en: {
      level: {
        green: { word: 'Looks OK', meaning: 'Fewer known traps. It does not mean it will go up.' },
        yellow: {
          word: 'Caution',
          meaning: 'There are risk signs. Read the reasons before you buy.',
        },
        red: { word: 'High risk', meaning: 'Strong signs of a trap. The app blocks the purchase.' },
      },
      reason: {
        mint_authority: 'The creator can still mint more tokens.',
        freeze_authority: 'The creator can freeze your tokens.',
        honeypot: 'You may not be able to sell.',
        concentrated: 'A few wallets hold half or more of the token.',
        very_concentrated: '10 wallets hold 80% or more of the token.',
        low_liquidity: 'Little money in the pool: your price can swing a lot.',
        very_low_liquidity: 'Almost no money in the pool: you can lose a lot trading it.',
        new_pool: 'Its market is less than a week old.',
        low_trust_score: 'Low trust score on GeckoTerminal.',
        not_enough_data: 'Not enough data to judge this token.',
      },
      facts: ['Money in the pool', 'Top 10 wallets', 'Market age'],
      pool: 'Pool',
      fresh: 'New',
      lessThanDay: 'under 1 day',
      daysUnit: 'days',
      noTraps: 'None of the traps Salvio checks for showed up.',
      noMarket: 'We found no market for this address on Solana.',
      failed: 'Could not check right now. Try again in a moment.',
      trendingFailed: 'The most searched tokens did not load. Paste an address.',
      notAddress: 'That does not look like a Solana token address.',
    },
  }
  const T = EN ? COPY.en : COPY.pt
  const DOT = { green: 'green', yellow: 'amber', red: 'red' }
  // Material icons (round), the set the app draws with: one per verdict, and coins for a token with no logo.
  const ICON = {
    green:
      '<path d="M9 16.17 5.53 12.7a.996.996 0 1 0-1.41 1.41l4.18 4.18c.39.39 1.02.39 1.41 0L20.29 7.71a.996.996 0 1 0-1.41-1.41L9 16.17z"/>',
    yellow:
      '<circle cx="12" cy="19" r="2"/><path d="M12 3c-1.1 0-2 .9-2 2v8c0 1.1.9 2 2 2s2-.9 2-2V5c0-1.1-.9-2-2-2z"/>',
    red: '<path d="M18.3 5.71a.996.996 0 0 0-1.41 0L12 10.59 7.11 5.7A.996.996 0 1 0 5.7 7.11L10.59 12 5.7 16.89a.996.996 0 1 0 1.41 1.41L12 13.41l4.89 4.89a.996.996 0 1 0 1.41-1.41L13.41 12l4.89-4.89c.38-.38.38-1.02 0-1.4z"/>',
    token:
      '<path d="M15 4c-4.42 0-8 3.58-8 8s3.58 8 8 8 8-3.58 8-8-3.58-8-8-8zm0 14c-3.31 0-6-2.69-6-6s2.69-6 6-6 6 2.69 6 6-2.69 6-6 6zM3 12c0-2.39 1.4-4.46 3.43-5.42.34-.16.57-.47.57-.84v-.19c0-.68-.71-1.11-1.32-.82C2.92 5.99 1 8.77 1 12s1.92 6.01 4.68 7.27c.61.28 1.32-.14 1.32-.82v-.18c0-.37-.23-.69-.57-.85A5.994 5.994 0 0 1 3 12z"/>',
  }
  const BASE58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/
  // Coingecko's attribution guide: this wording, linked to its API page.
  const CG_URL = 'https://www.coingecko.com/en/api'

  function scoreRisk(input) {
    if (!input) return { level: 'yellow', reasons: ['not_enough_data'] }
    const fields = [
      input.mintAuthority,
      input.freezeAuthority,
      input.top10Pct,
      input.liquidityUsd,
      input.poolAgeDays,
      input.gtScore,
    ]
    if (fields.filter((f) => f === null || f === undefined).length >= 3)
      return { level: 'yellow', reasons: ['not_enough_data'] }
    const trusted = TRUSTED_ISSUED_MINTS.has(input.address)
    const liq = input.liquidityUsd ?? null
    const age = input.poolAgeDays ?? null
    const top10 = input.top10Pct ?? null
    const deepMarket = liq !== null && liq >= YELLOW_LIQUIDITY_USD
    const mintLive = input.mintAuthority === true && !trusted
    const established = liq !== null && liq >= ESTABLISHED_LIQUIDITY_USD && age !== null && age >= ESTABLISHED_POOL_DAYS
    const red = []
    if (mintLive && !deepMarket) red.push('mint_authority')
    if (input.isHoneypot === true) red.push('honeypot')
    if (liq !== null && liq < RED_LIQUIDITY_USD) red.push('very_low_liquidity')
    if (top10 !== null && top10 >= RED_TOP10_PCT && !established) red.push('very_concentrated')
    const yellow = []
    if (mintLive && deepMarket) yellow.push('mint_authority')
    if (input.freezeAuthority === true && !trusted) yellow.push('freeze_authority')
    if (top10 !== null && top10 >= YELLOW_TOP10_PCT && (top10 < RED_TOP10_PCT || established))
      yellow.push('concentrated')
    if (liq !== null && liq >= RED_LIQUIDITY_USD && liq < YELLOW_LIQUIDITY_USD) yellow.push('low_liquidity')
    if (age !== null && age < NEW_POOL_DAYS) yellow.push('new_pool')
    if (input.gtScore != null && input.gtScore < LOW_GT_SCORE) yellow.push('low_trust_score')
    return { level: red.length ? 'red' : yellow.length ? 'yellow' : 'green', reasons: [...red, ...yellow] }
  }

  const usd = (n) =>
    n === null || n === undefined
      ? '—'
      : new Intl.NumberFormat(LOCALE, {
          style: 'currency',
          currency: 'USD',
          notation: n >= 100_000 ? 'compact' : 'standard',
          maximumFractionDigits: n >= 1 ? 0 : 6,
        }).format(n)
  const pct = (n) =>
    n === null || n === undefined ? '—' : `${n.toLocaleString(LOCALE, { maximumFractionDigits: 1 })}%`
  const days = (n) => (n === null || n === undefined ? '—' : n < 1 ? T.lessThanDay : `${Math.floor(n)} ${T.daysUnit}`)
  const short = (a) => `${a.slice(0, 4)}…${a.slice(-4)}`
  const safeImg = (u) => (typeof u === 'string' && u.startsWith('https://') ? u : null)

  function el(tag, props = {}, ...kids) {
    const n = document.createElement(tag)
    for (const [k, v] of Object.entries(props)) {
      if (k === 'class') n.className = v
      else if (k === 'text') n.textContent = v
      else n.setAttribute(k, v)
    }
    for (const kid of kids) if (kid) n.append(kid)
    return n
  }
  function icon(name, size, cls) {
    const n = el('span', { class: cls, 'aria-hidden': 'true' })
    n.innerHTML = `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="currentColor">${ICON[name]}</svg>`
    return n
  }
  // The token's logo, or the coins icon when it has none.
  const tokenLogo = (img, size) =>
    img
      ? el('img', { src: img, alt: '', width: String(size), height: String(size), loading: 'lazy' })
      : icon('token', Math.round(size * 0.55), 'tok')

  const verdict = document.getElementById('verdict')
  const chips = document.getElementById('chips')
  const form = document.getElementById('check-form')
  const input = document.getElementById('addr')
  let current = 0

  function show(...nodes) {
    verdict.classList.remove('is-loading')
    verdict.replaceChildren(...nodes)
  }

  async function check(address, known) {
    const run = ++current
    verdict.classList.add('is-loading')
    for (const c of chips.querySelectorAll('.chip'))
      c.setAttribute('aria-pressed', String(c.dataset.address === address))
    try {
      const res = await fetch(`/v1/risk/${encodeURIComponent(address)}`)
      if (run !== current) return
      if (res.status === 404) {
        show(el('p', { class: 'verdict-error', text: T.noMarket }))
        return
      }
      if (!res.ok) throw new Error(String(res.status))
      const data = await res.json()
      if (run !== current) return
      const { level, reasons } = scoreRisk(data)
      const L = T.level[level]
      const head = el(
        'div',
        { class: 'token-head' },
        tokenLogo(safeImg(known?.imageUrl), 44),
        el(
          'div',
          {},
          el('h3', { text: data.symbol || known?.symbol || short(address) }),
          el('p', { class: 'mono', text: `${short(address)}${data.name ? ` · ${data.name}` : ''}` }),
        ),
      )
      const block = el(
        'div',
        { class: `verdict-block v-${level}` },
        icon(level, 22, 'ic'),
        el('span', {}, el('b', { text: L.word }), el('span', { class: 'vm', text: L.meaning })),
      )
      const facts = el('dl', { class: 'facts' })
      for (const [k, v] of [
        [T.facts[0], usd(data.liquidityUsd)],
        [T.facts[1], pct(data.top10Pct)],
        [T.facts[2], days(data.poolAgeDays)],
      ])
        facts.append(el('div', {}, el('dt', { text: k }), el('dd', { text: v })))
      const list = el('ul', { class: 'reasons' })
      for (const r of reasons) list.append(el('li', { text: T.reason[r] ?? r, style: `--dot: var(--${DOT[level]})` }))
      if (!reasons.length) list.append(el('li', { text: T.noTraps, style: '--dot: var(--green)' }))
      show(
        head,
        block,
        list,
        facts,
        el('p', { class: 'attr' }, el('a', { href: CG_URL, text: 'Powered by Coingecko API' })),
      )
    } catch {
      if (run !== current) return
      show(el('p', { class: 'verdict-error', text: T.failed }))
    }
  }

  // The live strip under the trap cards: the same most searched tokens, each one a shortcut to the check.
  const DAY = 86_400_000
  function fillTicker(list) {
    const box = document.getElementById('ticker')
    const track = document.getElementById('ticker-track')
    if (!box || !track || list.length < 3) return
    const item = (t) => {
      const fresh = t.createdAt && Date.now() - Date.parse(t.createdAt) < 7 * DAY
      const b = el(
        'button',
        { class: 'tick', type: 'button' },
        tokenLogo(safeImg(t.imageUrl), 36),
        el(
          'span',
          {},
          el('b', { text: t.symbol }),
          document.createTextNode(' '),
          el('small', { text: `${T.pool} ${usd(t.liquidityUsd)}` }),
        ),
        fresh ? el('span', { class: 'new', text: T.fresh }) : null,
      )
      b.addEventListener('click', () => {
        input.value = t.address
        check(t.address, t)
        const target = document.getElementById('check')
        if (window.salvioScrollTo) window.salvioScrollTo(target)
        else target.scrollIntoView({ behavior: 'smooth' })
      })
      return b
    }
    // Two copies side by side, so the strip loops without a seam; the copy is hidden from screen readers.
    const copy = el('div', { style: 'display:contents', 'aria-hidden': 'true' }, ...list.map(item))
    for (const b of copy.querySelectorAll('button')) b.tabIndex = -1
    track.replaceChildren(...list.map(item), copy)
    box.hidden = false
  }

  async function loadTrending() {
    try {
      const res = await fetch('/v1/trending')
      if (!res.ok) throw new Error(String(res.status))
      const { tokens } = await res.json()
      const valid = (tokens ?? []).filter((t) => BASE58.test(t.address))
      fillTicker(valid.slice(0, 14))
      const top = valid.slice(0, 6)
      if (!top.length) throw new Error('empty')
      chips.replaceChildren(
        ...top.map((t) => {
          const b = el(
            'button',
            { class: 'chip', type: 'button', 'aria-pressed': 'false' },
            tokenLogo(safeImg(t.imageUrl), 26),
            el('span', { text: t.symbol }),
          )
          b.dataset.address = t.address
          b.addEventListener('click', () => {
            input.value = t.address
            check(t.address, t)
          })
          return b
        }),
      )
      check(top[0].address, top[0])
    } catch {
      chips.replaceChildren(el('span', { class: 'chip chip-loading', text: T.trendingFailed }))
    }
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault()
    const a = input.value.trim()
    if (!BASE58.test(a)) {
      show(el('p', { class: 'verdict-error', text: T.notAddress }))
      input.focus()
      return
    }
    check(a)
  })

  // Remember an explicit language pick, so the root page stops sending this visitor by browser language.
  for (const a of document.querySelectorAll('[data-lang]'))
    a.addEventListener('click', () => {
      try {
        localStorage.setItem('salvio-lang', a.dataset.lang)
      } catch {}
    })

  loadTrending()
})()
