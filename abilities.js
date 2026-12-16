// Two unlocks per boss. The order also determines their place in the collection.
export const passives = {
  fork: ['Split Shot', (n) => 'First hit spawns two balls at ' + (30 + n * 10) + '% damage.'],
  seek: ['Ricochet', (n) => 20 + n * 15 + '% chance to turn toward another brick after a hit.'],
  chill: [
    'Freeze',
    (n) => 'Freeze targets for ' + (n + 1) + 's. Frozen bricks skip one drop and take +20% damage.',
  ],
  shatter: ['Shatter', (n) => 'Frozen kills scatter ' + (2 + n * 2) + ' shards. Hits can also freeze.'],
  flame: ['Burn', (n) => 'Ignite targets for 3s. Each second deals ' + (15 + n * 10) + '% of the hit.'],
  blast: [
    'Explosion',
    (n) => 'Nearby bricks take ' + (20 + n * 20) + '% damage. Burning bricks spread fire on death.',
  ],
  drill: ['Penetration', (n) => 'Pass through ' + n + ' brick' + (n > 1 ? 's' : '') + ' before bouncing.'],
  returning: [
    'Boomerang',
    (n) => 'Reverse once after ' + (1.2 - n * 0.15).toFixed(2) + 's with +' + n * 25 + '% damage.',
  ],
  midas: ['Midas Touch', (n) => n * 3 + '% chance per brick to turn it into treasure worth 10× coins.'],
  gambler: ['Gambler', (n) => 'Each ball rolls between 50% and ' + (250 + n * 50) + '% damage.'],
  arc: [
    'Chain Lightning',
    (n) => 'Lightning jumps to ' + (1 + n) + ' nearby targets. Frozen targets extend its reach.',
  ],
  charge: ['Overcharge', (n) => 'Every ' + (6 - n) + ' hits on a target discharge a shockwave.'],
  venom: [
    'Poison',
    (n) => 'Stack ' + (3 + n * 2) + ' doses, weaken armor and pass poison to neighbors on death.',
  ],
  parasite: ['Parasite', (n) => n * 8 + '% chance to lodge a ball for 3 pulses, then burst out.'],
  moon: ['Satellite', (n) => 'An orbiting moon deals ' + (20 + n * 15) + '% damage on contact.'],
  combo: ['Momentum', (n) => 'Gain ' + (5 + n * 5) + '% damage per bounce, up to 10 bounces.'],
  echo: ['Echo', (n) => 'Repeat your shots after a short delay at ' + (20 + n * 10) + '% damage.'],
  recursive: [
    'Recursive Split',
    (n) => 'Split twice at ' + (25 + n * 10) + '% power. Stacks with Split Shot.',
  ],
  gravity: [
    'Black Hole',
    (n) => 'Kills can form a gravity well for ' + (2 + n) + 's that bends passing shots.',
  ],
  orbit: [
    'Singularity',
    (n) => 'Trap balls in orbit for ' + (1 + n * 0.5) + 's. Kills also open gravity wells.',
  ],
}
export const ids = Object.keys(passives)
export const capacity = (s) => 3 + Math.min(3, Math.floor(s.cleared / 3))
export const rank = (s, id) =>
  ids.indexOf(id) >= 0 && ids.indexOf(id) < s.cleared * 2 ? s.ranks[id] || 1 : 0
export function equip(s, id) {
  if (!rank(s, id)) return false
  const i = s.equipped.indexOf(id)
  if (i >= 0) s.equipped.splice(i, 1)
  else if (s.equipped.length < capacity(s)) s.equipped.push(id)
  else return false
  return true
}
export function promote(s, id) {
  const n = rank(s, id)
  if (!n || n >= 3 || s.cores < n * 2) return false
  s.cores -= n * 2
  s.ranks[id] = n + 1
  return true
}
export const cards = {
  heavy: ['Heavy Impact', '+20% damage, rounded up.', 'Common'],
  rapid: ['Quick Draw', '+15% fire rate.', 'Common'],
  lucky: ['Lucky Seven', 'Every seventh ball deals 5× damage.', 'Rare'],
  revenge: ['Revenge', 'Up to +80% damage near the danger line.', 'Common'],
  pinball: ['Pinball', '40% chance to bounce off the floor once.', 'Rare'],
  insurance: ['Insurance', 'Remove the first brick to cross the line.', 'Common'],
  wind: ['Second Wind', 'Push back three rows on defeat, once.', 'Epic'],
  breeder: ['Breeder', 'Gain a ball per 20 more kills, up to five.', 'Rare'],
  beam: ['Orbital Cannon', 'Every 100 impacts blast a full column.', 'Epic'],
  grow: ['Growing Ball', 'Each bounce adds size and damage.', 'Rare'],
  execute: ['Execute', 'Finish targets below 12% health.', 'Rare'],
  trail: ['Afterimage', 'Shots leave damaging trails for 0.3s.', 'Rare'],
  shards: ['Shrapnel', 'Kills launch three shards. Add Burn to ignite them.', 'Rare'],
  fuse: ['Time Bomb', 'Every tenth target hit explodes after 1s.', 'Rare'],
  pull: ['Gravity', 'Curve shots toward nearby bricks.', 'Common'],
  forked: ['Forked Lightning', 'Lightning jumps to two extra targets.', 'Rare', 'arc'],
  multiverse: ['Multiverse', 'Split balls can split one more time.', 'Epic', 'fork'],
  inferno: ['Inferno', 'Fire spreads and nearby flames boost damage.', 'Epic', 'flame'],
  zero: ['Absolute Zero', 'Frozen hits can freeze a whole row.', 'Epic', 'chill'],
  storm: ['Thunderstorm', 'Strike the strongest target every 2s.', 'Epic', 'arc'],
  plague: ['Plague', 'Poison spreads every second.', 'Epic', 'venom'],
  volley: ['Extra Ball', 'Add one ball to each volley.', 'Common'],
}
// A run can also borrow one of the distinctive powers before its boss is beaten.
export const trials = [
  'fork',
  'drill',
  'arc',
  'flame',
  'chill',
  'venom',
  'moon',
  'gravity',
  'combo',
  'echo',
]
for (const id of trials) cards[id] = [passives[id][0], passives[id][1](1), 'Rare']
export const combinations = [
  ['fork', 'drill', 'Split shots inherit penetration.'],
  ['chill', 'arc', 'Frozen bricks conduct lightning twice as far.'],
  ['flame', 'chill', 'Thermal shock doubles impact damage.'],
  ['flame', 'shards', 'Shrapnel carries fire.'],
  ['gravity', 'combo', 'Gravity wells put shots into orbit to build momentum.'],
  ['venom', 'fork', 'Split shots spread poison.'],
  ['moon', 'grow', 'Satellites orbit farther as balls grow.'],
  ['pinball', 'echo', 'Echoes can also rebound off the floor.'],
  ['drill', 'arc', 'Every pierce launches a new chain.'],
]
export function offer(r) {
  const list = Object.keys(cards).filter((id) => {
    if (r.skills[id] || (r.boss && ['insurance', 'breeder', 'zero'].includes(id))) return false
    if (id === 'execute' && r.save.ball === 6) return false
    return !cards[id][3] || r.skills[cards[id][3]]
  })
  const pick = (pool) => pool[Math.floor(r.random() * pool.length)]
  const unique = (pool) => pool.filter((id) => !r.offer.includes(id))
  r.offer = []
  // Always offer at least one new mechanic or evolution while there are any.
  const mechanics = list.filter((id) => trials.includes(id) || cards[id][3])
  if (mechanics.length) r.offer.push(pick(mechanics))
  while (r.offer.length < 3) {
    const pool = unique(list)
    r.offer.push(pick(pool.length ? pool : unique(['heavy', 'rapid', 'volley'])))
  }
  r.event('choice')
}
export function choose(r, id) {
  if (!r.offer?.includes(id)) return false
  r.skills[id] = (r.skills[id] || 0) + 1
  r.picks.push(id)
  if (id === 'breeder') r.breederStart = r.broken
  r.offer = null
  return true
}
export function startingSkills(save) {
  return Object.fromEntries(save.equipped.map((id) => [id, rank(save, id)]))
}
