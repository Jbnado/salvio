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
  const LEVEL = {
    green: {
      ink: 'green',
      word: 'Parece OK',
      stamp: 'OK',
      meaning: 'Menos armadilhas conhecidas. Não quer dizer que vai subir.',
    },
    yellow: {
      ink: 'amber',
      word: 'Cuidado',
      stamp: 'CUIDADO',
      meaning: 'Tem sinais de risco. Entenda os motivos antes de comprar.',
    },
    red: {
      ink: 'red',
      word: 'Risco alto',
      stamp: 'RISCO',
      meaning: 'Sinais fortes de armadilha. O app bloqueia a compra.',
    },
  }
  const REASON = {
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
  }
  const BASE58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/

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
      : new Intl.NumberFormat('pt-BR', {
          style: 'currency',
          currency: 'USD',
          notation: n >= 100_000 ? 'compact' : 'standard',
          maximumFractionDigits: n >= 1 ? 0 : 6,
        }).format(n)
  const pct = (n) =>
    n === null || n === undefined ? '—' : `${n.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`
  const days = (n) => (n === null || n === undefined ? '—' : n < 1 ? 'menos de 1 dia' : `${Math.floor(n)} dias`)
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
        show(el('p', { class: 'verdict-error', text: 'Não achamos mercado para este endereço na Solana.' }))
        return
      }
      if (!res.ok) throw new Error(String(res.status))
      const data = await res.json()
      if (run !== current) return
      const { level, reasons } = scoreRisk(data)
      const L = LEVEL[level]
      const img = safeImg(known?.imageUrl)
      const head = el(
        'div',
        { class: 'verdict-head' },
        img ? el('img', { src: img, alt: '', width: '48', height: '48', loading: 'lazy' }) : null,
        el(
          'div',
          {},
          el('h3', { text: data.symbol || known?.symbol || short(address) }),
          el('p', { class: 'mono small muted', text: `${short(address)}${data.name ? ` · ${data.name}` : ''}` }),
        ),
      )
      const facts = el('dl', { class: 'facts' })
      for (const [k, v] of [
        ['Dinheiro na pool', usd(data.liquidityUsd)],
        ['10 maiores carteiras', pct(data.top10Pct)],
        ['Idade do mercado', days(data.poolAgeDays)],
      ])
        facts.append(el('div', {}, el('dt', { text: k }), el('dd', { text: v })))
      const list = el('ul', { class: 'reasons' })
      for (const r of reasons) list.append(el('li', { text: REASON[r] ?? r }))
      if (!reasons.length) list.append(el('li', { text: 'Nenhuma das armadilhas que o Salvio confere apareceu.' }))
      show(
        head,
        el('div', { class: 'perf' }),
        el('p', { class: `verdict-level ${level}`, text: L.word }),
        el('p', { class: 'muted', text: L.meaning }),
        el('div', { class: 'perf' }),
        facts,
        el('div', { class: 'perf' }),
        list,
        el('div', { class: `stamp stamp-${L.ink}`, 'aria-hidden': 'true' }, el('span', { text: L.stamp })),
      )
    } catch {
      if (run !== current) return
      show(el('p', { class: 'verdict-error', text: 'Não deu para checar agora. Tente de novo em instantes.' }))
    }
  }

  async function loadTrending() {
    try {
      const res = await fetch('/v1/trending')
      if (!res.ok) throw new Error(String(res.status))
      const { tokens } = await res.json()
      const top = (tokens ?? []).filter((t) => BASE58.test(t.address)).slice(0, 6)
      if (!top.length) throw new Error('empty')
      chips.replaceChildren(
        ...top.map((t) => {
          const img = safeImg(t.imageUrl)
          const b = el(
            'button',
            { class: 'chip', type: 'button', 'aria-pressed': 'false' },
            img ? el('img', { src: img, alt: '', width: '26', height: '26', loading: 'lazy' }) : null,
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
      chips.replaceChildren(
        el('span', { class: 'chip chip-loading', text: 'Os mais buscados não carregaram. Cole um endereço.' }),
      )
    }
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault()
    const a = input.value.trim()
    if (!BASE58.test(a)) {
      show(el('p', { class: 'verdict-error', text: 'Isso não parece um endereço de token da Solana.' }))
      input.focus()
      return
    }
    check(a)
  })

  loadTrending()
})()
