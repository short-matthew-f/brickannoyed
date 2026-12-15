import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Run, STEP, upgrades, fresh, cost, buy, checkpoint, specials, LIMIT } from '../game.js'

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
  for (let i = 0; i < 120 * 120; i++) run.tick(STEP)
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
  assert.equal(checkpoint(1), 1)
  assert.equal(checkpoint(12), 11)
})
test('new special bricks appear in their debut wave', () => {
  for (const [w, type] of specials) {
    const run = new Run(fresh(), w - 1)
    run.rows = 3
    run.drop()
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
