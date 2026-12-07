// Genera los íconos PNG de la PWA a partir de scripts/icon.svg.
// Uso: node scripts/make-icons.mjs
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import sharp from 'sharp'

const svg = await readFile(new URL('./icon.svg', import.meta.url))
const out = new URL('../public/icons/', import.meta.url)
await mkdir(out, { recursive: true })

const sizes = { 'icon-192.png': 192, 'icon-512.png': 512, 'apple-touch-icon.png': 180 }
for (const [name, size] of Object.entries(sizes)) {
  await sharp(svg).resize(size, size).png().toFile(new URL(name, out).pathname)
}
// Maskable: mismo dibujo con margen de seguridad (Android recorta en círculo).
const inner = await sharp(svg).resize(410, 410).png().toBuffer()
await sharp({ create: { width: 512, height: 512, channels: 4, background: '#1b5e9e' } })
  .composite([{ input: inner, gravity: 'center' }])
  .png()
  .toFile(new URL('icon-maskable-512.png', out).pathname)
await writeFile(new URL('favicon.svg', out), svg)
console.log('Íconos generados en public/icons/')
