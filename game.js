import { offer, startingSkills, ids } from './abilities.js?v=0ddd7d5775e2'
import {
  MAX_BALLS,
  onBreak,
  tickEffects,
  bounce,
  radius,
  impact,
  guideBall,
} from './effects.js?v=0ddd7d5775e2'
import { worlds, worldOf, firstWave, research, pickups } from './worlds.js?v=0ddd7d5775e2'
// Fixed-size arena. The renderer maps it onto the available viewport.
export const WIDTH = 400,
  HEIGHT = 500,
  GUN = 463,
  LIMIT = 431,
  ROW = 32
export const STEP = 1 / 120
export const CHAIN_TIME = 1.8
export const STARFALL = 6
export const upgrades = [
  ['Power', 'Damage per ball', 12, 1.31, 32, (n) => n + 1],
  ['Rapid fire', 'Volleys per second', 30, 1.34, 16, (n) => (3 + n * 0.5).toFixed(1)],
  ['Multishot', 'Balls per volley', 160, 4.6, 5, (n) => n + 1],
  ['Critical hit', 'Chance of triple damage', 55, 1.32, 15, (n) => n * 4 + '%'],
  ['Blast', 'Damage to nearby bricks', 120, 1.53, 10, (n) => n * 4 + '%'],
  ['Bounty', 'Extra coins per brick', 40, 1.39, 12, (n) => '+' + n * 10 + '%'],
  ...research,
]
export const specials = [
  [3, 'bomb', 'Bomb', 'Blasts nearby bricks'],
  [5, 'shield', 'Shield', 'Blocks the first hit'],
  [8, 'ice', 'Freeze', 'Delays the next drop'],
  [11, 'heal', 'Regen', 'Repairs on each drop'],
  [15, 'armor', 'Armor', 'Takes half damage'],
  [19, 'gold', 'Treasure', 'Pays ten times the coins'],
  [23, 'boost', 'Overdrive', 'Doubles your fire rate briefly'],
  [29, 'core', 'Core', 'Heals nearby bricks on drops'],
  [38, 'haste', 'Haste', 'Speeds up drops by 25% while alive'],
  [50, 'nova', 'Nova', 'Blasts its whole row'],
]
export const cost = (i, n) =>
  n >= upgrades[i][4]
    ? Infinity
    : Math.round(
        upgrades[i][2] *
          upgrades[i][3] ** n *
          (i === 0 ? 1 + Math.min(0.8, n * 0.08) : i < 6 ? 1 + Math.min(0.8, n * 0.14) : 1.45),
      )
export const fresh = () => ({
  cores: 0,
  ranks: {},
  equipped: [],
  coins: 0,
  best: 0,
  levels: upgrades.map(() => 0),
  sound: true,
  cleared: 0,
  stage: 0,
  ball: 0,
})
export function migrate(data) {
  if (!data) return fresh()
  const save = { ...fresh(), ...data }
  save.levels = upgrades.map((_, i) => data.levels?.[i] ?? 0)
  if (data.cleared === undefined) {
    // Grandfather old wave records into the equivalent region.
    save.cleared = save.stage = Math.min(9, worldOf(Math.max(1, save.best)))
    if (save.current) {
      save.current.world = worldOf(save.current.wave)
      save.current.endless = save.current.wave > 60
      save.stage = save.current.world
    }
  }
  if (data.cores === undefined) {
    save.cores = save.cleared * 3
    save.equipped = ids.slice(0, Math.min(2, save.cleared * 2))
  }
  return save
}
export const available = (save, i) => i < 6 || Math.floor((i - 6) / 2) <= save.cleared
export function buy(save, i) {
  const price = cost(i, save.levels[i])
  if (!available(save, i) || save.coins < price) return false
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
    this.skills = startingSkills(save)
    this.picks = []
    this.offer = null
    this.pulses = this.hits = this.launched = this.lastId = 0
    this.chain = this.bestChain = this.chainTime = this.clears = 0
    this.stars = []
    this.fx = []
    this.echoes = []
    this.wells = []
    this.trails = []
    this.world = worldOf(start)
    this.endless = start > 60
    this.wave = start
    this.boss = null
    this.drops = []
    this.bossClock = 0
    this.power = this.split = this.riches = this.cooldown = 0
    this.won = false
    this.earned = this.broken = this.rows = this.elapsed = this.firing = 0
    this.freeze = this.boost = this.slide = this.kick = 0
    this.untilDrop = this.delay
    this.angle = 0.235
    this.bricks = []
    this.balls = []
    this.over = false
    for (let i = 0; i < 5; i++) this.row(i, start === 1 ? layout[i] : null)
  }
  get delay() {
    return interval(this.wave) + this.save.levels[25] * 0.15
  }
  get count() {
    const l = this.save.levels
    const extra =
      (this.skills.volley || 0) +
      (this.skills.breeder ? Math.min(5, Math.floor((this.broken - this.breederStart) / 20)) : 0)
    return Math.min(
      24,
      extra + 1 + l[2] + l[16] + l[22] + (this.save.ball === 8 ? 2 : 0) + (this.split > 0 ? 2 : 0),
    )
  }
  get damage() {
    const { levels: l, ball } = this.save
    return Math.ceil(
      (1 + (this.skills.heavy || 0) * 0.2) *
        Math.round(
          (1 + l[0]) * (1 + l[10] * 0.06 + l[24] * 0.1) * (ball === 2 ? 1.4 : ball === 9 ? 2 : 1),
        ) *
        (this.power > 0 ? 2 : 1),
    )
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
      // If all seven previous slots rolled gaps, fill the last slot on an empty board.
      if (
        pattern
          ? pattern[i] === '.'
          : i !== specialCol && (i < 7 || this.bricks.length) && (i === gap || rand() < 0.16)
      )
        continue
      const type =
        i === specialCol
          ? forced[1]
          : types.length && rand() < Math.min(0.32, 0.08 + types.length * 0.035)
            ? types[Math.floor(rand() * types.length)][1]
            : ''
      const tier = pattern ? +pattern[i] : 1 + Math.floor(rand() * Math.min(5, w + 2))
      const max = pattern
        ? tier
        : Math.ceil(
            scale *
              (1 + this.world * 0.75) *
              (1 + this.world ** 2 * 0.046) *
              (this.world === 8 ? 0.8 : this.world === 6 ? 0.9 : 1) *
              tier *
              (type === 'core' ? 1.7 : 1),
          )
      if (this.skills.chill || this.skills.shatter || this.skills.zero) {
        if (this.bricks.some((b) => b.x === 25 + i * 50 && b.y === 26 + r * ROW)) continue
      }
      this.bricks.push({
        id: ++this.lastId,
        x: 25 + i * 50,
        y: 26 + ROW * r,
        hp: max,
        max,
        tier,
        type,
        flash: 0,
      })
    }
  }
  advanceClear() {
    this.clears++
    const bonus = this.world + 1
    this.earned += bonus
    this.event('clear', bonus)
    this.drop()
  }
  drop() {
    if (this.over || this.boss || this.offer) return
    this.rows++
    this.slide = 0.14
    this.balls = this.balls.filter(
      (p) =>
        !this.bricks.some((b) => Math.abs(p.x - b.x) < 28 && Math.abs(p.y - b.y - ROW) < 18.5) && p.y > 46,
    )
    // Advance the lowest brick first. Stacked bricks wait behind frozen ones.
    const blocked = new Set()
    const falling = [...this.bricks].sort((a, b) => b.y - a.y)
    for (const b of falling) {
      b.stayed = false
      if (blocked.has(b.x + ',' + (b.y + ROW)) || (b.cold > this.elapsed && !b.skipped)) {
        b.skipped = true
        b.stayed = true
        blocked.add(b.x + ',' + b.y)
        continue
      }
      b.y += ROW
      if (b.type === 'heal')
        b.hp = Math.min(b.max, b.hp + Math.ceil(b.max * 0.2 * (1 - this.save.levels[19] * 0.25)))
    }
    for (const b of this.bricks) {
      if (b.hp <= 0 || b.y + 14 < LIMIT) continue
      if (this.skills.insurance && !this.insured) {
        this.insured = true
        b.hp = 0
        this.event('break', b)
      } else if (this.skills.wind && !this.rescued) {
        this.rescued = true
        for (const a of this.bricks) a.y -= ROW * 3
        this.event('rescue')
        break
      } else {
        this.finish(false)
        return
      }
    }
    this.bricks = this.bricks.filter((b) => b.hp > 0 && b.y >= 26)

    for (const b of this.bricks)
      if (b.type === 'core') {
        for (const a of this.bricks)
          if (a !== b && nearby(a, b))
            a.hp = Math.min(a.max, a.hp + Math.ceil(a.max * 0.15 * (1 - this.save.levels[19] * 0.25)))
      }
    if (this.rows % 4 === 0) {
      if (!this.endless && this.wave >= firstWave(this.world) + 4) {
        this.startBoss()
        offer(this)
        return
      }
      this.wave++
      this.event('wave')
    }
    this.row(0)
    this.untilDrop = this.delay
    if (this.rows % 8 === 4) offer(this)
    this.event('drop')
  }
  finish(won) {
    if (this.over) return
    this.over = true
    this.won = won
    if (won) {
      this.coreReward = this.world === this.save.cleared ? 3 : 1
      this.save.cores += this.coreReward
      this.earned += 45 * (this.world + 1)
      if (this.world === this.save.cleared) {
        this.save.cleared++
        this.unlocked = true
        if (this.save.cleared === 1 && !this.save.equipped.length) this.save.equipped = ids.slice(0, 2)
        this.save.stage = this.save.cleared
        this.save.ball = Math.min(9, this.save.cleared)
      }
    }
    this.save.coins += this.earned
    this.event(won ? 'win' : 'end')
  }
  startBoss() {
    this.wave = firstWave(this.world) + 5
    this.save.best = Math.max(this.wave, this.save.best)
    this.balls = []
    this.echoes = []
    this.trails = []
    this.wells = []
    this.bricks = []
    this.slide = 0
    const max = Math.round(worlds[this.world].hp * (1 + this.world * 0.6))
    this.boss = { x: 200, y: 57, hp: max, max, flash: 0, tier: 4 }
    this.guardTime = 4
    this.event('boss')
  }
  moveBoss(dt) {
    const b = this.boss,
      w = this.world
    const before = this.bossClock
    this.bossClock += dt
    if (Math.floor(before / 2) !== Math.floor(this.bossClock / 2)) {
      const core = this.bricks.some((g) => g.type === 'core')
      for (const g of this.bricks)
        if (g.type === 'heal' || (core && g.type !== 'core'))
          g.hp = Math.min(g.max, g.hp + Math.ceil(g.max * 0.2 * (1 - this.save.levels[19] * 0.25)))
    }
    this.guardTime -= dt
    const phase = this.bossClock * (0.63 + w * 0.045)
    const sweep = Math.sin(phase)
    const motion = [
      sweep,
      Math.asin(sweep) * 0.76,
      sweep ** 3,
      Math.sin(phase + 0.65 * Math.sin(phase * 2)),
      sweep * 0.7 + Math.sin(phase * 3) * 0.33,
      Math.tanh(sweep * 2),
      Math.sin(phase * 0.7) * 0.75 + Math.sin(phase * 3) * 0.25,
      Math.asin(sweep) * 0.7,
      Math.sin(phase + Math.sin(phase)),
      sweep * 0.76 + Math.sin(phase * 4) * 0.24,
    ]
    b.x = 200 + motion[w] * 106
    b.y = 57 + this.bossClock * (10 + w * 0.18)
    b.flash = Math.max(0, b.flash - dt)
    if (b.y + 29 >= LIMIT && this.skills.wind && !this.rescued) {
      this.rescued = true
      this.bossClock -= (3 * ROW) / (10 + w * 0.18)
      b.y -= 3 * ROW
      this.event('rescue')
    }
    if (b.y + 29 >= LIMIT) {
      this.finish(false)
      return
    }
    if (this.guardTime <= 0 && b.y < 310) {
      this.guardTime = 7 - w * 0.22
      this.bricks = []
      const max = Math.ceil(b.max * 0.013)
      const count = w < 3 ? 2 : w < 7 ? 3 : 4
      for (let i = 0; i < count; i++) {
        const offset = (i - (count - 1) / 2) * 50
        this.bricks.push({
          id: ++this.lastId,
          x: b.x + offset,
          y: b.y + 60,
          offset,
          hp: max,
          max,
          tier: i + 1,
          type: i === 0 ? worlds[w].guard : '',
          flash: 0,
        })
      }
    }
    if (b.y >= 335) this.bricks = []
    for (const guard of this.bricks) {
      guard.x = Math.max(100, Math.min(300, b.x)) + guard.offset
      guard.y = b.y + 60
    }
  }
  collect(drop) {
    const index = this.drops.indexOf(drop)
    if (index === -1) return
    this.drops.splice(index, 1)
    this[drop.type] = (drop.type === 'freeze' ? 3 : 7) * (1 + this.save.levels[9] * 0.15)
    this.event('pickup', drop)
  }
  chainBreak() {
    this.chainTime = CHAIN_TIME
    this.chain++
    this.bestChain = Math.max(this.bestChain, this.chain)
    if (this.chain % STARFALL) return
    for (let i = 0; i < 3; i++) {
      this.stars.push({
        x: 200,
        y: GUN - 10,
        launch: this.elapsed + i * 0.12,
        side: [-1, 1, 0][i],
        trail: [],
      })
    }
    this.event('starfall')
  }
  flyStars(dt) {
    // Only store target ids. Shots must reacquire live bricks after a save or chain reaction.
    for (let i = this.stars.length - 1; i >= 0; i--) {
      const star = this.stars[i]
      if (star.launch > this.elapsed) continue
      let target = this.bricks.find((b) => b.id === star.target && b.hp > 0)
      if (!target) {
        const lane = 200 + star.side * 150
        for (const b of this.bricks) {
          if (b.hp <= 0) continue
          if (
            !target ||
            b.y > target.y ||
            (b.y === target.y && Math.abs(b.x - lane) < Math.abs(target.x - lane))
          )
            target = b
        }
        target ??= this.boss
        if (!target) continue
        star.target = target.id
      }
      const age = this.elapsed - star.launch
      const remaining = Math.max(dt, 0.55 - age)
      // Fan outward on launch, then converge on the moving target.
      const bend = star.side * 260 * Math.max(0, 1 - age / 0.55)
      if (!star.trail.length || this.elapsed - star.trail[0].time >= 0.018) {
        star.trail.unshift({ x: star.x, y: star.y, time: this.elapsed })
        if (star.trail.length > 8) star.trail.pop()
      }
      star.x = Math.max(10, Math.min(390, star.x + ((target.x + bend - star.x) * dt) / remaining))
      star.y += ((target.y - star.y) * dt) / remaining
      if (remaining <= dt) {
        this.stars.splice(i, 1)
        this.event('strike', target)
        const bonus = target === this.boss ? 0 : Math.floor(target.max * 0.05)
        this.hit(target, this.damage * 2 + bonus)
        if (this.over) return
      }
    }
  }
  hit(b, damage, direct = false) {
    if (this.over || b.hp <= 0) return
    b.flash = 0.075
    if (b.type === 'shield') {
      b.type = ''
      this.event('shield', b)
      return
    }
    const { ball, levels: l } = this.save
    if (b.cold > this.elapsed) damage = Math.round(damage * 1.2)
    if (b.type === 'armor' && this.random() >= l[18] * 0.25)
      damage = Math.ceil(damage * (b.doses ? 0.8 : 0.5))
    if (b === this.boss) damage = Math.round(damage * (1 + l[15] * 0.15 + l[23] * 0.2))
    b.hp -= damage
    if (b.hp <= b.max * (ball === 6 ? 0.2 : this.skills.execute ? 0.12 : 0)) b.hp = 0
    const dead = b.hp <= 0
    if (b === this.boss) {
      if (dead) this.finish(true)
      else this.event('hit', b)
      return
    }
    if (dead) {
      this.broken++
      const value = (1 + Math.floor((this.wave - 1) / 4)) * (b.type === 'gold' ? 10 : 1)
      const extra =
        value * ((1 + l[5] * 0.1 + l[14] * 0.15 + (ball === 4 ? 0.5 : 0)) * (this.riches > 0 ? 2 : 1) - 1)
      if (this.cooldown <= 0 && this.random() < 0.065 + l[7] * 0.01) {
        const types = Object.keys(pickups)
        this.drops.push({
          x: b.x,
          y: Math.min(342, b.y),
          type: types[Math.floor(this.random() * types.length)],
        })
        this.cooldown = 2
      }
      this.earned += value + Math.floor(extra) + (this.random() < extra % 1 ? 1 : 0)
      this.chainBreak()
      if (b.type === 'ice') this.freeze = Math.max(this.freeze, 2.5)
      if (b.type === 'boost') this.boost = Math.max(this.boost, 5)
      this.event('break', b)
      onBreak(this, b)
      if (b.type === 'nova') for (const a of this.bricks) if (a.y === b.y && a !== b) this.hit(a, a.max * 2)
    } else if (direct) this.event('hit', b)
    const splash = direct ? Math.ceil(damage * (l[4] * 0.04 + l[20] * 0.05 + (ball === 7 ? 0.35 : 0))) : 0
    if (splash || (dead && b.type === 'bomb')) {
      for (const a of this.bricks)
        if (a !== b && nearby(a, b)) {
          this.hit(a, dead && b.type === 'bomb' ? a.max * 2 : splash)
        }
    }
  }
  fire() {
    const { ball, levels: l } = this.save
    const multi = this.count - 1
    const speed = 400 * (1 + l[6] * 0.08 + (ball === 0 ? 0.2 : 0))
    const s = this.skills
    for (let i = 0; i <= multi && this.balls.length < MAX_BALLS; i++) {
      this.launched++
      const angle = this.angle + (i - multi / 2) * Math.min(0.065, 0.52 / multi)
      const dx = Math.sin(angle),
        dy = -Math.cos(angle)
      const critical = this.random() < (l[3] + l[17]) * 0.04 + (ball === 5 ? 0.3 : 0)
      const shot = {
        pierce: s.drill || 0,
        x: 200 + dx * 25,
        y: GUN + dy * 25,
        vx: dx * speed,
        vy: dy * speed,
        life: 5,
        damage:
          Math.round(this.damage * (critical ? 3 + l[11] * 0.25 : 1)) *
          (l[21] && this.random() < l[21] * 0.07 ? 2 : 1),
        critical,
      }
      if (s.gambler)
        shot.damage = Math.max(1, Math.round(shot.damage * (0.5 + this.random() * (2 + s.gambler * 0.5))))
      if (s.lucky && this.launched % 7 === 0) {
        shot.damage *= 5
        shot.tint = '#ffbb33'
      }
      this.balls.push(shot)
      if (s.echo && this.echoes.length < 96)
        this.echoes.push({
          ...shot,
          at: this.elapsed + 0.2,
          damage: Math.max(1, Math.round(shot.damage * (0.2 + s.echo * 0.1))),
          tint: '#b795ff',
        })
    }
    this.kick = 0.085
    this.event('fire')
  }
  tick(dt) {
    if (this.over || this.offer) return
    this.elapsed += dt
    this.chainTime = Math.max(0, this.chainTime - dt)
    if (!this.chainTime) this.chain = 0
    if (this.stars.length) this.flyStars(dt)
    if (this.over) return
    tickEffects(this)
    if (this.over) return
    this.save.best = Math.max(this.save.best, this.wave)
    this.slide = Math.max(0, this.slide - dt)
    this.kick = Math.max(0, this.kick - dt)
    this.boost = Math.max(0, this.boost - dt)
    for (const key of ['power', 'split', 'riches', 'cooldown']) this[key] = Math.max(0, this[key] - dt)
    for (const drop of this.drops) drop.y += 77 * dt
    this.drops = this.drops.filter((d) => d.y < 445)
    const { levels: l, ball } = this.save
    const pace = dt * (1 - l[8] * 0.03) * (ball === 1 ? 0.86 : 1)
    if (this.freeze > 0) this.freeze -= dt
    else if (this.boss) this.moveBoss(pace * (this.bricks.some((b) => b.type === 'haste') ? 1.25 : 1))
    else this.untilDrop -= pace * (this.bricks.some((b) => b.type === 'haste') ? 1.25 : 1)
    // Resolve delayed damage before the drop timer so a simultaneous clear pays once.
    if (!this.boss && this.untilDrop <= 0 && this.bricks.some((b) => b.hp > 0)) this.drop()
    if (this.over || this.offer) return
    this.firing -= dt * (1 + (this.skills.rapid || 0) * 0.15) * (this.boost > 0 ? 2 : 1)
    if (this.firing <= 0) {
      this.fire()
      this.firing += 1 / (3 + (l[1] + l[13]) * 0.5)
    }
    for (const b of this.bricks) b.flash = Math.max(0, b.flash - dt)
    // Newly split shots wait for the next step.
    for (let j = 0, n = this.balls.length; j < n; j++) {
      const p = this.balls[j]
      guideBall(this, p, dt)
      if (this.over) return
      p.life -= dt
      if (p.orbit) continue
      p.x += p.vx * dt
      p.y += p.vy * dt
      if (this.skills.pinball && p.y >= 490 && p.vy > 0 && !p.floor) {
        p.floor = true
        if (this.random() < 0.4) {
          p.vy *= -1
          bounce(p)
        }
      }
      if (p.x < 5 || p.x > 395) {
        p.x = p.x < 5 ? 5 : 395
        p.vx *= -1
        bounce(p)
      }
      if (p.y < 5) {
        p.y = 5
        p.vy = Math.abs(p.vy)
        bounce(p)
      }
      const drop = this.drops.find((d) => Math.hypot(d.x - p.x, d.y - p.y) < 18)
      if (drop) this.collect(drop)
      const boost =
        (p.bounces || 0) *
        ((this.skills.combo ? 0.05 + this.skills.combo * 0.05 : 0) + (this.skills.grow ? 0.05 : 0))
      const damage = p.bounced
        ? Math.ceil(p.damage * (1 + boost + l[12] * 0.15 + (ball === 3 ? 1 : 0)))
        : p.damage
      if (this.boss && Math.abs(p.x - this.boss.x) < 57 && Math.abs(p.y - this.boss.y) < 34) {
        impact(this, p, this.boss, damage)
        p.life = 0
        if (this.over) return
        continue
      }
      const size = radius(this, p)
      const rx = 23 + size,
        ry = 13.5 + size
      for (const b of this.bricks) {
        if (b.hp <= 0) continue
        if (!b.id) b.id = ++this.lastId
        const dx = p.x - b.x,
          dy = p.y - b.y
        if (Math.abs(dx) > rx || Math.abs(dy) > ry) {
          if (p.skip === b.id) p.skip = null
          if (p.previous === b.id) p.previous = null
          continue
        }
        if (p.skip === b.id || p.previous === b.id) continue
        p.pierced = p.pierce > 0
        if (p.pierced) {
          p.pierce--
          p.previous = p.skip
          p.skip = b.id
        } else if (rx - Math.abs(dx) < ry - Math.abs(dy)) {
          const sign = dx < 0 ? -1 : 1
          if (p.vx * sign >= 0) continue
          p.vx = sign * Math.abs(p.vx)
          p.x = b.x + sign * rx
        } else {
          const sign = dy < 0 ? -1 : 1
          if (p.vy * sign >= 0) continue
          p.vy = sign * Math.abs(p.vy)
          p.y = b.y + sign * ry
        }
        impact(this, p, b, damage)
        if (this.over) return
        if (!p.pierced) bounce(p)
        break
      }
    }
    this.balls = this.balls.filter((p) => p.y < HEIGHT && p.life > 0)
    this.bricks = this.bricks.filter((b) => b.hp > 0)
    if (!this.boss && !this.bricks.length) this.advanceClear()
  }
}
const nearby = (a, b) => Math.abs(a.x - b.x) <= 50 && Math.abs(a.y - b.y) <= ROW
