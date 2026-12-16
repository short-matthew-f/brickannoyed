import { radius, satellite } from './effects.js?v=1978280c55b7'
import { bossSprite, landscape } from './scenery.js?v=1978280c55b7'
import { worlds, pickups } from './worlds.js?v=1978280c55b7'
import { GUN, ROW, LIMIT } from './game.js?v=1978280c55b7'
import { icon } from './art.js?v=1978280c55b7'

const colors = [
  ['#47e6c0', '#a5ffe4', '#20a799', '#156379', '#11334a'],
  ['#53bcff', '#a5e9ff', '#3882ec', '#2943a0', '#172857'],
  ['#ffd351', '#fff4a2', '#f7942d', '#a54932', '#482244'],
  ['#ff6268', '#ffa591', '#e03659', '#902859', '#471438'],
  ['#c087ff', '#f1bcff', '#854be1', '#502293', '#2c1756'],
]
const symbols = {
  multi: ['00100', '01110', '00000', '11011', '11011'],
  blast: ['10101', '01110', '11111', '01110', '10101'],
  bomb: ['00101', '00010', '01110', '11111', '01110'],
  shield: ['11111', '11111', '11111', '01110', '00100'],
  ice: ['10101', '01110', '11111', '01110', '10101'],
  heal: ['00100', '00100', '11111', '00100', '00100'],
  armor: ['11111', '10001', '10101', '10001', '11111'],
  gold: ['01110', '10101', '10101', '10101', '01110'],
  boost: ['00111', '01110', '11111', '00110', '01100'],
  haste: ['11111', '01110', '00100', '01110', '11111'],
  nova: ['00000', '01010', '11111', '01010', '00000'],
  core: ['00100', '01010', '10101', '01010', '00100'],
}
export function mark(c, type, x, y, s, color) {
  c.fillStyle = color
  symbols[type].forEach((row, i) =>
    [...row].forEach((v, j) => {
      if (v === '1') c.fillRect(x + j * s, y + i * s, s, s)
    }),
  )
}
export function render(canvas) {
  const c = canvas.getContext('2d', { alpha: false })
  const particles = []
  const ship = icon('ship')
  const back = document.createElement('canvas')
  let sx, sy
  let theme
  function size(world) {
    theme = worlds[world]
    const density = Math.min(devicePixelRatio, 3)
    canvas.width = back.width = Math.round(canvas.clientWidth * density)
    canvas.height = back.height = Math.round(canvas.clientHeight * density)
    sx = canvas.width / 400
    sy = canvas.height / 500
    c.setTransform(sx, 0, 0, sy, 0, 0)
    const bg = back.getContext('2d')
    bg.scale(sx, sy)
    const grad = bg.createLinearGradient(0, 0, 0, 500)
    grad.addColorStop(0, '#0c0f28')
    grad.addColorStop(0.72, theme.field)
    grad.addColorStop(1, theme.sky)
    bg.fillStyle = grad
    bg.fillRect(0, 0, 400, 500)
    const scene = document.createElement('canvas')
    scene.width = 180
    scene.height = 225
    landscape(scene.getContext('2d'), 180, 225, theme, true)
    bg.imageSmoothingEnabled = false
    bg.globalAlpha = 0.29
    bg.drawImage(scene, 0, 0, 400, 500)
    bg.globalAlpha = 1
    for (let i = 0; i < 20; i++)
      for (let j = 0; j < 25; j++) {
        bg.fillStyle = '#29284c'
        bg.fillRect(i * 20 + 9, j * 20 + 9, 1.5, 1.5)
      }
    for (let i = 0; i < 80; i++) {
      const x = Math.random() * 400,
        y = Math.random() * 500
      bg.fillStyle = i < 10 ? '#555183' : '#343364'
      bg.fillRect(x, y, i < 10 ? 3 : 1, 1)
      if (i < 10) bg.fillRect(x + 1, y - 1, 1, 3)
    }
  }
  function rect(x, y, w, h, color) {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  function brick(b, offset) {
    const [face, light, dark, base, ink] = colors[b.tier - 1]
    const x = b.x - 23,
      y = b.y - 14 - offset
    rect(x + 2, y + 2, 42, 28, '#070920')
    rect(x, y + 2, 46, 24, base)
    rect(x + 2, y, 42, 28, base)
    rect(x, y + 2, 46, 21, dark)
    rect(x + 2, y, 42, 25, dark)
    rect(x + 2, y, 42, 22, light)
    rect(x, y + 2, 2, 18, light)
    rect(x + 2, y + 3, 42, 19, face)
    rect(x + 4, y + 4, 5, 2, light)
    rect(x + 10, y + 4, 2, 2, light)
    rect(x + 38, y + 18, 4, 2, dark)
    if (theme.id) rect(x + 2, y + 1, 42, 22, theme.accent + '29')
    if (b.flash > 0) rect(x + 2, y, 42, 24, '#ffffffaa')
    if (b.type) mark(c, b.type, x + 3, y + 8, 1.65, ink)
    c.fillStyle = ink
    c.font = (b.hp > 9999 ? 14 : b.hp > 999 ? 16 : b.hp > 99 ? 19 : 24) + 'px Jersey,monospace'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(b.hp, b.x + (b.type ? 4 : 0), y + 13, b.type ? 30 : 40)
  }
  function burst(b) {
    for (let i = 0; i < 9; i++)
      particles.push({
        x: b.x + Math.random() * 30 - 15,
        y: b.y,
        life: 0.22 + Math.random() * 0.2,
        vx: Math.random() * 180 - 90,
        vy: Math.random() * 180 - 115,
        color: colors[b.tier - 1][i % 3],
      })
  }
  function status(b, time, y) {
    const x = b.x - 20
    if (b.hot > time) {
      for (let i = 0; i < 6; i++) {
        const h = 3 + Math.floor(4 * (1 + Math.sin(time * 14 + i * 11)))
        rect(x + 7 * i, y - 11 - h, 4, h, '#ff643e')
        rect(x + 7 * i, y - 12 - h / 2, 3, h / 2, '#ffe562')
      }
    }
    if (b.cold > time) {
      rect(x - 3, y - 14, 46, 3, '#eaffff')
      for (let i = 0; i < 4; i++) rect(x + 12 * i, y + 12, 4, 4 + 3 * (i % 2), '#a7faff')
    }
    if (b.doses) for (let i = 0; i < b.doses; i++) rect(x + 5 * i, y + 7, 4, 4, '#91ff26')
    if (b.host) rect(x + 32, y - 9, 6, 6, '#e3fe78')
    if (b.fuse) rect(x + 30, y - 13, 10, 5, '#ff254d')
    if (b.charge) rect(x, y + 10, 8 * b.charge, 3, '#98fbff')
  }
  function effects(run) {
    for (const well of run.wells) {
      c.beginPath()
      c.arc(well.x, well.y, 17, 0, Math.PI * 2)
      c.fillStyle = '#090422'
      c.fill()
      for (let i = 0; i < 30; i++) {
        const angle = i * 2.4 + run.elapsed * 4
        const r = 12 + i * 0.8
        rect(
          well.x + r * Math.cos(angle),
          well.y + r * Math.sin(angle) * 0.7,
          4,
          3,
          i % 3 ? '#bd7bff' : '#61dcff',
        )
      }
    }
    for (const trail of run.trails) {
      c.globalAlpha = Math.max(0, trail.until - run.elapsed) * 1.4
      rect(trail.x - 3, trail.y - 3, 6, 6, '#ff94e3')
    }
    c.globalAlpha = 1
    for (const f of run.fx) {
      const segments = f.color === '#9ffbff' ? 8 : 3
      c.beginPath()
      c.moveTo(f.x, f.y)
      for (let i = 1; i < segments; i++) {
        const jitter = Math.sin(i * 4.5 + f.until * 60) * (segments === 8 ? 7 : 2)
        c.lineTo(f.x + ((f.x2 - f.x) * i) / segments + jitter, f.y + ((f.y2 - f.y) * i) / segments - jitter)
      }
      c.lineTo(f.x2, f.y2)
      c.lineWidth = segments === 8 ? 3 : 2
      c.strokeStyle = f.color
      c.stroke()
      c.lineWidth = 1
      c.strokeStyle = '#fff9ef'
      c.stroke()
    }
  }
  function draw(run, ready, dt = 0) {
    c.drawImage(back, 0, 0, 400, 500)
    const drop = ROW * (run.slide / 0.14) ** 2
    for (const b of run.bricks) {
      const offset = b.stayed ? 0 : drop
      brick(b, offset)
      status(b, run.elapsed, b.y - offset)
    }
    if (run.boss) {
      const b = run.boss
      c.save()
      c.translate(Math.round(b.x) - 50, Math.round(b.y) - 27)
      bossSprite(c, theme, b.flash > 0.05)
      c.restore()
      status(b, run.elapsed, b.y + 16)
      rect(15, 6, 370, 7, '#07081d')
      rect(16, 7, 368 * Math.max(0, b.hp / b.max), 5, theme.accent)
      c.fillStyle = '#fff6da'
      c.font = '16px Jersey,monospace'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText(theme.boss.toUpperCase() + '   ' + Math.max(0, b.hp) + ' HP', 200, 23)
    }
    for (let x = 13; x < 390; x += 16) rect(x, LIMIT, 7, 2, '#ff5b73')
    for (let i = 0; i < 5; i++) {
      rect(i * 2, LIMIT - 5 + i, 2, 12 - i * 2, '#ff5b73')
      rect(398 - i * 2, LIMIT - 5 + i, 2, 12 - i * 2, '#ff5b73')
    }
    const dx = Math.sin(run.angle),
      dy = -Math.cos(run.angle)
    for (let d = 35; d < 530; d += ready ? 15 : 13) {
      const x = 200 + dx * d,
        y = GUN + dy * d
      if (
        x < 3 ||
        x > 397 ||
        y < 3 ||
        (run.boss && Math.abs(run.boss.x - x) < 57 && Math.abs(run.boss.y - y) < 34) ||
        run.bricks.some((b) => Math.abs(x - b.x) < 27 && Math.abs(y - b.y) < 18)
      )
        break
      const r = ready ? 2.4 : 1.5
      rect(x - r, y - r, r * 2, r * 2, ready ? '#e4efff' : '#818acd')
    }
    effects(run)
    for (const p of run.balls) {
      if (run.skills.moon && !p.small) {
        const m = satellite(run, p)
        rect(m.x - 3, m.y - 3, 6, 6, '#d4a6ff')
        rect(m.x - 2, m.y - 2, 3, 3, '#fffede')
      }
      const r = radius(run, p)
      for (let i = run.balls.length > 140 ? 1 : 3; i >= 0; i--) {
        const s = r * (1 - i * 0.2)
        c.fillStyle =
          p.tint ||
          (p.critical ? '#ffdc61' : run.save.ball === 0 ? '#e4faff' : worlds[run.save.ball].accent)
        c.globalAlpha = i ? 0.48 - i * 0.11 : 1
        c.beginPath()
        c.ellipse(p.x - i * p.vx * 0.015, p.y - i * p.vy * 0.015, s, (s * sx) / sy, 0, 0, Math.PI * 2)
        c.fill()
      }
    }
    c.globalAlpha = 1
    for (const { type, x, y } of run.drops) {
      const [, , color, symbol] = pickups[type]
      const a = Math.round(x),
        b = Math.round(y)
      rect(a - 13, b - 10, 26, 20, '#07071b')
      rect(a - 10, b - 13, 20, 26, '#07071b')
      rect(a - 11, b - 8, 22, 16, color)
      rect(a - 8, b - 11, 16, 22, color)
      rect(a - 8, b - 10, 16, 2, 'white')
      rect(a - 8, b - 7, 16, 15, '#161633')
      mark(c, symbol, a - 5, b - 5, 2, color)
      rect(a - 3, b + 14, 6, 2, color)
      rect(a - 1, b + 16, 2, 2, color)
    }
    let bottom = 0
    for (const [key, [label, , color]] of Object.entries(pickups))
      if (run[key] > 0) {
        c.fillStyle = color
        c.font = '14px Jersey,monospace'
        c.textBaseline = 'middle'
        c.textAlign = 'left'
        c.fillText(label + ' ' + Math.ceil(run[key]) + 's', bottom >= 3 ? 310 : 10, 449 + (bottom % 3) * 17)
        bottom++
      }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]
      p.life -= dt
      if (p.life <= 0) {
        particles.splice(i, 1)
        continue
      }
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.vy += 350 * dt
      c.globalAlpha = Math.min(1, p.life * 6)
      rect(p.x, p.y, 4, 4, p.color)
    }
    c.globalAlpha = 1
    c.save()
    c.translate(200, GUN + run.kick * 40)
    c.scale(1, sx / sy)
    c.rotate(Math.atan2(dx * sx, -dy * sy))
    c.imageSmoothingEnabled = false
    c.drawImage(ship, -31.25, -22, 62.5, 47.5)
    c.restore()
  }
  return { size, draw, burst }
}
