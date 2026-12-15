// Export the same pixel mascot used in the title as installable app icons.
import { sprite } from '../art.js'
import { writeFileSync } from 'node:fs'
import { deflateSync, crc32 } from 'node:zlib'

function uint(n) {
  const data = Buffer.alloc(4)
  data.writeUInt32BE(n)
  return data
}
function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data])
  return Buffer.concat([uint(data.length), body, uint(crc32(body))])
}
for (const n of [180, 192, 512]) {
  const stride = n * 3 + 1
  const data = Buffer.alloc(stride * n)
  const canvas = {
    fillStyle: '#0c0d26',
    fillRect(x, y, w, h) {
      const rgb = Buffer.from(this.fillStyle.slice(1), 'hex')
      for (let i = y; i < y + h; i++) data.fill(rgb, i * stride + x * 3 + 1, i * stride + (x + w) * 3 + 1)
    },
  }
  canvas.fillRect(0, 0, n, n)
  const s = Math.round(n * 0.042)
  sprite(canvas, 'angry', n / 2 - 9 * s, n / 2 - 6 * s, s)
  writeFileSync(
    'icon-' + n + '.png',
    Buffer.concat([
      Buffer.from('89504e470d0a1a0a', 'hex'),
      chunk('IHDR', Buffer.concat([uint(n), uint(n), Buffer.from([8, 2, 0, 0, 0])])),
      chunk('IDAT', deflateSync(data)),
      chunk('IEND', Buffer.alloc(0)),
    ]),
  )
}
