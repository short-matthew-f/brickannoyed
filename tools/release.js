import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import './icons.js'
const worker = readFileSync('sw.js', 'utf8').replace(/brickannoyed-\w+/, 'brickannoyed-VERSION')
const hash = createHash('sha256').update(worker)
const sources = new Map()
for (const file of [
  'index.html',
  'app.js',
  'game.js',
  'abilities.js',
  'effects.js',
  'badges.js',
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
]) {
  // Remove the previous build id so repeated releases are deterministic.
  if (file.endsWith('.js') || file === 'index.html') {
    const text = readFileSync(file, 'utf8').replace(/\?v=[a-f0-9]{12}/g, '')
    sources.set(file, text)
    hash.update(text)
  } else hash.update(readFileSync(file))
}
const version = hash.digest('hex').slice(0, 12)
for (const [file, text] of sources) {
  // Give every dependency a fresh URL on Pages, including nested imports.
  const link =
    file === 'index.html'
      ? /(?:src|href)="[\w.-]+\.(?:css|js|webmanifest)(?=")/g
      : /from '\.\/[\w.-]+\.js(?=')/g
  writeFileSync(file, text.replace(link, '$&?v=' + version))
}
writeFileSync('sw.js', worker.replace('brickannoyed-VERSION', 'brickannoyed-' + version))
console.log('Cache revision ' + version)
