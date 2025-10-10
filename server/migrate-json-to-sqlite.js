import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import dotenv from 'dotenv'
import { getPrisma } from './prismaClient.js'

dotenv.config()

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const dataDir = path.join(__dirname, 'data')
const dbFile = path.join(dataDir, 'db.json')
const attemptsFile = path.join(dataDir, 'attempts.json')
const progressFile = path.join(dataDir, 'progress.json')

async function readJson(file) {
  if (!fs.existsSync(file)) return null
  try {
    const s = await fs.promises.readFile(file, 'utf8')
    return JSON.parse(s)
  } catch (e) {
    console.error('Failed to read JSON', file, e)
    return null
  }
}

async function backup(file) {
  if (!fs.existsSync(file)) return
  const dest = file + '.' + Date.now() + '.bak'
  await fs.promises.copyFile(file, dest)
  console.log('Backed up', file, '->', dest)
}

async function main() {
  const prisma = getPrisma()
  const db = await readJson(dbFile)
  const attempts = await readJson(attemptsFile)
  const progress = await readJson(progressFile)

  console.log('Starting migration...')
  // Backup files
  await backup(dbFile)
  await backup(attemptsFile)
  await backup(progressFile)

  // Migrate users
  const users = (db && db.users) || []
  for (const u of users) {
    try {
      const existing = await prisma.user.findUnique({ where: { email: u.email } })
      if (existing) continue
      await prisma.user.create({ data: {
        id: u.id,
        email: u.email,
        hash: u.hash || '',
        firstName: u.firstName || null,
        lastName: u.lastName || null,
        patronymic: u.patronymic || null,
        fullName: u.fullName || null,
      }})
      console.log('Migrated user', u.email)
    } catch (e) {
      console.error('User migrate error', u.email, e)
    }
  }

  // Migrate progress
  if (progress && progress.progress) {
    for (const [email, p] of Object.entries(progress.progress)) {
      try {
        const user = await prisma.user.findUnique({ where: { email } })
        if (!user) {
          console.warn('No user for progress', email)
          continue
        }
        await prisma.progress.upsert({
          where: { userId: user.id },
          update: {
            completedTaskIds: p.completedTaskIds || [],
            passedTestKeys: p.passedTestKeys || [],
            lastPath: p.lastPath || '/',
          },
          create: {
            userId: user.id,
            completedTaskIds: p.completedTaskIds || [],
            passedTestKeys: p.passedTestKeys || [],
            lastPath: p.lastPath || '/',
          }
        })
        console.log('Migrated progress for', email)
      } catch (e) {
        console.error('Progress migrate error', email, e)
      }
    }
  }

  // Migrate attempts
  if (attempts && attempts.attempts) {
    for (const [email, val] of Object.entries(attempts.attempts)) {
      try {
        const user = await prisma.user.findUnique({ where: { email } })
        if (!user) {
          console.warn('No user for attempts', email)
          continue
        }
        for (const [valueKey, arr] of Object.entries(val)) {
          for (const a of (arr || [])) {
            try {
              await prisma.attempt.create({ data: {
                userId: user.id,
                valueKey,
                answers: a.answers || [],
                result: a.result || {},
                createdAt: a.ts ? new Date(a.ts) : undefined,
                ts: typeof a.ts === 'number' ? BigInt(a.ts) : null,
                  legacyId: typeof a.id === 'number' ? a.id : null,
              }})
            } catch (e) {
              console.error('Attempt insert failed', email, a.id, e)
            }
          }
        }
        console.log('Migrated attempts for', email)
      } catch (e) {
        console.error('Attempts migrate error', email, e)
      }
    }
  }

  console.log('Migration finished')
  await prisma.$disconnect()
}

main().catch(e => { console.error(e); process.exit(1) })
