import fs from 'node:fs'
import path from 'node:path'

// Directories (relative to repo root) we want to remove entirely after tests
const PATTERNS = [
  'tmp-auth-db',
  'tmp-progress-routes',
  'tmp-test-attempts',
  'tmp-test-progress'
]

const root = process.cwd()

function rmDirRecursive(dirPath) {
  if (!fs.existsSync(dirPath)) return
  try {
    fs.rmSync(dirPath, { recursive: true, force: true })
    // eslint removed, plain console log is fine
    console.log(`[cleanup-tmp] removed ${path.relative(root, dirPath)}`)
  } catch (e) {
    console.error(`[cleanup-tmp] failed to remove ${dirPath}:`, e)
  }
}

for (const rel of PATTERNS) {
  rmDirRecursive(path.join(root, rel))
}

// Optionally also wipe generic ./tmp contents but keep the folder itself if present
const tmpGeneric = path.join(root, 'tmp')
if (fs.existsSync(tmpGeneric)) {
  try {
    for (const entry of fs.readdirSync(tmpGeneric)) {
      const full = path.join(tmpGeneric, entry)
      fs.rmSync(full, { recursive: true, force: true })
    }
    console.log('[cleanup-tmp] cleared tmp/* contents')
  } catch (e) {
    console.error('[cleanup-tmp] failed to clear tmp directory:', e)
  }
}
