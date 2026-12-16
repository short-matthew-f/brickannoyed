import {
  passives,
  cards,
  capacity,
  choose,
  ids,
  rank,
  equip,
  promote,
  combinations,
  startingSkills,
} from './abilities.js?v=0ddd7d5775e2'
import { badge } from './badges.js?v=0ddd7d5775e2'
import { worlds, firstWave, research, pickups } from './worlds.js?v=0ddd7d5775e2'
import { planetIcon, bossSprite } from './scenery.js?v=0ddd7d5775e2'
import {
  Run,
  STEP,
  CHAIN_TIME,
  STARFALL,
  fresh,
  upgrades,
  buy,
  cost,
  migrate,
  elevation,
  specials,
} from './game.js?v=0ddd7d5775e2'
import { logo, icon } from './art.js?v=0ddd7d5775e2'
import { render, mark } from './draw.js?v=0ddd7d5775e2'
import { paintSky } from './sky.js?v=0ddd7d5775e2'

const $ = (id) => document.getElementById(id)
const key = 'brickannoyed-v1'
let save = fresh()
try {
  save = migrate(JSON.parse(localStorage.getItem(key)))
} catch {}
function persist() {
  if (run) save.current = mode === 'play' || mode === 'paused' ? { ...run, save: undefined } : null
  try {
    localStorage.setItem(key, JSON.stringify(save))
  } catch {}
}
const field = $('field'),
  dialog = document.querySelector('dialog'),
  board = render(field)
let run,
  mode = 'ready',
  noticeTime = 0,
  shownWave = -1
const pad = (x) => String(x).padStart(2, '0')
const compact = (x) => (x < 100000 ? x : Math.floor(x / 1000) + 'k')
logo($('title'))
document.querySelectorAll('[data-icon]').forEach((e) => e.append(icon(e.dataset.icon)))
function soundIcon() {
  $('audio').replaceChildren(icon(save.sound ? 'sound' : 'mute'))
  $('audio').ariaLabel = save.sound ? 'Mute' : 'Enable sound'
}
soundIcon()
function hud() {
  const set = (id, n) => {
    if ($(id).textContent !== String(n)) $(id).textContent = n
  }
  const ready = mode === 'ready'
  const label = ready ? 'Passives' : 'Build'
  if ($('skills').textContent !== label) {
    $('skills').textContent = label
    gem($('skills'))
  }
  if (shownWave !== run.wave) {
    shownWave = run.wave
    const w = worlds[run.world]
    const label = run.endless ? 'Endless' : pad(w.id + 1) + ' · ' + w.name
    $('worldName').replaceChildren(planetIcon(w), label)
    $('route').replaceChildren()
    if (!run.endless) {
      for (let n = 0; n < 5; n++) {
        const pip = document.createElement('i')
        if (run.wave - firstWave(w.id) >= n) pip.className = 'on'
        $('route').append(pip)
      }
      $('route').append(icon('angry'))
    }
  }
  set('wave', pad(run.wave))
  set('best', pad(save.best))
  set('coins', compact(save.coins + (run.over ? 0 : run.earned)))
  if ($('status').hidden !== (mode === 'ready')) $('status').hidden = mode === 'ready'
  if ($('hint').hidden !== (mode !== 'ready')) $('hint').hidden = mode !== 'ready'
  set('damage', run.damage + ' DMG')
  set('balls', '×' + run.count)
  set('timerLabel', run.boss ? 'Boss' : run.freeze > 0 ? 'Frozen' : run.boost > 0 ? 'Boost' : 'Drop')
  $('timer').firstElementChild.style.transform =
    'scaleX(' + Math.max(0, run.boss ? run.boss.hp / run.boss.max : run.untilDrop / run.delay) + ')'
}
function reset() {
  mode = 'ready'
  run = new Run(save, firstWave(save.stage), onEvent)
  shownWave = -1
  resize()
  $('notice').hidden = true
  hud()
  board.draw(run, true, 1)
}
function resize() {
  const w = worlds[run.world]
  document.querySelector('main').style.setProperty('--accent', w.accent)
  paintSky($('sky'), $('cabinet').offsetWidth, w)
  board.size(run.world)
  if (run) board.draw(run, mode === 'ready')
}
const coreColor = '#bc96ff'
const rarity = { Common: '#5fe6ca', Rare: '#72bdff', Epic: '#e59aff' }
reset()
if (save.current) {
  Object.assign(run, save.current)
  shownWave = -1
  resize()
  mode = 'play'
  hud()
  if (!save.current.pulses) run.pulses = Math.floor(run.elapsed)
  if (run.offer) mode = 'paused'
  else pause()
}
window.addEventListener('pagehide', persist)
new ResizeObserver(resize).observe(field)
window.addEventListener('resize', resize)
document.fonts.ready.then(resize)
$('pause').append(icon('pause'))
let audio,
  lastTone = 0,
  lastChime = -Infinity
const scale = [392, 440, 523, 659, 784, 1047]
function enableSound() {
  if (!save.sound || !window.AudioContext) return
  audio ??= new AudioContext()
  if (audio.state !== 'running') audio.resume().catch(() => {})
}
function beep(freq, end, length, volume = 0.035, wave = 'square', delay = 0) {
  if (!audio || !save.sound || audio.state !== 'running') return
  const now = audio.currentTime + delay
  const osc = audio.createOscillator(),
    gain = audio.createGain()
  osc.type = wave
  osc.frequency.setValueAtTime(freq, now)
  osc.frequency.exponentialRampToValueAtTime(end, now + length)
  gain.gain.setValueAtTime(volume, now)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + length)
  osc.connect(gain).connect(audio.destination)
  osc.start(now)
  osc.stop(now + length)
}
$('audio').onclick = () => {
  save.sound = !save.sound
  soundIcon()
  enableSound()
  beep(640, 880, 0.11)
  persist()
}
function announce(title, subtitle = '') {
  $('notice').innerHTML = title + (subtitle ? '<small>' + subtitle + '</small>' : '')
  $('notice').hidden = false
  noticeTime = subtitle ? 2.2 : 0.85
}
function onEvent(name, b) {
  switch (name) {
    case 'choice':
      draft()
      break
    case 'rescue':
      announce('Second Wind')
      break
    case 'break':
      board.burst(b)
      if (performance.now() - lastTone > 45) {
        const tone = scale[Math.max(0, run.chain - 1) % scale.length]
        beep(tone * 1.08, tone, 0.135, 0.03)
        beep(125, 50, 0.085, 0.065, 'triangle')
        lastTone = performance.now()
      }
      break
    case 'starfall':
      board.starfall()
      if (performance.now() - lastChime > 300) {
        for (const [i, note] of [784, 1047, 1319, 1568].entries())
          beep(note, note, 0.26, 0.045, 'triangle', i * 0.063)
        lastChime = performance.now()
      }
      break
    case 'strike':
      board.burst(b, true)
      if (performance.now() - lastTone > 40) beep(620, 90, 0.16, 0.05, 'triangle')
      break
    case 'spark':
      board.spark(b)
      break
    case 'clear':
      board.clear(b)
      beep(784, 784, 0.14, 0.025, 'square', 0.04)
      beep(1175, 1175, 0.21, 0.023, 'square', 0.12)
      break
    case 'fire':
      beep(230, 68, 0.072, 0.027, 'triangle')
      break
    case 'shield':
      beep(880, 200, 0.15)
      break
    case 'hit':
      if (performance.now() - lastTone > 75) {
        beep(135, 95, 0.055, 0.02)
        lastTone = performance.now()
      }
      break
    case 'wave': {
      const unlock = specials.find((s) => s[0] === run.wave)
      announce('Wave ' + pad(run.wave) + (unlock ? ' · ' + unlock[2] : ''), unlock?.[3])
      beep(523, 523, 0.15)
      beep(784, 784, 0.22, 0.03, 'square', 0.1)
      break
    }
    case 'boss':
      announce(worlds[run.world].boss, 'Break the boss before it crosses the line')
      beep(125, 55, 0.65, 0.065, 'sawtooth')
      persist()
      break
    case 'pickup':
      beep(620, 1250, 0.18)
      beep(980, 1480, 0.19, 0.025, 'square', 0.085)
      break
    case 'win':
      mode = 'won'
      $('notice').hidden = true
      for (let i = 0; i < 4; i++) beep(392 * 1.26 ** i, 392 * 1.26 ** i, 0.32, 0.05, 'square', i * 0.105)
      persist()
      shop(run.unlocked ? 'world' : 'ship')
      break
    case 'drop':
      persist()
      beep(95, 42, 0.18, 0.09, 'triangle')
      break
    case 'end':
      beep(330, 100, 0.6, 0.06, 'sawtooth')
      mode = 'lost'
      $('notice').hidden = true
      persist()
      shop()
      break
  }
}

function action(text, func, primary = false) {
  const b = document.createElement('button')
  b.className = primary ? 'action primary' : 'action'
  b.textContent = text
  b.onclick = func
  $('options').append(b)
  return b
}
function menu(title, summary) {
  $('heading').textContent = title
  $('summary').innerHTML = summary
  $('options').replaceChildren()
  if (!dialog.open) dialog.showModal()
}
function resume() {
  if (run.offer) return
  if (mode === 'ready') run.skills = startingSkills(save)
  dialog.close()
  if (mode === 'paused') {
    mode = 'play'
    enableSound()
  }
  prev = performance.now()
}
function pause() {
  if (mode === 'play') mode = 'paused'
  menu(
    'Paused',
    'Wave ' +
      pad(run.wave) +
      ' &nbsp; · &nbsp; ' +
      run.broken +
      ' bricks &nbsp; · &nbsp; ' +
      run.earned +
      ' coins earned',
  )
  $('options').innerHTML =
    `<p>Drag to aim. Tap or shoot falling power-ups.<br>Clear the board for coins and an instant row.<br>Chain ${STARFALL} breaks less than ${CHAIN_TIME}s apart for Starfall.</p>`
  action(mode === 'ready' ? 'Back to game' : 'Resume', resume, true)
  const tools = row('inline')
  tools.append(
    action('Brick guide', guide),
    action('Passives', () => showPassives(pause)),
  )
  if (mode === 'paused') action('Run build', () => showBuild())
  action('Power-ups', () => {
    menu('Power-ups', 'Tap or shoot falling capsules to collect them.')
    for (const [name, desc, color, symbol] of Object.values(pickups)) {
      const line = row('guide', '<span>' + name + '<small>' + desc + '</small></span>')
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 5
      mark(canvas.getContext('2d'), symbol, 0, 0, 1, color)
      line.prepend(canvas)
    }
    action('Back', pause, true)
  })
  action('Upgrades', () => shop())
  if (mode !== 'ready')
    action('End run', () => {
      menu('End run?', 'Keep your ' + run.earned + ' coins and visit upgrades.')
      action('Keep playing', resume, true)
      action('End run & bank coins', () => {
        run.finish(false)
      })
    })
}
function guide() {
  menu('Brick guide', 'Numbers show remaining health.')
  for (const [wave, type, title, desc] of specials) {
    const line = document.createElement('div')
    line.className = 'guide'
    line.innerHTML = '<span>' + title + ' · Wave ' + wave + '<small>' + desc + '</small></span>'
    const symbol = document.createElement('canvas')
    symbol.width = symbol.height = 5
    mark(symbol.getContext('2d'), type, 0, 0, 1, '#ffda72')
    line.prepend(symbol)
    $('options').append(line)
  }
  action('Back', pause, true)
}
function row(className, html = '') {
  const el = document.createElement('div')
  el.className = className
  el.innerHTML = html
  $('options').append(el)
  return el
}
function worldMap(selected = save.stage, back = resume) {
  const active = mode === 'paused'
  const theme = worlds[Math.min(9, selected)]
  const locked = selected > save.cleared
  menu('World map', save.cleared + ' / 10 cleared &nbsp; · &nbsp; ' + save.coins + ' coins')
  const grid = row('mapGrid')
  for (const w of worlds) {
    const tile = document.createElement('button')
    tile.className =
      'routeTile' + (selected === w.id ? ' selected' : '') + (w.id > save.cleared ? ' locked' : '')
    tile.style.setProperty('--planet', w.accent)
    tile.innerHTML =
      '<span>' +
      w.name +
      '<small>' +
      pad(w.id + 1) +
      ' · ' +
      (w.id < save.cleared ? 'Cleared' : w.id === save.cleared ? 'Open' : 'Locked') +
      '</small></span>'
    tile.prepend(planetIcon(w))
    tile.onclick = () => worldMap(w.id, back)
    grid.append(tile)
  }
  if (save.cleared === 10) {
    const endless = action('∞ Endless · Wave 61+', () => worldMap(10, back))
    if (selected === 10) endless.style.color = '#ffc15e'
  }
  const info = row('mapDetail')
  if (selected === 10) info.textContent = 'Survive as long as you can. No bosses or final wave.'
  else {
    const boss = document.createElement('canvas')
    boss.width = 100
    boss.height = 55
    bossSprite(boss.getContext('2d'), theme, false)
    info.append(boss)
    const text = document.createElement('div')
    text.innerHTML =
      '<strong>' +
      theme.boss +
      '</strong> · Wave ' +
      (selected + 1) * 6 +
      '<small>' +
      theme.ball +
      ' ball · ' +
      research[selected * 2][0] +
      '<br>' +
      research[selected * 2 + 1][0] +
      '</small>'
    info.append(text)
  }
  if (!active) {
    const start = action(
      locked
        ? 'Beat ' + worlds[selected - 1].boss + ' to unlock'
        : selected === 10
          ? 'Play endless'
          : 'Play ' + theme.name,
      () => {
        save.stage = selected
        dialog.close()
        reset()
        persist()
      },
      true,
    )
    start.disabled = locked
  }
  const buttons = row('inline')
  buttons.append(
    action('Back', back),
    action('Upgrades', () => shop('world', Math.min(9, selected, save.cleared))),
  )
}
function picker(index, change) {
  const w = worlds[index]
  const line = row(
    'picker',
    '<button aria-label="Previous world">‹</button><span>' +
      pad(index + 1) +
      ' · ' +
      w.name +
      '</span><button aria-label="Next world">›</button>',
  )
  line.querySelector('span').prepend(planetIcon(w))
  line.firstChild.disabled = index === 0
  line.lastChild.disabled = index >= Math.min(save.cleared, 9)
  line.firstChild.onclick = () => change(index - 1)
  line.lastChild.onclick = () => change(index + 1)
}
function shop(tab = 'ship', index = Math.min(9, save.stage)) {
  const active = mode === 'paused'
  const finished = mode === 'lost' || mode === 'won'
  const next = worlds[save.stage]
  const title =
    mode === 'won'
      ? run.world === 9
        ? 'Eclipse clear!'
        : 'World clear!'
      : mode === 'lost'
        ? 'Run over'
        : 'Upgrades'
  menu(
    title,
    (finished
      ? 'Wave ' + pad(run.wave) + ' · +' + run.earned + ' coins · Best chain ' + run.bestChain + ' · '
      : active
        ? 'Buy between runs &nbsp; '
        : 'Permanent boosts &nbsp; ') +
      '<strong>' +
      save.coins +
      ' banked</strong>',
  )
  if (mode === 'won' && run.unlocked)
    row(
      'tip',
      next
        ? 'Unlocked <strong>' + next.name + '</strong> · ' + next.ball + ' ball equipped'
        : 'All ten bosses defeated · Endless unlocked',
    )
  if (mode === 'won') {
    const rewards = ids
      .slice(run.world * 2, run.world * 2 + 2)
      .map((id) => passives[id][0])
      .join(' + ')
    row(
      'tip',
      '<strong>+' +
        run.coreReward +
        ' boss core' +
        (run.coreReward > 1 ? 's' : '') +
        '</strong>' +
        (run.unlocked ? ' · ' + rewards : ''),
    )
  }
  const tabs = row('tabs')
  for (const [id, label] of [
    ['ship', 'Ship'],
    ['world', 'World tech'],
    ['ball', 'Balls'],
  ]) {
    const b = action(label, () => shop(id, id === 'ball' ? save.ball : Math.min(9, save.stage)))
    b.className = id === tab ? 'selected' : ''
    tabs.append(b)
  }
  if (tab !== 'ship') picker(index, (n) => shop(tab, n))
  if (tab === 'ball') {
    const w = worlds[index]
    row(
      'ballInfo',
      '<b style="--orb:' +
        (index ? w.accent : '#e4faff') +
        '"></b>' +
        w.ball +
        '<small>' +
        w.ability +
        '</small>',
    )
    const selected = save.ball === index
    action(selected ? 'Equipped' : 'Equip ' + w.ball, () => {
      save.ball = index
      persist()
      shop(tab, index)
    }).disabled = selected || active
  } else {
    const first = tab === 'ship' ? 0 : 6 + index * 2
    for (let i = first; i < first + (tab === 'ship' ? 6 : 2); i++) {
      const [name, desc, , , max, value] = upgrades[i]
      const level = save.levels[i],
        price = cost(i, level)
      const button = action('', () => {
        if (!buy(save, i)) return
        enableSound()
        beep(523, 784, 0.12)
        beep(1046, 1046, 0.2, 0.03, 'square', 0.09)
        persist()
        shop(tab, index)
        hud()
      })
      button.className = 'upgrade'
      button.disabled = active || save.coins < price
      const change = level >= max ? '' : ' → ' + value(level + 1)
      button.innerHTML =
        '<span>' +
        name +
        '<em>' +
        value(level) +
        change +
        '</em><small>' +
        desc +
        '</small></span><b>' +
        (level >= max ? 'MAX' : price) +
        '</b>'
      button.prepend(icon(['power', 'rapid', 'multi', 'crit', 'blast', 'coin'][i % 6]))
      if (level < max) button.lastElementChild.prepend(icon('coin'))
    }
    if (tab === 'world')
      row('tip', 'World tech stays active in every world.<br>Use the arrows to revisit earlier upgrades.')
  }
  if (tab !== 'ship' && save.cleared < 9)
    row('tip', 'Next unlock · <strong>' + worlds[save.cleared + 1].name + '</strong>')
  const links = row('inline')
  const back = () => shop(tab, index)
  const powers = action('Passives', () =>
    showPassives(back, mode === 'won' ? ids[run.world * 2] : save.equipped[0]),
  )
  gem(powers)
  links.append(
    action('World map', () => worldMap(save.stage, back)),
    powers,
  )
  action(
    active ? 'Back' : next ? 'Play ' + next.name : 'Play endless',
    active
      ? pause
      : () => {
          dialog.close()
          reset()
        },
    true,
  )
}
function gem(parent) {
  parent.prepend(badge('gem', coreColor))
}
function showPassives(back, selected = save.equipped[0] || 'fork') {
  const frozen = mode === 'paused'
  const n = rank(save, selected)
  const slots = capacity(save)
  const i = ids.indexOf(selected)
  const w = worlds[Math.floor(i / 2)]
  const equipped = save.equipped.includes(selected)
  const [name, describe] = passives[selected]
  const full = save.equipped.length >= slots
  menu(
    'Passives',
    '<strong>' +
      save.cores +
      ' boss cores</strong> · ' +
      save.equipped.length +
      ' / ' +
      slots +
      ' equipped',
  )
  const grid = row('abilityGrid')
  for (const [index, id] of ids.entries()) {
    const level = rank(save, id)
    const active = save.equipped.includes(id)
    const b = action('', () => showPassives(back, id))
    b.className =
      'abilityTile' +
      (active ? ' equipped' : '') +
      (selected === id ? ' selected' : '') +
      (level ? '' : ' locked')
    b.setAttribute('aria-label', passives[id][0] + (active ? ' equipped' : level ? '' : ' locked'))
    b.setAttribute('aria-pressed', String(id === selected))
    b.append(badge(id, worlds[Math.floor(index / 2)].accent))
    const tag = document.createElement('small')
    tag.textContent = level ? '•'.repeat(level) : pad(1 + Math.floor(index / 2))
    b.append(tag)
    grid.append(b)
  }
  const info = row(
    'abilityDetail',
    '<span>' +
      name +
      ' <em>' +
      (n ? 'Rank ' + n + ' / 3' : 'Locked') +
      '</em><small>' +
      describe(n || 1) +
      '</small></span>',
  )
  info.prepend(badge(selected, w.accent))
  if (n && !frozen) {
    const buttons = row('inline')
    const toggle = action(
      equipped ? 'Remove' : full ? 'Slots full' : 'Equip',
      () => {
        if (equip(save, selected)) {
          persist()
          showPassives(back, selected)
        }
      },
      !equipped && !full,
    )
    toggle.disabled = !equipped && full
    const up = action(n === 3 ? 'Max rank' : 'Upgrade · ' + 2 * n, () => {
      if (!promote(save, selected)) return
      enableSound()
      beep(460, 1120, 0.24)
      persist()
      showPassives(back, selected)
    })
    if (n < 3) gem(up)
    up.disabled = n === 3 || save.cores < 2 * n
    buttons.append(toggle, up)
    row(
      'tip',
      full && !equipped
        ? 'Remove a passive to make room.'
        : n < 3
          ? 'Next · ' + describe(n + 1)
          : 'Maximum rank reached.',
    )
  } else
    row(
      'tip',
      n
        ? 'Change passives between runs.'
        : 'Beat <strong>' + w.boss + '</strong> in ' + w.name + ' to unlock.',
    )
  row(
    'tip',
    slots < 6
      ? 'Next slot · clear world ' + (slots - 2) * 3 + ' &nbsp; · &nbsp; Replay bosses for cores'
      : 'All slots open · Replay bosses for cores',
  )
  action('Back', back, true)
}
function showBuild(page = 0) {
  const list = Object.keys(run.skills)
  menu(
    'Run build',
    worlds[save.ball].ball +
      ' · ' +
      run.picks.length +
      ' pick' +
      (run.picks.length === 1 ? '' : 's') +
      ' · ' +
      run.clears +
      (run.clears === 1 ? ' clear' : ' clears') +
      ' · Best chain ' +
      run.bestChain,
  )
  if (!list.length)
    row('tip', 'Choose a perk every other wave.<br>Defeat bosses to unlock permanent passives.')
  for (const id of list.slice(page * 6, page * 6 + 6)) {
    const n = run.skills[id]
    const temp = run.picks.includes(id)
    const [name, desc] = temp ? cards[id] : [passives[id][0], passives[id][1](n)]
    const detail = row(
      'guide',
      '<span>' +
        name +
        ' <strong>' +
        (temp ? 'Run only' + (n > 1 ? ' ×' + n : '') : 'Rank ' + n) +
        '</strong><small>' +
        desc +
        '</small></span>',
    )
    detail.prepend(badge(id, temp ? '#8cebff' : coreColor))
  }
  const lines = combinations.filter(([a, b]) => run.skills[a] && run.skills[b])
  if (lines.length)
    row(
      'tip',
      lines
        .map((x) => x[2])
        .slice(0, 2)
        .join('<br>'),
    )
  if (list.length > 6)
    action('More · ' + (page + 1) + ' / ' + Math.ceil(list.length / 6), () =>
      showBuild((page + 1) % Math.ceil(list.length / 6)),
    )
  action('Resume', resume, true)
}
function draft() {
  mode = 'paused'
  left = right = false
  menu('Choose a perk', 'Wave ' + pad(run.wave) + ' · Lasts until this run ends')
  for (const id of run.offer) {
    const [name, text, tier] = cards[id]
    const color = rarity[tier]
    const combo = combinations.find(([a, b]) => (id === a && run.skills[b]) || (id === b && run.skills[a]))
    const btn = action('', () => {
      if (!choose(run, id)) return
      persist()
      resume()
      beep(540, 1080, 0.23)
      announce(
        name,
        run.boss ? 'Defeat ' + worlds[run.world].boss + ' before it crosses the line' : combo?.[2] || '',
      )
    })
    btn.className = 'perkCard'
    btn.style.setProperty('--rarity', color)
    btn.innerHTML =
      '<span><b>' +
      tier +
      (combo ? ' · Combo' : '') +
      '</b>' +
      name +
      '<small>' +
      text +
      '</small>' +
      (combo ? '<em>' + combo[2] + '</em>' : '') +
      '</span><i>›</i>'
    btn.prepend(badge(id, color))
  }
  row(
    'tip',
    'Current build · ' +
      (Object.keys(run.skills)
        .map((id) => cards[id]?.[0] || passives[id][0])
        .slice(-4)
        .join(' · ') || worlds[save.ball].ball + ' ball'),
  )
  persist()
}
$('skills').onclick = () => {
  if (mode === 'ready') showPassives(resume)
  else if (mode === 'play') {
    mode = 'paused'
    showBuild()
  }
}

$('worldBar').onclick = () => {
  if (mode === 'play') mode = 'paused'
  worldMap()
}
$('pause').onclick = pause
dialog.oncancel = (e) => {
  e.preventDefault()
  if (mode === 'won' || mode === 'lost') shop()
  else resume()
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (mode === 'play') pause()
    persist()
  }
})
let pointer = null,
  anchor = null,
  left = false,
  right = false
function begin() {
  if (mode === 'ready') {
    run.skills = startingSkills(save)
    mode = 'play'
    enableSound()
    prev = performance.now()
  }
}
function aim(e) {
  const box = field.getBoundingClientRect()
  const x = ((e.clientX - box.left) * 400) / box.width
  const y = ((e.clientY - box.top) * 500) / box.height
  if (anchor) run.angle = Math.max(-1.26, Math.min(1.26, anchor.angle + (x - anchor.x) * 0.009))
  else run.angle = elevation(x, y)
}
$('cabinet').onpointerdown = (e) => {
  if (
    dialog.open ||
    pointer !== null ||
    !e.isPrimary ||
    e.button !== 0 ||
    $('hud').contains(e.target) ||
    $('skills').contains(e.target) ||
    $('worldBar').contains(e.target)
  )
    return
  if (mode === 'play') {
    const box = field.getBoundingClientRect()
    const drop = run.drops.find(
      (d) =>
        Math.hypot(
          e.clientX - box.left - (d.x * box.width) / 400,
          e.clientY - box.top - (d.y * box.height) / 500,
        ) < 26,
    )
    if (drop) {
      run.collect(drop)
      return
    }
  }
  pointer = e.pointerId
  $('cabinet').setPointerCapture(pointer)
  const box = field.getBoundingClientRect()
  if ((e.clientY - box.top) / box.height > 0.79)
    anchor = { x: ((e.clientX - box.left) * 400) / box.width, angle: run.angle }
  aim(e)
  begin()
}
$('cabinet').onpointermove = (e) => {
  if (!dialog.open && pointer === e.pointerId) aim(e)
}
$('cabinet').onlostpointercapture = () => {
  pointer = anchor = null
}
window.addEventListener('keydown', (e) => {
  if (dialog.open) return
  if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
    pause()
    return
  }
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.code === 'Space') {
    e.preventDefault()
    begin()
    if (e.key === 'ArrowLeft') left = true
    if (e.key === 'ArrowRight') right = true
  }
})
window.addEventListener('keyup', (e) => {
  if (e.key === 'ArrowLeft') left = false
  if (e.key === 'ArrowRight') right = false
})
window.addEventListener('blur', () => {
  left = right = false
})
window.addEventListener('contextmenu', (e) => e.preventDefault())

let prev = performance.now(),
  acc = 0
if (run.offer) draft()
function frame(now) {
  const dt = Math.max(0, Math.min(0.08, (now - prev) / 1000))
  prev = now
  if (mode === 'play') {
    run.angle = Math.max(-1.26, Math.min(1.26, run.angle + (right - left) * dt * 1.7))
    acc += dt
    while (acc >= STEP) {
      run.tick(STEP)
      acc -= STEP
    }
    noticeTime -= dt
    if (noticeTime <= 0 && !$('notice').hidden) $('notice').hidden = true
    board.draw(run, false, dt)
    hud()
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)

if ('serviceWorker' in navigator) {
  const sw = navigator.serviceWorker
  let controlled = !!sw.controller
  sw.addEventListener('controllerchange', () => {
    // A complete new shell has installed. Keep the current run across reloads.
    if (controlled) {
      persist()
      location.reload()
    }
    controlled = true
  })
  sw.register('./sw.js', { updateViaCache: 'none' })
    .then((reg) => {
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) reg.update().catch(() => {})
      })
      return reg.update()
    })
    .catch(() => {})
}
