// Fixed-size arena. The renderer maps it onto the available viewport.
export const WIDTH = 400,
  HEIGHT = 500,
  GUN = 463,
  LIMIT = 431,
  ROW = 32
export const STEP = 1 / 120
export const upgrades = [
  ['Power', 'Damage per ball', 12, 1.31, 32, (n) => n + 1],
  ['Rapid fire', 'Volleys per second', 30, 1.34, 16, (n) => (3 + n * 0.5).toFixed(1)],
  ['Multishot', 'Balls per volley', 160, 4.6, 5, (n) => n + 1],
  ['Critical hit', 'Chance of triple damage', 55, 1.32, 15, (n) => n * 4 + '%'],
  ['Blast', 'Damage to nearby bricks', 120, 1.53, 10, (n) => n * 4 + '%'],
  ['Bounty', 'Extra coins per brick', 40, 1.39, 12, (n) => '+' + n * 10 + '%'],
]
export const specials = [
  [3, 'bomb', 'Bomb', 'Blasts nearby bricks'],
  [5, 'shield', 'Shield', 'Blocks the first hit'],
  [8, 'ice', 'Freeze', 'Delays the next drop'],
  [11, 'heal', 'Regen', 'Repairs on each drop'],
  [15, 'armor', 'Armor', 'Takes half damage'],
  [19, 'gold', 'Treasure', 'Pays ten times the coins'],
  [24, 'boost', 'Overdrive', 'Doubles your fire rate briefly'],
  [30, 'core', 'Core', 'Heals nearby bricks on drops'],
  [38, 'haste', 'Haste', 'Speeds up drops by 25% while alive'],
  [50, 'nova', 'Nova', 'Blasts its whole row'],
]
export const cost = (i, n) =>
  n >= upgrades[i][4] ? Infinity : Math.round(upgrades[i][2] * upgrades[i][3] ** n)
export const checkpoint = (best) => Math.max(1, Math.floor((best - 2) / 5) * 5 + 1)
export const fresh = () => ({ coins: 0, best: 0, levels: upgrades.map(() => 0), sound: true })
export function buy(save, i) {
  const price = cost(i, save.levels[i])
  if (save.coins < price) return false
  save.coins -= price
  save.levels[i]++
  return true
}

export const elevation = (x, y) =>
  Math.max(-1.26, Math.min(1.26, Math.atan2(x - 200, Math.max(18, GUN - y))))
export const interval = (wave) => 2.8 + 1.6 * Math.exp((1 - wave) / 14)
const layout = ['44444444', '33.33.33', '22222222', '.11..11.', '1..11..1']
export class Run {
  constructor(save, start = 1, event = () => {}, random = Math.random) {
    this.save = save
    this.event = event
    this.random = random
    this.wave = start
    this.earned = this.broken = this.rows = this.elapsed = this.firing = 0
    this.freeze = this.boost = this.slide = this.kick = 0
    this.untilDrop = interval(start)
    this.angle = 0.235
    this.bricks = []
    this.balls = []
    this.over = false
    for (let i = 0; i < 5; i++) this.row(i, start === 1 ? layout[i] : null)
  }
  row(r, pattern) {
    const w = this.wave,
      rand = this.random
    const types = specials.filter(([unlock]) => w >= unlock)
    const forced = types.find(([unlock]) => unlock === w && this.rows % 4 === 0 && r === 0)
    const specialCol = forced ? Math.floor(rand() * 8) : -1
    const scale = 1 + (w - 1) * 1.1 + (w - 1) ** 2 * 0.22 + (w - 1) ** 3 * 0.014
    const gap = Math.floor(rand() * 8)
    for (let i = 0; i < 8; i++) {
      if (pattern ? pattern[i] === '.' : i !== specialCol && (i === gap || rand() < 0.16)) continue
      const type =
        i === specialCol
          ? forced[1]
          : types.length && rand() < Math.min(0.32, 0.08 + types.length * 0.035)
            ? types[Math.floor(rand() * types.length)][1]
            : ''
      const tier = pattern ? +pattern[i] : 1 + Math.floor(rand() * Math.min(5, w + 2))
      const max = pattern ? tier : Math.ceil(scale * tier * (type === 'core' ? 1.7 : 1))
      this.bricks.push({ x: 25 + i * 50, y: 26 + ROW * r, hp: max, max, tier, type, flash: 0 })
    }
  }
  drop() {
    this.rows++
    this.slide = 0.14
    this.balls = this.balls.filter(
      (p) =>
        !this.bricks.some((b) => Math.abs(p.x - b.x) < 28 && Math.abs(p.y - b.y - ROW) < 18.5) && p.y > 46,
    )
    for (const b of this.bricks) {
      b.y += ROW
      if (b.type === 'heal') b.hp = Math.min(b.max, b.hp + Math.ceil(b.max * 0.2))
      if (b.y + 14 >= LIMIT) this.over = true
    }
    if (this.over) {
      this.save.coins += this.earned
      this.event('end')
      return
    }
    for (const b of this.bricks)
      if (b.type === 'core') {
        for (const a of this.bricks)
          if (a !== b && nearby(a, b)) a.hp = Math.min(a.max, a.hp + Math.ceil(a.max * 0.15))
      }
    if (this.rows % 4 === 0) {
      this.wave++
      this.event('wave')
    }
    this.row(0)
    this.untilDrop = interval(this.wave)
    this.event('drop')
  }
  hit(b, damage, direct = false) {
    if (b.hp <= 0) return
    b.flash = 0.075
    if (b.type === 'shield') {
      b.type = ''
      this.event('shield', b)
      return
    }
    if (b.type === 'armor') damage = Math.ceil(damage / 2)
    b.hp -= damage
    const dead = b.hp <= 0
    if (dead) {
      this.broken++
      const value = (1 + Math.floor((this.wave - 1) / 4)) * (b.type === 'gold' ? 10 : 1)
      const extra = (value * this.save.levels[5]) / 10
      this.earned += value + Math.floor(extra) + (this.random() < extra % 1 ? 1 : 0)
      if (b.type === 'ice') this.freeze = 2.5
      if (b.type === 'boost') this.boost = 5
      this.event('break', b)
      if (b.type === 'nova') for (const a of this.bricks) if (a.y === b.y && a !== b) this.hit(a, a.max * 2)
    } else if (direct) this.event('hit', b)
    const splash = direct ? Math.ceil(damage * this.save.levels[4] * 0.04) : 0
    if (splash || (dead && b.type === 'bomb')) {
      for (const a of this.bricks)
        if (a !== b && nearby(a, b)) {
          this.hit(a, dead && b.type === 'bomb' ? a.max * 2 : splash)
        }
    }
  }
  fire() {
    const [power, , multi, crit] = this.save.levels
    for (let i = 0; i <= multi; i++) {
      const angle = this.angle + (i - multi / 2) * 0.065
      const dx = Math.sin(angle),
        dy = -Math.cos(angle)
      const critical = this.random() < crit * 0.04
      this.balls.push({
        x: 200 + dx * 25,
        y: GUN + dy * 25,
        vx: dx * 400,
        vy: dy * 400,
        life: 5,
        damage: (1 + power) * (critical ? 3 : 1),
        critical,
      })
    }
    this.kick = 0.085
    this.event('fire')
  }
  tick(dt) {
    if (this.over) return
    this.elapsed += dt
    this.save.best = Math.max(this.save.best, this.wave)
    this.slide = Math.max(0, this.slide - dt)
    this.kick = Math.max(0, this.kick - dt)
    this.boost = Math.max(0, this.boost - dt)
    if (this.freeze > 0) this.freeze -= dt
    else this.untilDrop -= dt * (this.bricks.some((b) => b.type === 'haste') ? 1.25 : 1)
    if (this.untilDrop <= 0) this.drop()
    if (this.over) return
    this.firing -= dt * (this.boost > 0 ? 2 : 1)
    if (this.firing <= 0) {
      this.fire()
      this.firing += 1 / (3 + this.save.levels[1] * 0.5)
    }
    for (const b of this.bricks) b.flash = Math.max(0, b.flash - dt)
    for (const p of this.balls) {
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.life -= dt
      if (p.x < 5 || p.x > 395) {
        p.x = p.x < 5 ? 5 : 395
        p.vx *= -1
      }
      if (p.y < 5) {
        p.y = 5
        p.vy = Math.abs(p.vy)
      }
      for (const b of this.bricks) {
        const dx = p.x - b.x,
          dy = p.y - b.y
        if (b.hp <= 0 || Math.abs(dx) > 28 || Math.abs(dy) > 18.5) continue
        // Resolve the shallowest overlap, including when a row lands on a ball.
        if (28 - Math.abs(dx) < 18.5 - Math.abs(dy)) {
          const sign = dx < 0 ? -1 : 1
          if (p.vx * sign >= 0) continue
          p.vx = sign * Math.abs(p.vx)
          p.x = b.x + sign * 28
        } else {
          const sign = dy < 0 ? -1 : 1
          if (p.vy * sign >= 0) continue
          p.vy = sign * Math.abs(p.vy)
          p.y = b.y + sign * 18.5
        }
        this.hit(b, p.damage, true)
        break
      }
    }
    this.balls = this.balls.filter((p) => p.y < HEIGHT && p.life > 0)
    this.bricks = this.bricks.filter((b) => b.hp > 0)
  }
}
const nearby = (a, b) => Math.abs(a.x - b.x) <= 50 && Math.abs(a.y - b.y) <= ROW
