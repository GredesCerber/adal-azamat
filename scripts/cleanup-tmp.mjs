import fs from 'node:fs'
import path from 'node:path'

// Environment flags:
//   DRY_RUN=true   → only list what would be removed
//   KEEP_LOGS=true → keep *.log files inside tmp (if any)
const DRY_RUN = /^true$/i.test(process.env.DRY_RUN || '')
const KEEP_LOGS = /^true$/i.test(process.env.KEEP_LOGS || '')

// Directories (relative to repo root) we want to remove entirely after tests
const FIXED_PATTERNS = [
  'tmp-auth-db',
  'tmp-progress-routes',
  'tmp-test-attempts',
  'tmp-test-progress'
]

// Dynamic pattern: any folder starting with tmp- at root (except node_modules safety guard)
function listDynamicTmp() {
  return fs.readdirSync(root)
    .filter(name => name.startsWith('tmp-'))
    .filter(name => fs.statSync(path.join(root, name)).isDirectory())
}

const root = process.cwd()

function rmDirRecursive(dirPath) {
  if (!fs.existsSync(dirPath)) return
  try {
    if (DRY_RUN) {
      console.log(`[cleanup-tmp] (dry-run) would remove ${path.relative(root, dirPath)}`)
    } else {
      fs.rmSync(dirPath, { recursive: true, force: true })
      console.log(`[cleanup-tmp] removed ${path.relative(root, dirPath)}`)
    }
  } catch (e) {
    console.error(`[cleanup-tmp] failed to remove ${dirPath}:`, e)
  }
}
// Remove fixed patterns
for (const rel of FIXED_PATTERNS) rmDirRecursive(path.join(root, rel))

// Remove dynamic tmp-* folders
for (const dyn of listDynamicTmp()) rmDirRecursive(path.join(root, dyn))

// Optionally also wipe generic ./tmp contents but keep the folder itself if present
const tmpGeneric = path.join(root, 'tmp')
if (fs.existsSync(tmpGeneric)) {
  try {
    for (const entry of fs.readdirSync(tmpGeneric)) {
      const full = path.join(tmpGeneric, entry)
      if (KEEP_LOGS && /\.log$/i.test(entry)) {
        console.log(`[cleanup-tmp] KEEP_LOGS skip ${entry}`)
        continue
      }
      if (DRY_RUN) {
        console.log(`[cleanup-tmp] (dry-run) would remove tmp/${entry}`)
      } else {
        fs.rmSync(full, { recursive: true, force: true })
      }
    }
    if (!DRY_RUN) console.log('[cleanup-tmp] cleared tmp/* contents')
  } catch (e) {
    console.error('[cleanup-tmp] failed to clear tmp directory:', e)
  }
}

if (DRY_RUN) console.log('[cleanup-tmp] dry-run complete (no files deleted)')
