// Secondary damage never re-enters impact(). This keeps chains, shards and
// recursive splits finite even when an entire row breaks at the same time.
export const MAX_BALLS = 360
const dist2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2
const round = (n) => Math.max(1, Math.round(n))
const live = (b) => b.hp > 0
export function spark(r, a, b, color) {
  if (r.fx.length < 36) r.fx.push({ x: a.x, y: a.y, x2: b.x, y2: b.y, color, until: r.elapsed + 0.13 })
}
function nearest(r, p, radius, skip) {
  let d = radius * radius,
    found
  for (const b of r.bricks) {
    if (!live(b) || skip?.has(b)) continue
    const n = dist2(p, b)
    if (n < d) {
      found = b
      d = n
    }
  }
  if (r.boss && !skip?.has(r.boss) && live(r.boss) && dist2(p, r.boss) < d) return r.boss
  return found
}
function targets(r) {
  return r.boss ? [...r.bricks, r.boss] : r.bricks
}
function area(r, source, damage, color, ignite = false) {
  for (const b of targets(r)) {
    if (!live(b) || source === b || dist2(b, source) > 88 ** 2) continue
    spark(r, source, b, color)
    if (ignite) burn(r, b, damage)
    r.hit(b, round(damage))
  }
}
function burn(r, b, d) {
  b.hot = r.elapsed + 3
  b.heat = Math.max(b.heat || 0, round(d * (0.15 + 0.1 * r.skills.flame)))
}
function poison(r, b, d) {
  const max = 3 + 2 * r.skills.venom
  b.doses = Math.min(max, (b.doses || 0) + 1)
  b.toxin = Math.max(b.toxin || 0, round(d * 0.12))
}
function frost(r, b) {
  b.cold = r.elapsed + 1 + (r.skills.chill || 1)
}
function lightning(r, source, damage) {
  let from = source
  const seen = new Set([source])
  for (let i = 0; i < 1 + r.skills.arc + (r.skills.forked ? 2 : 0); i++) {
    const to = nearest(r, from, from.cold > r.elapsed ? 220 : 110, seen)
    if (!to) break
    seen.add(to)
    damage = round(damage * 0.62)
    spark(r, from, to, '#9ffbff')
    r.hit(to, damage)
    from = to
  }
}
function spawn(r, origin, angle, damage, extra = {}) {
  if (r.balls.length >= MAX_BALLS - 36) return
  r.balls.push({
    x: origin.x,
    y: origin.y,
    vx: 400 * Math.cos(angle),
    vy: 400 * Math.sin(angle),
    life: 2,
    damage: round(damage),
    small: true,
    ...extra,
  })
}
export function onBreak(r, b) {
  const s = r.skills
  if (s.blast) area(r, b, r.damage * (0.2 + s.blast * 0.2), '#ff9756', s.flame && b.hot > r.elapsed)
  if (s.venom && b.doses) {
    for (const a of r.bricks)
      if (live(a) && dist2(a, b) < 70 ** 2) {
        poison(r, a, r.damage)
        a.doses = Math.min(3 + 2 * s.venom, a.doses + b.doses - 1)
        spark(r, b, a, '#a8ff64')
      }
  }
  const ice = s.shatter && b.cold > r.elapsed
  const count = (ice ? 2 + s.shatter * 2 : 0) + (s.shards ? 3 : 0)
  for (let i = 0; i < count; i++)
    spawn(r, b, (i * 2 * Math.PI) / count + 0.35, r.damage * 0.45, {
      shard: true,
      tint: ice ? '#7bdfff' : '#ffb555',
    })
  if ((s.gravity || s.orbit) && r.wells.length < 2 && r.random() < 0.18) {
    r.wells.push({ x: b.x, y: b.y, until: r.elapsed + 2 + (s.gravity || 1) })
  }
}
export function bounce(p) {
  p.bounced = true
  p.bounces = Math.min(10, (p.bounces || 0) + 1)
}
export function radius(r, p) {
  return (p.small ? 3.25 : 5) + (r.skills.grow ? Math.min(7, p.bounces || 0) : 0)
}
export function impact(r, p, b, damage) {
  const s = r.skills
  const boss = b === r.boss
  r.hits++
  if (b.hp > damage || b.type === 'shield') r.event('spark', p)
  if (b.type === 'shield') {
    r.hit(b, damage, true)
    return
  }
  if (s.revenge) damage = round(damage * (1 + (0.8 * b.y) / 431))
  if (s.midas && !boss && !b.tested) {
    b.tested = true
    if (r.random() < s.midas * 0.03) b.type = 'gold'
  }
  if (s.chill || (s.shatter && r.random() < 0.25)) {
    frost(r, b)
    if (s.zero && !boss && r.random() < 0.08) {
      for (const item of r.bricks) if (item.y === b.y) frost(r, item)
    }
  }
  if (s.flame) burn(r, b, damage)
  if (s.venom) poison(r, b, damage)
  if (s.fuse && r.hits % 10 === 0 && !b.fuse) b.fuse = r.elapsed + 1
  if (s.parasite && !p.shard && !b.host && r.random() < s.parasite * 0.08) {
    b.host = { damage, ticks: 3 }
    p.life = 0
  }
  if (s.flame && b.cold > r.elapsed) damage *= 2
  r.hit(b, damage, true)
  if (r.over) return
  if (s.charge && (b.charge = (b.charge || 0) + 1) >= 6 - s.charge) {
    b.charge = 0
    area(r, b, damage, '#ffea70')
    if (live(b)) r.hit(b, damage)
  }
  if (s.arc) lightning(r, b, damage)
  if (s.beam && r.hits % 100 === 0) {
    spark(r, { x: b.x, y: 460 }, { x: b.x, y: 0 }, '#ff6db0')
    for (const a of targets(r)) if (Math.abs(a.x - b.x) < 28) r.hit(a, r.damage * 14)
  }
  if (p.shard) {
    p.life = 0
    return
  }
  const depth = p.depth || 0
  if ((s.fork || s.recursive) && !p.forked && depth < 1 + (s.recursive ? 1 : 0) + (s.multiverse || 0)) {
    p.forked = true
    const fraction = (s.fork ? 0.3 + s.fork * 0.1 : 0.25) + (s.recursive || 0) * 0.1
    const angle = Math.atan2(p.vy, p.vx)
    for (const offset of [-0.56, 0.56]) {
      spawn(r, p, angle + offset, p.damage * fraction, {
        depth: depth + 1,
        skip: b.id,
        pierce: s.drill || 0,
        tint: '#65ffcd',
      })
    }
  }
  if (s.seek && !boss && !p.pierced && r.random() < 0.2 + s.seek * 0.15) {
    const to = nearest(r, p, 280, new Set([b]))
    if (to) {
      const speed = Math.hypot(p.vx, p.vy)
      const angle = Math.atan2(to.y - p.y, to.x - p.x)
      p.vx = Math.cos(angle) * speed
      p.vy = Math.sin(angle) * speed
      p.skip = b.id
    }
  }
}
export function pulse(r) {
  const s = r.skills
  r.pulses++
  const items = targets(r).filter(live)
  const spread = []
  for (const b of items) {
    if (!live(b)) continue
    let damage = 0
    if (b.hot >= r.pulses) {
      damage += b.heat
      if (s.inferno)
        for (const a of items)
          if (a !== b && dist2(b, a) <= 60 ** 2) {
            if (a.hot > r.elapsed) damage += b.heat
            else spread.push([a, b.heat, true])
          }
    } else b.heat = 0
    if (b.doses) {
      damage += b.toxin * b.doses
      if (s.plague) {
        const a = nearest(r, b, 110, new Set([b]))
        if (a) spread.push([a, r.damage, false])
      }
    }
    if (b.host) {
      damage += b.host.damage
      if (--b.host.ticks === 0) {
        spawn(r, b, -1.3, b.host.damage, { shard: true, tint: '#c2ff6d' })
        b.host = null
      }
    }

    if (damage) r.hit(b, damage)
    if (r.over) return
  }
  for (const [a, d, fire] of spread) {
    if (fire) {
      a.hot = r.elapsed + 3
      a.heat = d
    } else poison(r, a, d)
  }
  if (s.storm && items.length && r.pulses % 2 === 0) {
    const b = items.reduce((a, b) => (a.hp > b.hp ? a : b))
    spark(r, { x: b.x + 35, y: 0 }, b, '#9ffbff')
    r.hit(b, r.damage * 10)
  }
}
export function satellite(r, p) {
  const angle = r.elapsed * 9 + p.life * 2
  const radius = 16 + (r.skills.grow ? Math.min(7, p.bounces || 0) * 2 : 0)
  return { x: p.x + Math.cos(angle) * radius, y: p.y + Math.sin(angle) * radius }
}
function steer(p, to, amount) {
  const speed = Math.hypot(p.vx, p.vy)
  const angle = Math.atan2(to.y - p.y, to.x - p.x)
  const x = p.vx + Math.cos(angle) * amount,
    y = p.vy + Math.sin(angle) * amount
  const scale = speed / Math.max(1, Math.hypot(x, y))
  p.vx = x * scale
  p.vy = y * scale
}
export function guideBall(r, p, dt) {
  const s = r.skills
  if (s.returning && !p.reversed && p.life < 5 - (1.2 - s.returning * 0.15) && !p.small) {
    p.reversed = true
    p.vx *= -1
    p.vy *= -1
    p.damage = round(p.damage * (1 + 0.25 * s.returning))
  }
  if (s.pull && !p.small) {
    const to = nearest(r, p, 100)
    if (to) steer(p, to, 430 * dt)
  }
  for (const well of r.wells) {
    const dist = dist2(well, p)
    if (dist > 95 ** 2) continue
    if ((s.orbit || (s.combo && s.gravity)) && dist < 52 ** 2 && !p.orbited) {
      p.orbited = true
      p.orbit = {
        x: well.x,
        y: well.y,
        angle: Math.atan2(p.y - well.y, p.x - well.x),
        end: r.elapsed + 1 + (s.orbit || 0) * 0.5,
        next: 0,
      }
    } else steer(p, well, 2600 * dt)
  }
  if (p.orbit) {
    const o = p.orbit
    o.angle += dt * 9
    p.x = o.x + Math.cos(o.angle) * 38
    p.y = o.y + Math.sin(o.angle) * 38
    p.vx = -Math.sin(o.angle) * 400
    p.vy = Math.cos(o.angle) * 400
    if (o.next < r.elapsed) {
      bounce(p)
      o.next = r.elapsed + 0.18
      const b = nearest(r, p, 32)
      if (b) r.hit(b, round(p.damage * (1 + (s.combo || 0) * 0.1 * p.bounces)))
    }
    if (o.end <= r.elapsed) p.orbit = null
  }
  if (s.moon && !p.small && !(p.moonAt > r.elapsed)) {
    const pos = satellite(r, p)
    const b = nearest(r, pos, 23)
    if (b) {
      p.moonAt = r.elapsed + 0.14
      spark(r, pos, b, '#b8abff')
      r.hit(b, round(p.damage * (0.2 + s.moon * 0.15)))
    }
  }
  if (s.trail && !p.small && !(p.trailAt > r.elapsed) && r.trails.length < 160) {
    p.trailAt = r.elapsed + 0.075
    r.trails.push({ x: p.x, y: p.y, until: r.elapsed + 0.3, d: round(p.damage * 0.2) })
  }
}
export function tickEffects(r) {
  r.fx = r.fx.filter((f) => f.until > r.elapsed)
  r.wells = r.wells.filter((w) => w.until > r.elapsed)
  if (r.trails.length) {
    r.trails = r.trails.filter((t) => {
      if (t.until <= r.elapsed) return false
      const b = nearest(r, t, 23)
      if (b) r.hit(b, t.d)
      return !b
    })
  }
  while (r.echoes.length && r.echoes[0].at <= r.elapsed) {
    const echo = r.echoes.shift()
    if (r.balls.length < MAX_BALLS - 36) r.balls.push(echo)
  }
  if (r.skills.fuse)
    for (const b of targets(r))
      if (live(b) && b.fuse <= r.elapsed) {
        b.fuse = undefined
        area(r, b, r.damage * 3, '#ff836b')
        r.hit(b, r.damage * 4)
      }
  if (r.elapsed >= r.pulses + 1) pulse(r)
}
