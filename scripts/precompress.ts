import { brotliCompressSync, constants, gzipSync } from 'node:zlib'
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { extname, join } from 'node:path'

// nginx serves these siblings with gzip_static / brotli_static, so compression
// happens once at build time instead of on every request. Both are written:
// stock nginx images carry gzip only, and the .br files are then already there
// for the day the image gains the brotli module.
const COMPRESSIBLE = new Set(['.html', '.js', '.css', '.svg', '.json', '.xml', '.txt'])
const MIN_BYTES = 1024

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) walk(full, out)
    else out.push(full)
  }
  return out
}

let count = 0

for (const file of walk('dist')) {
  if (!COMPRESSIBLE.has(extname(file))) continue

  const source = readFileSync(file)
  if (source.byteLength < MIN_BYTES) continue

  writeFileSync(`${file}.gz`, gzipSync(source, { level: 9 }))
  writeFileSync(
    `${file}.br`,
    brotliCompressSync(source, {
      params: {
        [constants.BROTLI_PARAM_QUALITY]: 11,
        [constants.BROTLI_PARAM_SIZE_HINT]: source.byteLength,
      },
    }),
  )
  count += 1
}

console.log(`[precompress] ${count} files compressed`)
