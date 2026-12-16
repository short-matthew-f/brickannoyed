import test from 'node:test'
import assert from 'node:assert/strict'
import { Run, fresh, STEP, STARFALL, CHAIN_TIME } from '../game.js'
import { choose } from '../abilities.js'

function arena(count = 1, emit) {
  const run = new Run(fresh(), 1, emit, () => 0.5)
  run.bricks = run.bricks.slice(0, count)
  run.firing = 60
  return run
}
function advance(run, seconds) {
  for (let i = 0; i < Math.ceil(seconds / STEP); i++) run.tick(STEP)
}

test('the last collision advances on the same tick, keeping Freeze and loose pickups', () => {
  const run = arena()
  run.freeze = 3
  run.drops.push({ type: 'power', x: 200, y: 300 })
  run.balls.push({ x: 25, y: 46, vx: 0, vy: -480, damage: 4, life: 2 })
  run.tick(STEP)
  assert.equal(run.broken, 1)
  assert.equal(run.earned, 2)
  assert.equal(run.rows, 1)
  assert.ok(run.bricks.length > 0)
  assert.equal(run.untilDrop, run.delay)
  assert.ok(run.freeze > 2)
  assert.equal(run.drops.length, 1)
})

test('burn clearing a board on a timer boundary gives one bonus and one nonempty row', () => {
  const events = []
  const run = arena(1, (event) => events.push(event))
  run.random = () => 0
  Object.assign(run.bricks[0], { hot: 4, heat: 4 })
  run.elapsed = 0.999
  run.untilDrop = 0.001
  advance(run, 0.1)
  assert.equal(run.rows, 1)
  assert.equal(run.clears, 1)
  assert.equal(run.bricks.length, 1)
  assert.deepEqual(events, ['break', 'clear', 'drop'])
})

test('clears at wave and boss boundaries preserve choices and never skip the boss', () => {
  const run = arena()
  for (const [rows, wave] of [
    [3, 1],
    [19, 5],
  ]) {
    run.wave = wave
    run.rows = rows
    for (const b of run.bricks) run.hit(b, b.hp)
    run.tick(STEP)
    assert.equal(run.wave, wave + 1)
    assert.equal(run.offer.length, 3)
    const time = run.chainTime
    advance(run, 2)
    assert.equal(run.chainTime, time)
    choose(run, run.offer[0])
  }
  advance(run, 1)
  assert.ok(run.boss)
  assert.equal(run.rows, 20)
  assert.equal(run.clears, 2)
  assert.equal(run.bricks.length, 0)
})

test('chains expire between slow breaks and fire once per six rapid breaks', () => {
  const run = arena(14)
  run.hit(run.bricks[0], 10)
  advance(run, CHAIN_TIME + STEP)
  assert.equal(run.chain, 0)
  for (let i = 0; i < STARFALL * 2; i++) {
    run.hit(run.bricks[i], 10)
    assert.equal(run.stars.length, Math.floor((i + 1) / STARFALL) * 3)
  }
  assert.equal(run.bestChain, 12)
})

test('stars reacquire targets after a clear and survive a save in flight', () => {
  const run = arena(7)
  for (const b of run.bricks.slice(0, 6)) run.hit(b, 10)
  advance(run, 0.3)
  run.hit(run.bricks[0], 10)
  run.tick(STEP)
  const before = run.bricks.reduce((n, b) => n + b.hp, 0)
  const restored = Object.assign(arena(), JSON.parse(JSON.stringify(run)))
  advance(restored, 0.6)
  assert.equal(restored.stars.length, 0)
  assert.equal(
    restored.bricks.reduce((n, b) => n + b.hp, 0),
    before - 6,
  )
  assert.equal(restored.chain, 10)
  assert.equal(restored.clears, 1)
})

test('stars can hit an exposed boss without awarding a board clear', () => {
  const run = arena(6)
  run.startBoss()
  const hp = run.boss.hp
  advance(run, 4.1)
  run.chain = 4
  run.chainTime = CHAIN_TIME
  for (const b of run.bricks) run.hit(b, b.hp)
  advance(run, 1)
  assert.equal(run.boss.hp, hp - 6)
  assert.equal(run.clears, 0)
})
