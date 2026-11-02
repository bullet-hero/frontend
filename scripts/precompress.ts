import { brotliCompressSync, constants, gzipSync } from 'node:zlib'
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { extname, join } from 'node:path'

// nginx serves these siblings with gzip_static / brotli_static, so compression
// happens once at build time instead of on every request. Both are written:
// stock nginx images carry gzip only, and the .br files are then already there
// for the day the image gains the brotli module.
const COMPRESSIBLE = new Set(['.html', '.js', '.css', '.svg', '.json', '.xml', '.txt'])
const MIN_BYTES = 1024
const PROGRESS_INTERVAL_MS = 5000

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) walk(full, out)
    else out.push(full)
  }
  return out
}

const files = walk('dist').filter(
  (file) => COMPRESSIBLE.has(extname(file)) && statSync(file).size >= MIN_BYTES,
)
const started = performance.now()
let lastProgress = started
let count = 0

console.log(`[precompress] Starting ${files.length} files (gzip 9, Brotli 11)`)

for (const file of files) {
  const now = performance.now()
  if (count % 100 === 0 || now - lastProgress >= PROGRESS_INTERVAL_MS) {
    console.log(
      `[precompress] ${count}/${files.length} complete in ${((now - started) / 1000).toFixed(1)}s; compressing ${file}`,
    )
    lastProgress = now
  }
  const source = readFileSync(file)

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

console.log(
  `[precompress] ${count}/${files.length} files compressed in ${((performance.now() - started) / 1000).toFixed(1)}s`,
)
