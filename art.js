const palette = {
  '.': '',
  k: '#100e29',
  w: '#fffdeb',
  s: '#a7b4eb',
  d: '#4b5293',
  b: '#5b88ff',
  u: '#263970',
  c: '#48eced',
  t: '#2693ba',
  m: '#a0fffc',
  r: '#fa475d',
  p: '#ff9591',
  v: '#9f2453',
  y: '#ffce42',
  l: '#fff79e',
  o: '#f48a26',
  a: '#a74a29',
  g: '#65f3a2',
  h: '#258f75',
}
const patterns = {
  angry: [
    '..kkkkkkkkkkkkkk..',
    '.kppppppppppppppk.',
    'kprrrrrrrrrrrrrrrk',
    'kprrrrrrrrrrrrrrvk',
    'krrkkrrrrrrrrkkrrk',
    'krrwwkkrrrrkkwwrvk',
    'krrwwkkkrrkkkwwrvk',
    'krrrwwkkrrkkwwrrvk',
    'krrrrrrrrrrrrrrrvk',
    'krrrrrrkkkkrrrrvvk',
    '.kvvvvvvvvvvvvvvk.',
    '..kkkkkkkkkkkkkk..',
  ],
  sound: [
    '.......w......',
    '......ww...w..',
    '.....www....w.',
    '....wwww.w..w.',
    'wwwwwwww..w..w',
    'wwwwwwww..w..w',
    'wwwwwwww..w..w',
    'wwwwwwww..w..w',
    '....wwww.w..w.',
    '.....www....w.',
    '......ww...w..',
    '.......w......',
  ],
  mute: [
    '.......s......',
    '......ss......',
    '.....sss......',
    '....ssss......',
    'ssssssss.r...r',
    'ssssssss..r.r.',
    'ssssssss...r..',
    'ssssssss..r.r.',
    '....ssss.r...r',
    '.....sss......',
    '......ss......',
    '.......s......',
  ],
  pause: [
    '.wwww..wwww.',
    '.wwww..wwww.',
    '.wwww..wwww.',
    '.wwww..wwww.',
    '.wwww..wwww.',
    '.wwww..wwww.',
    '.wwww..wwww.',
    '.wwww..wwww.',
    '.wwww..wwww.',
    '.ssss..ssss.',
  ],
  wave: [
    '....mmm.....',
    '...mcccm....',
    '..mcccccm...',
    '.mcccccccm..',
    'mcccccccccm.',
    'ttttttttttt.',
    '............',
    '....ccc.....',
    '...ccccc....',
    '..ccccccc...',
    '.ccccccccc..',
    'ccccccccccc.',
    'ttttttttttt.',
  ],
  coin: [
    '....ooooo....',
    '..ooyyyyloo..',
    '.oyyllllllyo.',
    '.oyloooooyyo.',
    'oylooyyyoooyo',
    'oylooyyyoooyo',
    'oylooyyyoooyo',
    'oyyooyyyoooyo',
    'oyyooyyyoooyo',
    '.oyyoooooyoa.',
    '.ooyyyyyyyoa.',
    '..aoyyyyooa..',
    '....aaaaa....',
  ],
  cup: [
    '..lllllllll..',
    '..ylyyyyyyo..',
    'llylyyyyyyoll',
    'y.ylyyyyyyo.y',
    'y.yyyyyyyyo.y',
    'oyoyyyyyyooyo',
    '.ooyyyyyyoo..',
    '...oyyyyyo...',
    '....oyyyo....',
    '.....oyo.....',
    '.....oyo.....',
    '...yyyyyyy...',
    '..ooooooooo..',
  ],
  power: [
    '......yy..',
    '.....lyy..',
    '....lyy...',
    '...lyyy...',
    '..lyyy....',
    '.lyyyyyyyy',
    'yyyyyyyyo.',
    '....yyyo..',
    '....yyo...',
    '...yyo....',
    '...yo.....',
    '..yo......',
  ],
  rapid: [
    '..cc..cc...',
    '...cc..cc..',
    '....cc..cc.',
    '.....cc..cc',
    '....cc..cc.',
    '...cc..cc..',
    '..cc..cc...',
  ],
  multi: [
    '.....www.....',
    '....wwwww....',
    '....wwwws....',
    '.....sss.....',
    '.............',
    '..www...www..',
    '.wwwww.wwwww.',
    '.wwwws.wwwws.',
    '..sss...sss..',
  ],
  crit: [
    '.....pp.....',
    '..p..rr..p..',
    '...rrrrrr...',
    '..rrrwwrrr..',
    'prrrwwwwrrrp',
    '.rrwwwwwwrr.',
    'prrrwwwwrrrp',
    '..rrrwwrrr..',
    '...rrrrrr...',
    '..p..rr..p..',
    '.....pp.....',
  ],
  blast: [
    '.....oo.....',
    '.o...yy...o.',
    '..yyyyyyyy..',
    '..oyyyyyyo..',
    '..yyylllyy..',
    'oyyylllllyyo',
    'oyyylllllyyo',
    '..yyylllyy..',
    '..oyyyyyyo..',
    '..yyyyyyyy..',
    '.o...yy...o.',
    '.....oo.....',
  ],
  hand: [
    '....kk.......',
    '...kwwk......',
    '...kwwk......',
    '...kwwk......',
    '...kwwkkk....',
    '...kwwkwwkk..',
    '.kkkwwkwwkwk.',
    'kwwkwwwwwwwwk',
    'kwwwwwwwwwwwk',
    '.kwwwwwwwwwsk',
    '..kwwwwwwwwsk',
    '...kswwwwwsk.',
    '...ksssssssk.',
    '....kkkkkkk..',
  ],
  ship: [
    '...........kkk...........',
    '..........kwwwk..........',
    '.........kwwwwwk.........',
    '.........kwmmmwk.........',
    '........kwwcccwwk........',
    '........kwctttcwk........',
    '...kk...kwctutcwk...kk...',
    '..kwk..kswttuttwsk..kwk..',
    '..kwkkkswwuuuuuwsskkkwk..',
    '.kwwsswwwsbbbbbswwwsswwk.',
    '.kwbbbswsdbbbbbdswsbbbwk.',
    'kwbbbbbdduuuuuuuddbbbbbwk',
    'kssbuukkkwssssswkkkuubssk',
    'kbuukk..kddbbbddk..kkuubk',
    'kkkk....kkkdddkkk....kkkk',
    '..........kyyyk..........',
    '..........kolok..........',
    '...........kyk...........',
    '............o............',
  ],
}
export function sprite(c, name, x, y, scale = 1) {
  const rows = patterns[name]
  for (let i = 0; i < rows.length; i++)
    for (let j = 0; j < rows[i].length; j++) {
      const fill = palette[rows[i][j]]
      if (fill) {
        c.fillStyle = fill
        c.fillRect(x + j * scale, y + i * scale, scale, scale)
      }
    }
}
export function icon(name) {
  const canvas = document.createElement('canvas')
  canvas.width = patterns[name][0].length
  canvas.height = patterns[name].length
  canvas.ariaHidden = true
  sprite(canvas.getContext('2d'), name, 0, 0)
  return canvas
}

export function logo(canvas) {
  const glyphs = {
    B: '111110/110011/110011/111110/110011/110011/111110',
    R: '111110/110011/110011/111110/111100/110110/110011',
    I: '1111/0110/0110/0110/0110/0110/1111',
    C: '011111/110000/110000/110000/110000/110000/011111',
    K: '110011/110011/110110/111100/110110/110011/110011',
    A: '011110/110011/110011/111111/110011/110011/110011',
    N: '110011/111011/111011/111111/110111/110111/110011',
    O: '011110/110011/110011/110011/110011/110011/011110',
    Y: '110011/110011/110011/011110/001100/001100/001100',
    E: '111111/110000/110000/111110/110000/110000/111111',
    D: '111110/110011/110011/110011/110011/110011/111110',
  }
  canvas.width = 208
  canvas.height = 24
  const c = canvas.getContext('2d')
  sprite(c, 'angry', 0, 0, 2)
  for (const dy of [5, 3, 0]) {
    let x = 40
    for (const [index, letter] of [...'BRICKANNOYED'].entries()) {
      const rows = glyphs[letter].split('/')
      rows.forEach((row, y) => {
        c.fillStyle =
          dy === 5
            ? '#090922'
            : index < 5
              ? dy
                ? '#7479b5'
                : y < 5
                  ? '#fffcf1'
                  : '#dedffc'
              : dy
                ? '#af4036'
                : y < 2
                  ? '#ffe581'
                  : y < 5
                    ? '#ffbf43'
                    : '#ff9434'
        for (let j = 0; j < row.length; j++)
          if (row[j] === '1') c.fillRect(x + 2 * j + Math.floor((6 - y) / 3), y * 2 + dy + 3, 2, 2)
      })
      x += rows[0].length * 2 + (index === 4 ? 5 : 2)
    }
  }
}
