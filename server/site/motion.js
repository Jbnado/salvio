// The landing's motion, after cash.app. Without JS, on small screens or with reduced motion, the page is static.
//
// - Hero: the violet field is a phone-shaped mask that shrinks from far beyond the screen onto the first phone,
//   while the hero's words and phone fade out in place.
// - Phones (html.fx): each phone's screen stays fixed in the middle of the viewport; only its phone-shaped window
//   scrolls with the page, so the screen is uncovered and covered in place.
// - The whole page takes the theme (light or dark) of the section in the middle of the viewport.
// - Every phone plays its flow of app screens, with a tap before each step, while its section is in view.
;(() => {
  const root = document.documentElement
  root.classList.add('js')
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
  const wide = window.matchMedia('(min-width: 1024px)')
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)')
  const pt = root.lang.startsWith('pt')
  const locale = pt ? 'pt-BR' : 'en-US'

  const sections = [...document.querySelectorAll('.sec')]
  const hero = document.querySelector('.hero')
  const heroBg = hero?.querySelector('.hero-bg')
  const heroIn = hero?.querySelector('.hero-in')
  const slots = [...document.querySelectorAll('.slot')].map((slot) => ({
    slot,
    portal: slot.querySelector('.portal'),
    phone: slot.querySelector('.phone'),
  }))
  const fan = document.querySelector('.fan')
  const fanSec = fan?.closest('.sec')

  let vw = 0
  let vh = 0
  let ph = 720
  let pw = 333
  let fx = false
  let lenis = null

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))

  function measure() {
    vw = document.documentElement.clientWidth
    vh = window.innerHeight
    ph = Math.min(0.8 * vh, 760)
    pw = ph * 0.4625
    root.style.setProperty('--ph', `${ph}px`)
    root.style.setProperty('--k', String(ph / 844))
  }

  function setFx(on) {
    fx = on
    root.classList.toggle('fx', on)
    if (on && fine.matches && window.Lenis && !lenis) lenis = new window.Lenis({ autoRaf: true, anchors: true })
    if (!on && lenis) {
      lenis.destroy()
      lenis = null
    }
    if (!on) {
      delete root.dataset.theme
      for (const o of slots) o.phone.style.clipPath = ''
      if (heroBg) heroBg.removeAttribute('style')
      if (heroIn) heroIn.removeAttribute('style')
    }
  }

  // ---- numbers that move -------------------------------------------------------------------------------------
  function parse(text) {
    const dec = pt ? ',' : '.'
    const clean = text.replace(new RegExp(`[^0-9${dec === ',' ? ',' : '.'}]`, 'g'), '').replace(dec, '.')
    const places = (text.split(dec)[1] || '').replace(/\D/g, '').length
    return { value: Number(clean), places }
  }
  function fmt(v, places) {
    return v.toLocaleString(locale, { minimumFractionDigits: places, maximumFractionDigits: places })
  }
  function run(el, from, to, places, ms = 1100) {
    const t0 = performance.now()
    const tick = (now) => {
      const k = clamp((now - t0) / ms)
      el.textContent = fmt(from + (to - from) * (1 - Math.pow(1 - k, 3)), places)
      if (k < 1) requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }
  function countUp(el) {
    const { value, places } = parse(el.dataset.to)
    run(el, 0, value, places)
  }
  function typeIn(el) {
    const full = el.dataset.to
    let i = 0
    el.textContent = ''
    const id = setInterval(() => {
      el.textContent = full.slice(0, ++i)
      if (i >= full.length) clearInterval(id)
    }, 220)
  }

  // ---- phones play their flow of screens -------------------------------------------------------------------
  function makeFlow(phone) {
    const slides = [...phone.querySelectorAll('.slide')]
    let i = 0
    let timer = 0
    let running = false

    function play(s) {
      for (const el of s.querySelectorAll('.m-count')) countUp(el)
      for (const el of s.querySelectorAll('.m-type')) setTimeout(() => typeIn(el), 500)
    }
    function show(n) {
      const prev = slides[i]
      if (prev !== slides[n]) {
        prev.classList.remove('is-active')
        prev.classList.add('is-leaving')
        setTimeout(() => prev.classList.remove('is-leaving'), 650)
      }
      i = n
      const s = slides[n]
      s.classList.remove('is-active')
      void s.offsetWidth // restart the screen's build-in animations
      s.classList.add('is-active')
      play(s)
      const hold = Number(s.dataset.hold || 0)
      clearTimeout(timer)
      if (running && hold) timer = setTimeout(step, hold)
    }
    function step() {
      const s = slides[i]
      const next = (i + 1) % slides.length
      if (!s.dataset.tap) return show(next)
      const [x, y] = s.dataset.tap.split(',')
      const scr = s.querySelector('.scr')
      let dot = scr.querySelector('.tap')
      if (!dot) {
        dot = document.createElement('span')
        dot.className = 'tap'
        scr.append(dot)
      }
      dot.style.left = `${x}px`
      dot.style.top = `${y}px`
      dot.classList.remove('go')
      void dot.offsetWidth
      dot.classList.add('go')
      timer = setTimeout(() => show(next), 430)
    }
    return {
      phone,
      start() {
        if (running) return
        running = true
        for (const s of slides) s.classList.remove('is-active', 'is-leaving')
        i = 0
        show(0)
      },
      stop() {
        running = false
        clearTimeout(timer)
      },
    }
  }
  const flows = [...document.querySelectorAll('[data-flow]')].map(makeFlow)
  const flowOf = (sec) => flows.find((f) => sec.contains(f.phone))

  // ---- once-per-visit numbers in the page ------------------------------------------------------------------
  function arrive(sec) {
    for (const el of sec.querySelectorAll('[data-count]')) {
      const end = Number(el.dataset.count)
      if (end === 0) run(el, 100, 0, 0, 1400)
      else run(el, 0, end, 0, 1200)
    }
    for (const el of sec.querySelectorAll('[data-countdown]')) {
      const { places } = parse(el.dataset.countdown)
      run(el, 100, 0, places, 1500)
    }
  }

  // ---- every frame the page scrolls ------------------------------------------------------------------------
  let queued = false
  function frame() {
    queued = false
    const mid = vh / 2
    let active = sections[0]
    for (const s of sections) {
      const r = s.getBoundingClientRect()
      const near = r.top < vh * 0.75 && r.bottom > vh * 0.25
      if (r.top <= mid && r.bottom > mid) active = s
      if (near && !s.classList.contains('on')) {
        s.classList.add('on')
        arrive(s)
      }
      const f = flowOf(s)
      if (f && s !== hero) {
        if (near && !document.hidden && !reduce.matches) f.start()
        else f.stop()
      }
    }
    if (fx) root.dataset.theme = active.dataset.theme || 'light'

    // Hero
    const p = clamp(window.scrollY / vh)
    const heroUp = fx ? p < 0.45 : hero.getBoundingClientRect().bottom > 64
    root.dataset.nav = heroUp ? 'hero' : ''
    const heroFlow = flowOf(hero)
    if (heroFlow) {
      if (p < 0.95 && !document.hidden && !reduce.matches) heroFlow.start()
      else heroFlow.stop()
    }
    if (fx && heroBg && heroIn) {
      const s0 = 2 * Math.max(vw / pw, vh / ph)
      heroBg.style.setProperty('--s', String(s0 + (1 - s0) * p))
      heroBg.style.opacity = String(p < 0.6 ? 1 : clamp(1 - (p - 0.6) / 0.4))
      heroBg.style.visibility = p >= 1 ? 'hidden' : 'visible'
      const c = clamp(1 - p / 0.6)
      heroIn.style.opacity = String(c)
      heroIn.style.visibility = c <= 0 ? 'hidden' : 'visible'
      heroIn.style.transform = `translateY(${p * 30}px)`
    }

    // Portals: the phone's screen stays put; its window follows the slot that scrolls with the page.
    if (fx) {
      const top0 = (vh - ph) / 2
      const radius = pw * 0.15
      for (const o of slots) {
        const d = o.slot.getBoundingClientRect().top - top0
        // Out of reach the window is clipped shut (not visibility: the playing screen inside would show through).
        o.phone.style.clipPath =
          d >= ph || d <= -ph
            ? 'inset(100% 0 0 0)'
            : `inset(${Math.max(0, d)}px 0 ${Math.max(0, -d)}px 0 round ${radius}px)`
      }
    }

    // The verdict stack opens as its section settles.
    if (fan && fanSec) {
      let q = 1
      if (!reduce.matches) {
        q = fx
          ? clamp((0.5 * vh - fanSec.getBoundingClientRect().top) / (0.5 * vh))
          : clamp((0.95 * vh - fan.getBoundingClientRect().top) / (0.45 * vh))
      }
      fan.style.setProperty('--q', q.toFixed(3))
    }
  }
  const queue = () => {
    if (!queued) {
      queued = true
      requestAnimationFrame(frame)
    }
  }

  // Lets site.js glide to the demo from the live strip, through Lenis when it runs.
  window.salvioScrollTo = (el) => (lenis ? lenis.scrollTo(el) : el.scrollIntoView({ behavior: 'smooth' }))

  function setup() {
    measure()
    setFx(wide.matches && !reduce.matches)
    queue()
  }
  window.addEventListener('scroll', queue, { passive: true })
  window.addEventListener('resize', setup)
  wide.addEventListener('change', setup)
  reduce.addEventListener('change', setup)
  document.addEventListener('visibilitychange', queue)
  setup()
})()
