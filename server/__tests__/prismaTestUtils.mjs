import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { configurePrisma, resetPrisma, getPrisma } from '../prismaClient.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const serverRoot = path.join(__dirname, '..')
const schemaPath = path.join(serverRoot, 'prisma', 'schema.sqlite.prisma')
const dbRoot = path.join(process.cwd(), 'tmp', 'prisma-tests')
const prismaEntrypoint = path.join(serverRoot, 'node_modules', 'prisma', 'build', 'index.js')

export async function useTestDatabase(name) {
  fs.mkdirSync(dbRoot, { recursive: true })
  const dbPath = path.join(dbRoot, `${name}.sqlite`)
  if (fs.existsSync(dbPath)) fs.unlinkSync(dbPath)
  const url = `file:${dbPath}`
  execFileSync(process.execPath, [prismaEntrypoint, 'db', 'push', '--schema', schemaPath, '--skip-generate'], {
    cwd: serverRoot,
    env: { ...process.env, DATABASE_URL: url },
    stdio: 'ignore',
  })
  await configurePrisma({ datasources: { db: { url } } })
  return getPrisma()
}

export async function disconnectTestDatabase() {
  await resetPrisma()
}

export async function resetData(prisma) {
  await prisma.attempt.deleteMany()
  await prisma.progress.deleteMany()
  await prisma.user.deleteMany()
}
