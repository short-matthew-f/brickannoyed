import { Run, STEP, fresh, upgrades, buy, cost, checkpoint, elevation, specials, interval } from './game.js'
import { logo, icon } from './art.js'
import { render, mark } from './draw.js'
import { paintSky } from './sky.js'

const $ = (id) => document.getElementById(id)
const key = 'brickannoyed-v1'
let save = fresh()
try {
  Object.assign(save, JSON.parse(localStorage.getItem(key)))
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
  chosen = checkpoint(save.best)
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
  set('wave', pad(run.wave))
  set('best', pad(save.best))
  set('coins', compact(save.coins + (run.over ? 0 : run.earned)))
  if ($('status').hidden !== (mode === 'ready')) $('status').hidden = mode === 'ready'
  if ($('hint').hidden !== (mode !== 'ready')) $('hint').hidden = mode !== 'ready'
  set('damage', save.levels[0] + 1 + ' DMG')
  set('balls', '×' + (1 + save.levels[2]))
  set('timerLabel', run.freeze > 0 ? 'Frozen' : run.boost > 0 ? 'Boost' : 'Drop')
  $('timer').firstElementChild.style.transform =
    'scaleX(' + Math.max(0, run.untilDrop / interval(run.wave)) + ')'
}
function reset() {
  mode = 'ready'
  run = new Run(save, chosen, onEvent)
  $('notice').hidden = true
  hud()
  board.draw(run, true, 1)
}
function resize() {
  paintSky($('sky'), $('cabinet').offsetWidth)
  board.size()
  if (run) board.draw(run, mode === 'ready')
}
resize()
reset()
if (save.current) {
  Object.assign(run, save.current)
  mode = 'play'
  hud()
  pause()
}
window.addEventListener('pagehide', persist)
new ResizeObserver(resize).observe(field)
window.addEventListener('resize', resize)
document.fonts.ready.then(resize)
$('pause').append(icon('pause'))
let audio,
  lastTone = 0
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
    case 'break':
      board.burst(b)
      if (performance.now() - lastTone > 45) {
        beep(360 + b.tier * 70, 920, 0.105, 0.026)
        lastTone = performance.now()
      }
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
    case 'drop':
      persist()
      beep(95, 42, 0.18, 0.09, 'triangle')
      break
    case 'end':
      beep(330, 100, 0.6, 0.06, 'sawtooth')
      mode = 'lost'
      chosen = checkpoint(save.best)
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
    '<p>Tap or drag to steer. Your ship fires automatically.<br>Break the bricks before they cross the red line.</p>'
  action(mode === 'ready' ? 'Back to game' : 'Resume', resume, true)
  action('Brick guide', guide)
  action('Upgrades', shop)
  if (mode !== 'ready')
    action('End run', () => {
      menu('End run?', 'Keep your ' + run.earned + ' coins and visit upgrades.')
      action('Keep playing', resume, true)
      action('End run & bank coins', () => {
        run.over = true
        save.coins += run.earned
        onEvent('end')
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
function shop() {
  const active = mode === 'paused'
  menu(
    mode === 'lost' ? 'Run over' : 'Upgrades',
    (mode === 'lost'
      ? 'Wave ' + pad(run.wave) + ' · +' + run.earned + ' coins &nbsp; '
      : active
        ? 'Buy between runs &nbsp; '
        : 'Permanent boosts &nbsp; ') +
      '<strong>' +
      save.coins +
      ' banked</strong>',
  )
  upgrades.forEach(([name, desc, , , max, value], i) => {
    const level = save.levels[i],
      price = cost(i, level)
    const button = action('', () => {
      if (!buy(save, i)) return
      enableSound()
      beep(523, 784, 0.12)
      beep(1046, 1046, 0.2, 0.03, 'square', 0.09)
      persist()
      shop()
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
    button.prepend(icon(['power', 'rapid', 'multi', 'crit', 'blast', 'coin'][i]))
    if (level < max) button.lastElementChild.prepend(icon('coin'))
  })
  const highest = checkpoint(save.best)
  if (highest > 1 && !active) {
    const picker = document.createElement('div')
    picker.id = 'startWave'
    picker.innerHTML =
      '<button aria-label="Earlier checkpoint">‹</button>Start at wave ' +
      chosen +
      '<button aria-label="Later checkpoint">›</button>'
    picker.firstElementChild.disabled = chosen === 1
    picker.lastElementChild.disabled = chosen === highest
    picker.firstElementChild.onclick = () => {
      chosen -= 5
      shop()
    }
    picker.lastElementChild.onclick = () => {
      chosen += 5
      shop()
    }
    $('options').append(picker)
  }
  action(
    active ? 'Back' : mode === 'ready' ? 'Play' : 'Play again',
    active
      ? pause
      : () => {
          dialog.close()
          reset()
        },
    true,
  )
}
$('pause').onclick = pause
dialog.oncancel = (e) => {
  e.preventDefault()
  if (mode !== 'lost') resume()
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
  if (dialog.open || pointer !== null || !e.isPrimary || e.button !== 0 || $('hud').contains(e.target))
    return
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
  const controlled = !!sw.controller
  sw.addEventListener('controllerchange', () => {
    // A complete new shell has installed. Keep the current run across reloads.
    if (controlled) {
      persist()
      location.reload()
    }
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
