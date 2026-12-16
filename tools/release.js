import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import './icons.js'
const worker = readFileSync('sw.js', 'utf8').replace(/brickannoyed-\w+/, 'brickannoyed-VERSION')
const hash = createHash('sha256').update(worker)
for (const file of [
  'index.html',
  'app.js',
  'game.js',
  'worlds.js',
  'scenery.js',
  'draw.js',
  'art.js',
  'sky.js',
  'style.css',
  'jersey.woff2',
  'manifest.webmanifest',
  'icon-180.png',
  'icon-192.png',
  'icon-512.png',
])
  hash.update(readFileSync(file))
const version = hash.digest('hex').slice(0, 12)
writeFileSync('sw.js', worker.replace('brickannoyed-VERSION', 'brickannoyed-' + version))
console.log('Cache revision ' + version)
