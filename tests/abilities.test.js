import test from 'node:test'
import assert from 'node:assert/strict'
import { Run, STEP, fresh, migrate } from '../game.js'
import { ids, capacity, rank, equip, promote, offer, choose, cards } from '../abilities.js'
import { impact, MAX_BALLS, guideBall, satellite } from '../effects.js'

function arena(skills = {}, random = () => 0.99) {
  const r = new Run(fresh(), 1, () => {}, random)
  r.bricks = r.bricks.slice(0, 4)
  r.bricks.forEach((b) => {
    b.max = b.hp = 100
    b.y = 200
  })
  r.skills = skills
  r.firing = 60
  r.untilDrop = 90
  return r
}
const projectile = () => ({ x: 25, y: 220, vx: 0, vy: -400, damage: 10, life: 5 })
function advance(r, seconds) {
  for (let i = 0; i < Math.ceil(seconds / STEP); i++) r.tick(STEP)
}

test('first clears award a pair, replays give one core, migration pays past clears once', () => {
  const save = fresh()
  assert.equal(equip(save, 'fork'), false)
  for (let i = 0; i < 10; i++) {
    const run = new Run(save, i * 6 + 1)
    run.finish(true)
    assert.equal(rank(save, ids[i * 2]), 1)
    assert.equal(rank(save, ids[i * 2 + 1]), 1)
    assert.equal(capacity(save), 3 + Math.floor((i + 1) / 3))
    assert.equal(save.cores, (i + 1) * 3)
  }
  const replay = new Run(save)
  replay.finish(true)
  replay.finish(true)
  assert.equal(save.cores, 31)
  assert.equal(save.cleared, 10)
  const old = migrate({ cleared: 5, stage: 5, coins: 128, levels: [3, 2, 1, 4, 5, 6] })
  assert.equal(old.cores, 15)
  assert.deepEqual(old.equipped, ['fork', 'seek'])
  assert.ok(promote(old, 'fork'))
  assert.ok(promote(old, 'fork'))
  assert.equal(promote(old, 'fork'), false)
  assert.equal(promote(old, 'arc'), false)
  assert.equal(migrate(old).cores, 9)
  assert.equal(new Run(migrate(old)).skills.fork, 3)
})
test('loadouts cannot exceed open slots or change an active run', () => {
  const save = migrate({ cleared: 2 })
  assert.ok(equip(save, 'chill'))
  assert.equal(equip(save, 'shatter'), false)
  const run = new Run(save)
  assert.ok(equip(save, 'seek'))
  assert.ok(equip(save, 'shatter'))
  assert.ok(run.skills.seek)
  assert.equal(run.skills.shatter, undefined)
})
test('choices stop the clock, survive reloads, and expire after a run', () => {
  const run = arena()
  run.rows = 3
  run.drop()
  const picks = run.offer
  assert.equal(new Set(picks).size, 3)
  assert.ok(picks.every((id) => !cards[id][3]))
  const restored = Object.assign(new Run(run.save), JSON.parse(JSON.stringify({ ...run, save: undefined })))
  restored.tick(STEP)
  assert.equal(restored.elapsed, 0)
  assert.equal(choose(restored, 'invalid'), false)
  assert.deepEqual(restored.offer, picks)
  assert.ok(choose(restored, picks[0]))
  assert.equal(choose(restored, picks[1]), false)
  restored.tick(STEP)
  assert.ok(restored.elapsed > 0)
  assert.equal(restored.skills[picks[0]], 1)
  assert.equal(new Run(restored.save).skills[picks[0]], undefined)
  for (let i = 0; i < 60; i++) {
    offer(restored)
    assert.equal(new Set(restored.offer).size, 3)
    choose(restored, restored.offer[0])
  }
})
test('three choices per world including the boss, then choices in endless', () => {
  for (const wave of [1, 25, 55, 61]) {
    const r = new Run(fresh(), wave)
    const times = []
    for (let i = 0; i < 20; i++) {
      r.bricks = []
      r.drop()
      if (r.offer) {
        times.push(r.wave)
        choose(r, r.offer[0])
      }
    }
    assert.deepEqual(times, [wave + 1, wave + 3, wave + 5])
    assert.equal(!!r.boss, wave !== 61)
  }
})
test('split and recursive shots have bounded depth and inherit piercing', () => {
  const r = arena({ fork: 1, recursive: 1, drill: 2 })
  const b = r.bricks[0]
  impact(r, projectile(), b, 10)
  assert.equal(r.balls.length, 2)
  assert.equal(r.balls[0].pierce, 2)
  assert.equal(r.balls[0].damage, 5)
  impact(r, r.balls[0], b, 5)
  assert.equal(r.balls.length, 4)
  impact(r, r.balls[2], b, 2)
  assert.equal(r.balls.length, 4)
  for (let i = 0; i < 500; i++) impact(r, projectile(), { hp: 10, max: 10, x: 1, y: 1 }, 1)
  assert.ok(r.balls.length <= MAX_BALLS)
})
test('a piercing ball hits each brick once on the way up, then rebounds', () => {
  const r = arena({ drill: 1 })
  const [a, b] = r.bricks
  b.y = 140
  b.x = 25
  r.balls = [{ ...projectile(), pierce: 1 }]
  advance(r, 0.08)
  assert.equal(a.hp, 90)
  assert.equal(r.balls[0].vy, -400)
  advance(r, 0.09)
  assert.equal(b.hp, 90)
  assert.equal(r.balls[0].vy, 400)
})
test('lightning chains to different targets, losing damage with each jump', () => {
  const r = arena({ arc: 1 })
  impact(r, projectile(), r.bricks[0], 10)
  assert.deepEqual(
    r.bricks.map((b) => b.hp),
    [90, 94, 96, 100],
  )
  assert.equal(r.fx.length, 2)
  const ice = arena({ arc: 1, chill: 1 })
  ice.bricks.splice(1, 2)
  impact(ice, projectile(), ice.bricks[0], 10)
  assert.equal(ice.bricks[1].hp, 94)
})
test('fire ticks for three seconds and thermal shock shatters a frozen brick', () => {
  const r = arena({ flame: 1 })
  const a = r.bricks[0]
  impact(r, projectile(), a, 20)
  advance(r, 4.1)
  assert.equal(a.hp, 65)
  const ice = arena({ flame: 1, chill: 1, shatter: 1 })
  impact(ice, projectile(), ice.bricks[0], 50)
  assert.equal(ice.broken, 1)
  assert.equal(ice.balls.filter((p) => p.shard).length, 4)
})
test('poison transfers on death and an embedded ball pulses then exits', () => {
  const r = arena({ venom: 1, parasite: 1 }, () => 0)
  const [a, b] = r.bricks
  const p = projectile()
  impact(r, p, a, 10)
  assert.equal(p.life, 0)
  advance(r, 3.01)
  assert.equal(a.host, null)
  assert.ok(r.balls.some((p) => p.shard))
  r.hit(a, 100)
  assert.equal(b.doses, 1)
})
test('wells capture shots, build momentum and release them', () => {
  const r = arena({ gravity: 1, combo: 1, orbit: 1 }, () => 0)
  r.hit(r.bricks[0], 100)
  assert.equal(r.wells.length, 1)
  const p = projectile()
  r.balls = [p]
  advance(r, 0.35)
  assert.ok(p.orbit)
  assert.ok(p.bounces > 0)
  advance(r, 1.3)
  assert.ok(!p.orbit)
})
test('echoes, satellites, delayed explosions and lightning storms deal damage', () => {
  const r = arena({ echo: 1, moon: 1, storm: 1, fuse: 1 })
  r.fire()
  advance(r, 0.22)
  assert.equal(r.balls.length, 2)
  r.balls = []
  const p = projectile()
  const b = r.bricks[0]
  Object.assign(b, satellite(r, p))
  guideBall(r, p, STEP)
  assert.ok(b.hp < 100)
  r.hits = 9
  impact(r, p, b, 5)
  const hp = b.hp
  advance(r, 1.15)
  assert.ok(b.hp < hp)
  advance(r, 1)
  assert.ok(r.bricks.slice(1).some((a) => a.hp < 100))
})
test('a frozen column never produces overlapping bricks and second wind works once', () => {
  const r = arena({ chill: 1, wind: 1 })
  r.bricks[0].y = 26
  impact(r, projectile(), r.bricks[0], 10)
  r.drop()
  assert.equal(new Set(r.bricks.map((b) => b.x + ',' + b.y)).size, r.bricks.length)
  r.bricks[0].y = 410
  r.drop()
  assert.ok(r.rescued)
  assert.equal(r.over, false)
  r.bricks[0].y = 410
  r.drop()
  assert.equal(r.over, true)
})
test('boomerangs reverse only once and a floor bounce triggers pinball', () => {
  const r = arena({ returning: 1, pinball: 1 }, () => 0)
  const p = { ...projectile(), x: 300, y: 250, life: 3 }
  r.balls = [p]
  r.tick(STEP)
  assert.equal(p.vy, 400)
  assert.equal(p.damage, 13)
  p.y = 490
  r.tick(STEP)
  assert.equal(p.vy, -400)
  assert.ok(p.floor)
  assert.equal(p.bounces, 1)
})
test('Midas, execute and explosions combine without paying for a kill twice', () => {
  const r = arena({ midas: 1, execute: 1, blast: 1 }, () => 0)
  const [a, b] = r.bricks
  impact(r, projectile(), a, 90)
  assert.equal(a.hp, 0)
  assert.equal(r.earned, 10)
  assert.equal(b.hp, 99)
  r.hit(a, 1)
  assert.equal(r.earned, 10)
})
test('Insurance and Second Wind work independently', () => {
  const r = arena({ insurance: 1, wind: 1 })
  r.bricks[0].y = 410
  r.drop()
  assert.ok(r.insured)
  assert.ok(!r.rescued)
  r.bricks[0].y = 410
  r.drop()
  assert.ok(r.rescued)
  assert.equal(r.over, false)
})
test('elemental evolutions require their base and spread through the grid', () => {
  const r = arena({ venom: 1, flame: 1, plague: 1, inferno: 1 })
  const [a, b] = r.bricks
  impact(r, projectile(), a, 10)
  advance(r, 1.05)
  assert.ok(b.doses > 0 && b.hot > r.elapsed)
  const cold = arena({ chill: 1, zero: 1 }, () => 0)
  impact(cold, projectile(), cold.bricks[0], 10)
  assert.ok(cold.bricks.every((b) => b.cold > 0))
})
test('large volleys and compounding perks have bounded state and serialize cleanly', () => {
  const save = { ...fresh(), cleared: 10, ball: 8, levels: [18, 16, 5, 15, 8, 10, ...Array(20).fill(2)] }
  const r = new Run(save, 61)
  for (const id of [...ids, ...Object.keys(cards)]) r.skills[id] = 1
  r.breederStart = 0
  r.boost = 5
  advance(r, 4)
  assert.ok(r.balls.length <= MAX_BALLS)
  assert.ok(r.fx.length <= 36 && r.echoes.length <= 96 && r.trails.length <= 160)
  assert.ok(r.balls.every((p) => [p.x, p.y, p.vx, p.vy, p.damage].every(Number.isFinite)))
  assert.ok(JSON.stringify(r).length < 500000)
})
