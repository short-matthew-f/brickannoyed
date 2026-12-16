import { choose, capacity, rank, promote } from '../abilities.js'
import { fresh, Run, buy, cost, STEP, available, elevation } from '../game.js'
import { firstWave, worlds } from '../worlds.js'

let seed = Number(process.argv[2]) || 13
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const save = fresh()
let time = 0
for (let i = 0; save.cleared < 10 && i < 200; i++) {
  const run = new Run(save, firstWave(save.stage), undefined, rand)
  let target = 0
  while (!run.over && run.elapsed < 300) {
    if (run.elapsed >= target) {
      const lowest = run.boss || run.bricks.reduce((a, b) => (a.y > b.y ? a : b), { x: 200, y: 0 })
      const x =
        lowest.x +
        (run.boss ? Math.cos(run.bossClock * (0.63 + run.world * 0.045)) * (463 - lowest.y) * 0.12 : 0)
      run.angle = elevation(x, lowest.y) + (rand() - 0.5) * 0.1
      target = run.elapsed + 0.33
    }
    if (run.offer) choose(run, run.offer[0])
    run.tick(STEP)
  }
  time += run.elapsed
  if (run.won) {
    save.equipped = (
      process.argv[3]
        ? process.argv[3].split(',')
        : ['fork', 'flame', 'arc', 'drill', 'venom', 'echo', 'chill', 'seek']
    )
      .filter((id) => rank(save, id))
      .slice(0, capacity(save))
    for (const id of save.equipped) promote(save, id)
  }
  for (;;) {
    const weights = [
      1 / (1 + save.levels[0]),
      1 / (6 + save.levels[1]),
      1 / (1 + save.levels[2]),
      0.07,
      0.08,
      0.08,
      0.03,
      0.024,
      0.035,
      0.035,
      0.06,
      0.05,
      0.06,
      0.045,
      0.075,
      0.09,
      0.18,
      0.055,
      0.025,
      0.015,
      0.055,
      0.07,
      0.13,
      0.1,
      0.08,
      0.045,
    ]
    const best = save.levels.map((n, j) => (available(save, j) ? cost(j, n) / weights[j] : Infinity))
    if (!buy(save, best.indexOf(Math.min(...best)))) break
  }
  if (run.won || i % 10 === 9)
    console.log(
      i + 1,
      Math.round(time / 60) + 'm',
      worlds[run.world].name,
      run.won
        ? 'WIN'
        : run.boss
          ? Math.round((run.boss.hp / run.boss.max) * 100) + '% left'
          : 'Wave ' + run.wave,
      run.earned,
      save.levels.join(''),
      save.coins,
    )
}
if (save.cleared < 10) process.exitCode = 1
