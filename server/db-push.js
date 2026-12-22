// Creates or updates the database. Prisma resolves a relative SQLite path against
// the schema folder, the server against server/, so the URL is resolved here first.
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import './prismaClient.js'

execFileSync(process.execPath, [
  fileURLToPath(new URL('./node_modules/prisma/build/index.js', import.meta.url)),
  'db', 'push', '--schema', 'prisma/schema.sqlite.prisma', ...process.argv.slice(2),
], { cwd: fileURLToPath(new URL('.', import.meta.url)), stdio: 'inherit' })
