import sharp from 'sharp'
import { readFile, writeFile } from 'node:fs/promises'

const src = new URL('../public/logo.svg', import.meta.url)
const svg = await readFile(src)

const sizes = [16, 32, 48, 64, 96, 128, 192, 256, 384, 512]
for (const size of sizes) {
  const png = await sharp(svg).resize(size, size).png().toBuffer()
  await writeFile(new URL(`../public/favicon-${size}.png`, import.meta.url), png)
}
console.log('Favicons generated to public/favicon-*.png')
