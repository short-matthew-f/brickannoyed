import { fresh, Run, buy, cost, checkpoint, STEP } from '../game.js'

let seed = 13
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const save = fresh()
let time = 0
for (let i = 0; time < 4000 && i < 100; i++) {
  const run = new Run(save, checkpoint(save.best), undefined, rand)
  let target = 0
  while (!run.over && run.elapsed < 900) {
    if (run.elapsed >= target) {
      const lowest = run.bricks.reduce((a, b) => (a.y > b.y ? a : b), { x: 200, y: 0 })
      run.angle = Math.atan2(lowest.x - 200, 463 - lowest.y) + (rand() - 0.5) * 0.12
      target = run.elapsed + 0.4
    }
    run.tick(STEP)
  }
  time += run.elapsed
  for (;;) {
    const prices = save.levels.map((n, j) => cost(j, n))
    const weights = [
      1 / (1 + save.levels[0]),
      1 / (6 + save.levels[1]),
      1 / (1 + save.levels[2]),
      0.07,
      0.08,
      0.08,
    ]
    const best = prices.map((p, j) => p / weights[j])
    const choice = best.indexOf(Math.min(...best))
    if (!buy(save, choice)) break
  }
  console.log(
    i + 1,
    Math.round(time / 60) + 'm',
    Math.round(run.elapsed) + 's',
    'w' + run.wave,
    run.earned,
    save.levels.join('/'),
    save.coins,
  )
}
