import { choose } from '../abilities.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Run, STEP, upgrades, fresh, cost, buy, migrate, specials, LIMIT } from '../game.js'

test('the first power purchase doubles damage and survives a restart', () => {
  const save = fresh()
  let run = new Run(save)
  run.fire()
  assert.equal(run.balls[0].damage, 1)
  assert.equal(buy(save, 0), false)
  save.coins = cost(0, 0)
  assert.equal(buy(save, 0), true)
  assert.equal(save.coins, 0)
  run = new Run(JSON.parse(JSON.stringify(save)))
  run.fire()
  assert.equal(run.balls[0].damage, 2)
})
test('all upgrades stop charging at their cap', () => {
  const save = fresh()
  save.coins = 1e8
  save.cleared = 10
  upgrades.forEach((u, i) => {
    for (let n = 0; n < u[4]; n++) assert.ok(buy(save, i))
    const coins = save.coins
    assert.equal(buy(save, i), false)
    assert.equal(save.coins, coins)
  })
})
test('a fixed aim ends the run and banks earned coins exactly once', () => {
  const save = fresh()
  let ends = 0
  const run = new Run(
    save,
    1,
    (event) => {
      if (event === 'end') ends++
    },
    () => 0.43,
  )
  run.angle = 0
  for (let i = 0; i < 120 * 120; i++) {
    if (run.offer) choose(run, run.offer[0])
    run.tick(STEP)
  }
  assert.equal(ends, 1)
  assert.ok(run.bricks.some((b) => b.y + 14 >= LIMIT))
  assert.ok(run.earned >= cost(0, 0))
  assert.equal(save.coins, run.earned)
  assert.ok(save.best >= 3)
})
test('a drop advances the board and four drops make a wave', () => {
  const run = new Run(fresh())
  for (let i = 0; i < 4; i++) run.drop()
  assert.equal(run.wave, 2)
  assert.equal(run.bricks[0].y, 26 + 4 * 32)
})
test('new special bricks appear in their debut wave', () => {
  for (const [w, type] of specials) {
    const startsWorld = w % 6 === 1
    const run = new Run(fresh(), startsWorld ? w : w - 1)
    run.rows = 3
    if (!startsWorld) run.drop()
    assert.ok(run.bricks.some((b) => b.type === type))
  }
})
test('shields, chain reactions and temporary power-ups', () => {
  const run = new Run(fresh())
  const [a, b, c, d] = run.bricks
  a.type = 'shield'
  run.hit(a, 10)
  assert.equal(a.hp, a.max)
  b.type = 'bomb'
  c.type = 'ice'
  d.type = 'boost'
  run.hit(b, 10)
  assert.equal(run.broken, 5) // three in this row and two just below
  assert.ok(run.freeze > 0)
  assert.equal(d.hp, d.max)
  run.hit(d, 10)
  assert.ok(run.boost > 0)
})
test('a nova can clear a row without repeatedly paying for a brick', () => {
  const run = new Run(fresh())
  run.bricks[0].type = run.bricks[1].type = 'nova'
  run.hit(run.bricks[0], 4)
  assert.equal(run.earned, 8)
})

test('each boss gates exactly one new world and two new upgrades', () => {
  const save = fresh()
  save.coins = 1e6
  for (let i = 0; i < 10; i++) {
    const run = new Run(save, 1 + i * 6)
    const current = 6 + 2 * i
    assert.ok(buy(save, current))
    assert.ok(buy(save, current + 1))
    if (i < 9) assert.equal(buy(save, current + 2), false)
    for (let j = 0; j < 20; j++) {
      run.bricks = []
      if (run.offer) choose(run, run.offer[0])
      run.drop()
    }
    assert.equal(run.wave, 6 + i * 6)
    assert.ok(run.boss)
    const bank = save.coins
    run.hit(run.boss, run.boss.hp, true)
    assert.ok(run.won)
    assert.equal(save.coins, bank + run.earned)
    assert.equal(save.cleared, i + 1)
    assert.equal(save.stage, i + 1)
    assert.equal(save.ball, Math.min(9, i + 1))
    run.finish(true)
    assert.equal(save.coins, bank + run.earned)
  }
  const extra = new Run(save, 61)
  for (let j = 0; j < 28; j++) {
    extra.bricks = []
    if (extra.offer) choose(extra, extra.offer[0])
    extra.drop()
  }
  assert.equal(extra.wave, 68)
  assert.equal(extra.boss, null)
})
test('a boss crossing the line banks coins without unlocking a world', () => {
  const save = fresh(),
    run = new Run(save)
  run.startBoss()
  run.earned = 33
  run.bossClock = 35
  run.tick(STEP)
  assert.equal(run.over, true)
  assert.equal(run.won, false)
  assert.equal(save.cleared, 0)
  assert.equal(save.coins, 33)
})
test('old records, purchases and a suspended run migrate to the campaign', () => {
  const old = {
    coins: 147,
    best: 24,
    levels: [3, 1, 1, 2, 0, 1],
    sound: false,
    current: { wave: 21, earned: 54 },
  }
  const save = migrate(old)
  assert.equal(save.coins, 147)
  assert.equal(save.cleared, 3)
  assert.equal(save.stage, 3)
  assert.equal(save.current.world, 3)
  assert.equal(save.current.earned, 54)
  assert.equal(save.levels.length, 26)
  assert.deepEqual(save.levels.slice(0, 6), old.levels)
  assert.equal(save.sound, false)
  assert.deepEqual(migrate(JSON.parse(JSON.stringify(save))), save)
})
test('drops can be shot or collected directly, expire and never pay twice', () => {
  const run = new Run(
    fresh(),
    1,
    () => {},
    () => 0,
  )
  run.hit(run.bricks.at(-1), 1)
  assert.equal(run.drops.length, 1)
  const drop = run.drops[0]
  assert.equal(drop.type, 'power')
  run.collect(drop)
  assert.equal(run.damage, 2)
  run.power = STEP
  run.collect(drop)
  run.tick(STEP)
  assert.equal(run.damage, 1)
  const ball = run.balls[0]
  run.drops.push({ type: 'split', x: ball.x, y: ball.y })
  run.tick(STEP)
  assert.equal(run.count, 3)
  assert.equal(run.drops.length, 0)
  run.drops.push({ type: 'freeze', x: 2, y: 445 })
  run.tick(STEP)
  assert.equal(run.freeze, 0)
  assert.equal(run.drops.length, 0)
})
test('a boss fight resumes with guards, drops, selected ball and timers intact', () => {
  const save = { ...fresh(), ball: 8, cleared: 8, stage: 8 }
  const run = new Run(save, 49)
  run.startBoss()
  run.moveBoss(5)
  run.drops.push({ type: 'boost', x: 150, y: 200 })
  run.freeze = 1
  const snapshot = JSON.parse(JSON.stringify({ ...run, save: undefined }))
  const restored = Object.assign(new Run(save, 49), snapshot)
  restored.tick(STEP)
  assert.equal(restored.count, 3)
  assert.equal(restored.boss.y, run.boss.y)
  assert.equal(restored.bricks.length, 4)
  assert.equal(restored.drops.length, 1)
  assert.ok(restored.freeze < 1)
})
