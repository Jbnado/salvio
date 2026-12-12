// Scroll motion after cash.app. Without JS, or with reduced motion, everything is simply shown.
;(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const reveals = document.querySelectorAll('[data-reveal]')
  if (reduce || !('IntersectionObserver' in window)) {
    for (const el of reveals) el.classList.add('in')
    return
  }

  // Count numbers up and type amounts in the first time their block arrives.
  function play(el) {
    for (const n of el.querySelectorAll('[data-count]')) {
      const end = Number(n.dataset.count)
      const t0 = performance.now()
      const tick = (now) => {
        const k = Math.min(1, (now - t0) / 1200)
        n.textContent = String(Math.round(end * (1 - Math.pow(1 - k, 3))))
        if (k < 1) requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    }
    for (const n of el.querySelectorAll('[data-type]')) {
      const full = n.dataset.type
      let i = 1
      n.textContent = full.slice(0, i)
      const id = setInterval(() => {
        n.textContent = full.slice(0, ++i)
        if (i >= full.length) clearInterval(id)
      }, 260)
    }
  }

  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue
        e.target.classList.add('in')
        play(e.target)
        io.unobserve(e.target)
      }
    },
    { threshold: 0.2, rootMargin: '0px 0px -8% 0px' },
  )
  for (const el of reveals) io.observe(el)

  // Hero: the violet field shrinks onto the phone while the words fade and the phone's screen scrolls.
  const hero = document.querySelector('.hero-portal')
  const bg = hero?.querySelector('.portal-bg')
  const phone = hero?.querySelector('.hero-phone')
  const fades = hero ? hero.querySelectorAll('.hero-fade') : []
  const inner = hero?.querySelector('.screen-scroll')
  const wide = window.matchMedia('(min-width: 961px)')
  if (!hero || !bg || !phone) return

  let queued = false
  function frame() {
    queued = false
    if (!wide.matches) return
    const travel = hero.offsetHeight - window.innerHeight
    const p = Math.min(1, Math.max(0, -hero.getBoundingClientRect().top / Math.max(1, travel)))
    const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2
    const box = bg.getBoundingClientRect()
    const r = phone.getBoundingClientRect()
    const top = (r.top - box.top) * e
    const left = (r.left - box.left) * e
    const right = (box.right - r.right) * e
    const bottom = (box.bottom - r.bottom) * e
    bg.style.clipPath = `inset(${top}px ${right}px ${bottom}px ${left}px round ${50 * e}px)`
    for (const f of fades) {
      f.style.opacity = String(Math.max(0, 1 - p * 3.5))
      f.style.transform = `translateY(${-p * 60}px)`
    }
    if (inner) inner.style.transform = `translateY(${-p * 220}px)`
  }
  const queue = () => {
    if (!queued) {
      queued = true
      requestAnimationFrame(frame)
    }
  }
  window.addEventListener('scroll', queue, { passive: true })
  window.addEventListener('resize', queue)
  frame()
})()
