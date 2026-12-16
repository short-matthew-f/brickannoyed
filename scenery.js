// Low resolution backdrops shared by the phone playfield and the outer sky.
export function landscape(c, w, h, theme, inside = false) {
  const { id, accent, sky, field } = theme
  let seed = 51 + id
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const box = (x, y, width, height, color) => {
    c.fillStyle = color
    c.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height))
  }
  function disc(x, y, r, color) {
    for (let j = -r; j <= r; j++) {
      const dx = Math.round(Math.sqrt(r * r - j * j))
      box(x - dx, y + j, 2 * dx + 1, 1, color)
    }
  }
  const floor = h * 0.89
  const unit = h / 220
  const moonX = inside ? w * 0.19 : w * 0.135,
    moonY = h * 0.52
  const r = Math.round(13 * unit)
  if (id === 9) {
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8
      for (let j = r; j < r * 2.5; j++)
        box(moonX + Math.cos(a) * j, moonY + Math.sin(a) * j, 1, 1, accent + '88')
    }
    disc(moonX, moonY, r + 2, accent)
    disc(moonX, moonY, r, '#090b22')
  } else if ([0, 1, 4, 5, 6].includes(id)) {
    disc(moonX, moonY, r, accent)
    if (id === 0 || id === 1) disc(moonX + r * 0.45, moonY - r * 0.35, r - 1, field)
    if (id === 5) for (let i = 0; i < r; i += 3) box(moonX - r, moonY + i, 2 * r, 1, sky)
  }
  for (let layer = 0; layer < 2; layer++) {
    const color = layer ? field : sky
    const ground = floor + (layer ? 1 : -0.06 * h)
    for (let x = 0; x < w; x++) {
      const y = ground + Math.sin(x * 0.046 + id + layer) * 5 + Math.cos(x * 0.09) * 2
      box(x, y, 1, h, color)
      if (id === 0 || id === 6) {
        if (rand() > 0.22) continue
        const size = unit * (8 + rand() * 21)
        box(x, y - size, 2, size + 3, color)
        if (id === 0) {
          for (let j = 0; j < size; j++) {
            const dx = Math.floor(j * 0.22 * (0.45 + rand() * 0.6))
            box(x - dx, y - size + j, 1 + 2 * dx, 1, color)
          }
        } else {
          const n = Math.ceil(size * 0.25)
          disc(x, y - size, n, color)
          box(x - n - 2, y - size, 2 * n + 5, 3, color)
          box(x - n * 0.6, y - size - 2, 2, 1, accent)
          box(x + 1, y - size - 4, 1, 2, accent)
        }
      }
    }
    for (let x = 0; x < w; x += Math.ceil(unit * (8 + rand() * 10))) {
      const base = ground + 6,
        n = Math.round(unit * (13 + rand() * 32))
      switch (id) {
        case 1:
        case 8: {
          const k = id === 1 ? 0.6 : 0.19
          for (let j = 0; j < n; j++) {
            const d = id === 1 ? Math.round(j * k) : Math.round(Math.min(j * 0.48, n * k))
            box(x - d, base - n + j, 2 * d + 1, 1, color)
            box(x, base - n + j, d, 1, accent + '55')
            if (j < n * 0.22) box(x - d, base - n + j, d + 1, 1, accent)
          }
          break
        }
        case 2:
          for (let j = 0; j < n; j++) {
            const d = Math.floor(j * 0.72 + 3)
            box(x - d, base - n + j, 2 * d, 1, color)
            box(x + Math.sin(j * 0.4) * 3, base - n + j, 2, 1, accent)
          }
          for (let j = 0; j < 6; j++) box(x + rand() * 15 - 8, base - n - rand() * 22, 1, 2, accent)
          break
        case 3:
          for (let j = 0; j < n; j++) {
            const a = x + Math.sin(j * 0.22) * 2
            box(a, base - j, 3, 2, color)
            if (j % 9 === 0) box(a - 5, base - j - 4, 6, 5, color)
          }
          disc(x + 3, base - n - 7, 2, accent)
          disc(x + 3, base - n - 7, 1, field)
          break
        case 4:
          if (rand() > 0.48) break
          for (let j = 0; j < n; j++) {
            box(x - j, base - n + j, 2 * j, 1, color)
            box(x + j * 0.2, base - n + j, j * 0.8, 1, accent + '66')
          }
          x += n
          break
        case 5:
          box(x, base - n, 13, n, color)
          box(x + 4, base - n - 3, 5, 4, color)
          for (let j = 3; j < n - 8; j += 4)
            for (let i = 2; i < 12; i += 4) if (rand() < 0.45) box(x + i, base - n + j, 2, 2, accent)
          break
        case 7:
          disc(x, base - n * 0.46, Math.ceil(n * 0.5), color)
          if (rand() < 0.28) {
            const a = base - n - 27
            for (let i = 0; i < 28; i++) box(x - i * 0.5 + (i < 12 ? 0 : 4), a + i, 2, 1, accent)
          }
          break
        case 9:
          box(x, base - n, 6, n, color)
          box(x - 1, base - n, 8, 3, color)
          box(x + 2, base - n + 3, 1, n * 0.5, accent + '88')
      }
    }
  }
}

// Each silhouette is mirrored at the center of the sprite.
const bosses = [
  [
    '....w....y',
    '....yy..yy',
    '....yyyyyy',
    '..bbbbbbbb',
    '..aaawaaay',
    '.aaaakkkkk',
    'baakkwwkkk',
    'bbaakkwwkk',
    '.bbbaaaaaa',
    '..bbbayaya',
    '...bbbaaaa',
  ],
  [
    '...ww.....',
    '...waw.aaa',
    '...waaaaaa',
    'b.aaaaaaaw',
    'bbaaaaaaaa',
    '.baakkkaaa',
    '.baawkkkaa',
    '..bwbaaaak',
    '...wbaaaaa',
    '...w.bbbbb',
    '..w.......',
  ],
  [
    'w........y',
    'aw......yy',
    'baaw.ayyyy',
    '.baaayyyaa',
    '.bbbaaaaak',
    '..bbkkkaak',
    '.bbaayyykk',
    '.bbaaaaaaa',
    '..bbaakkwk',
    '...bbbakak',
    '....bbbaaa',
  ],
  [
    '.......www',
    '.....wwaaa',
    '....waaaaa',
    '...waaaaaa',
    '..aakkkaaa',
    '..bakwwkaa',
    '.bbaaaaaaa',
    '.baaaabbba',
    'baabbaa.bb',
    'ba...ba..b',
    '.ba..ab...',
  ],
  [
    '.......aaw',
    '..y...ayya',
    '..by.bayyy',
    '.aabybaaaa',
    '.aaabbbkaa',
    'aawaaabkww',
    'baaaaabaaa',
    'baaaaabbaa',
    '.baaabb.aa',
    '.bbb.b..ab',
    '....b...b.',
  ],
  [
    '.y......ww',
    '..a..aaaaa',
    '..a.bbbbba',
    'a.bbbwwwww',
    'abbakkkkkk',
    'abaabwwaak',
    'abaabwwaak',
    'abbaakkkkk',
    '..bbbaaaaa',
    '..a..bbbbb',
    '.y........',
  ],
  [
    '.......wwa',
    '.....wwaaa',
    '...aaaayyy',
    '..aawaaayy',
    '.awwwaaaaa',
    'baaaaaaaaa',
    'bbbbbbbbbb',
    '....wkaaaa',
    '....wkaaak',
    '....aaaaaa',
    '...bbbaaaa',
  ],
  [
    '......waaa',
    '..ww.waaaa',
    '.waaaaaaaa',
    'waaaaaaaak',
    'aabkkkaaak',
    '.baayykkkb',
    '..baaaaabb',
    '...bbbbbbb',
    '..yy..y...',
    '.yy..y....',
    'y.........',
  ],
  [
    '.........w',
    '...w....wa',
    '..waa..waa',
    '..waaa.waa',
    '..waaaawaa',
    '.waaakkkka',
    'bbaaaawwak',
    '.bbaaaawkk',
    '..bbbbaaaa',
    '....bbbbaa',
    '......bbbb',
  ],
  [
    '.a......ay',
    '..aa..aayy',
    '..bayyaaaa',
    '...baakkkk',
    'a.bbakkyyy',
    'aabbakywwk',
    '.baaakkyyy',
    '..bbaakkkk',
    '...bbaaaaa',
    '..bb..aayy',
    '.b......by',
  ],
]
export function bossSprite(c, theme, flash) {
  const colors = { a: theme.accent, b: theme.sky, w: '#fffdea', y: '#ffd04a', k: '#0b0924' }
  bosses[theme.id].forEach((row, y) => {
    for (let i = 0; i < 20; i++) {
      const key = row[i < 10 ? i : 19 - i]
      if (!colors[key]) continue
      c.fillStyle = flash && key === 'a' ? '#fff8db' : colors[key]
      c.fillRect(i * 5, y * 5, 5, 5)
    }
  })
}
export function planetIcon(theme) {
  const canvas = document.createElement('canvas')
  canvas.width = 20
  canvas.height = 16
  const c = canvas.getContext('2d')
  for (let y = -7; y <= 7; y++)
    for (let x = -9; x <= 9; x++) {
      const d = Math.hypot(x, y)
      const band = Math.sin(theme.id + y + x * 0.35) * 1.6
      let color = Math.hypot(x + 2, y + 3) + band > 7 ? theme.sky : theme.accent
      if (x + y < -7) color = '#fff7d0'
      if (d > 7.5) color = null
      if (theme.id % 2 === 0 && Math.abs(y + x * 0.34 - 1) < 1 && d > 3) color = '#ffdb86'
      if (!color) continue
      c.fillStyle = color
      c.fillRect(x + 10, y + 8, 1, 1)
    }
  return canvas
}
