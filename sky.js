import { landscape } from './scenery.js?v=d460ddb69cc6'
// Draw at a low resolution so every silhouette shares the same pixel grid.
export function paintSky(canvas, frameWidth, theme) {
  const scale = Math.max(1.5, Math.round(window.innerHeight / 345))
  const w = (canvas.width = Math.ceil(canvas.clientWidth / scale))
  const h = (canvas.height = Math.ceil(canvas.clientHeight / scale))
  const c = canvas.getContext('2d')
  let seed = 925
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  function box(x, y, a, b, color) {
    c.fillStyle = color
    c.fillRect(Math.round(x), Math.round(y), Math.round(a), Math.round(b))
  }
  const sky = c.createLinearGradient(0, 0, 0, h)
  for (const [stop, color] of theme.id
    ? [
        [0, '#0c0d26'],
        [0.5, theme.field],
        [0.7, theme.sky],
        [0.9, theme.accent],
      ]
    : [
        [0, '#0c0d26'],
        [0.28, '#181740'],
        [0.52, '#302364'],
        [0.7, '#613578'],
        [0.81, '#b85286'],
        [0.9, '#ff966c'],
        [1, '#ffcc94'],
      ])
    sky.addColorStop(stop, color)
  box(0, 0, w, h, sky)
  const margin = (w - frameWidth / scale) / 2
  const unit = Math.min(h / 340, margin / 110)
  function star(x, y, size, color) {
    box(x - size, y, 1 + size * 2, 1, color)
    box(x, y - size, 1, 1 + size * 2, color)
    if (size > 1) box(x, y, 1, 1, '#fffcd3')
  }
  for (let i = 0; i < (w * h) / 160; i++) {
    const x = rnd() * w,
      y = rnd() * h * 0.79
    star(
      x,
      y,
      rnd() > 0.965 ? 1 : 0,
      ['#575397', '#413976', '#7876bd', '#413e79', '#b9adeb', '#484177'][i % 6],
    )
  }
  if (theme.id) {
    landscape(c, w, h, theme)
    return
  }
  if (unit > 0.3) {
    for (const [x, y] of [
      [margin * 0.26, 0.13],
      [margin * 0.72, 0.46],
      [w - margin * 0.62, 0.18],
      [w - margin * 0.25, 0.51],
    ])
      star(x, h * y, 2, '#ffcc95')
    for (const [x, y, n] of [
      [w - margin * 0.73, 0.31, 17],
      [margin * 0.29, 0.51, 10],
      [w - margin * 0.21, 0.1, 9],
    ]) {
      for (let i = 0; i < n; i++)
        box(x + i, y * h - i * 0.56, 2, 1, 'rgba(162,159,255,' + (1 - i / n) * 0.75 + ')')
      star(x, h * y, 1, '#ffe6ca')
    }
    planet(margin * 0.47, h * 0.295, 21 * unit, true)
    planet(w - margin * 0.39, h * 0.415, 10 * unit, false)
  }
  function planet(cx, cy, r, ring) {
    const colors = ring
      ? ['#ffdea1', '#ffb07c', '#ff876b', '#e96070', '#bf486e', '#873a6d', '#532d69']
      : ['#b7effc', '#86c5fa', '#6e96e8', '#5866d1', '#594ab2', '#413681', '#312860']
    for (let y = -Math.ceil(r); y <= r; y++)
      for (let x = -Math.ceil(r); x <= r; x++) {
        const d = Math.hypot(x, y) / r
        const a = (x * 0.94 - y * 0.34) / r,
          b = (y * 0.94 + x * 0.34) / r
        const radius = Math.hypot(a, b * 4.9)
        const shade = Math.hypot(x / r + 0.36, y / r + 0.48)
        const stripe = ring
          ? Math.sin(b * 16) + Math.cos(b * 31) * 0.45
          : Math.cos(a * 14) * Math.sin(b * 14)
        let v = Math.floor(0.6 + shade ** 1.7 * 3.1 + stripe * 0.64)
        if (d > 0.93 && x + y < 0) v = 0
        if (ring && b > 0 && radius > 1.3 && radius < 2.05) v += 1
        if (d <= 1) box(cx + x, cy + y, 1, 1, colors[Math.min(6, Math.max(0, v))])
      }
    if (!ring) return
    for (let y = -Math.ceil(r); y <= r; y++)
      for (let x = -Math.ceil(2 * r); x < 2 * r; x++) {
        const a = (x * 0.94 - y * 0.34) / r,
          b = (y * 0.94 + x * 0.34) / r
        const radius = Math.hypot(a, b * 4.9)
        if (b < 0 && Math.hypot(x, y) < r) continue
        if (radius > 1.22 && radius < 1.84 && (radius < 1.66 || radius > 1.74)) {
          box(
            cx + x,
            cy + y,
            1,
            1,
            radius > 1.68 ? '#d96588' : b < 0 ? '#be6089' : radius > 1.51 ? '#ff946f' : '#ffdb99',
          )
        }
      }
  }
  for (let i = 0; i < w / 11; i++) {
    const x = rnd() * w,
      y = (0.55 + rnd() * 0.3) * h
    const color = y < h * 0.69 ? '#8e53ac42' : '#f68cb946'
    const n = 4 + rnd() * 30
    box(x, y, n, 1, color)
    box(x + n * 0.3, y - 2, n * 0.55, 2, color)
    box(x + n * 0.5, y - 3, n * 0.2, 1, color)
    box(x + n + 2, y, 3, 1, color)
  }
  // Ridgelines, with short lit facets on their eastern slopes.
  function ridge(base, amp, step, fill, light) {
    let y0 = base
    let rough = 0
    for (let i = -step; i < w; i += step) {
      const y1 = base - amp * rnd()
      for (let j = 0; j < step; j++) {
        rough = rough * 0.79 + (rnd() - 0.5) * 2.8
        const y = Math.round(y0 + ((y1 - y0) * j) / step + rough)
        box(i + j, y, 1, h - y, fill)
        if (y1 > y0) box(i + j, y, 1, Math.max(0, (y1 - y0) * 0.42 - j * 0.35 + rough * 2), light)
      }
      y0 = y1
    }
  }
  ridge(h * 0.86, h * 0.18, Math.ceil(h * 0.1), '#593372', '#934984')
  ridge(h * 0.91, h * 0.17, Math.ceil(h * 0.12), '#33245d', '#503070')
  function tree(x, b, n, color) {
    box(x - 1, b - n * 0.78, 2, n * 0.8, color)
    for (let j = 0; j < n * 0.9; j++) {
      const reach = Math.floor(j * (0.09 + rnd() * 0.16) * (1 - (j % (n * 0.17)) / (n * 0.55)))
      box(x - reach, b - n + j, reach * 2 + 1, 1, color)
    }
  }
  for (const [base, max, color] of [
    [0.95, 0.11, '#20194a'],
    [1, 0.18, '#100f2c'],
  ]) {
    for (let x = 0; x < w; x++) {
      const b = h * (base - 0.036 * Math.sin(x * 0.054) - 0.055 * Math.abs((2 * x) / w - 1))
      box(x, b, 1, h, color)
      if (rnd() < 0.25) tree(x, b + 3, h * max * (0.25 + 0.75 * rnd()), color)
    }
  }
}
