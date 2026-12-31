import { getPrisma } from './prismaClient.js'

const DEFAULT_PROGRESS = { completedTaskIds: [], lastPath: '/', passedTestKeys: [] }

export async function initProgressStore() {
  getPrisma()
}

async function findUser(prisma, email) {
  return prisma.user.findUnique({ where: { email } })
}

function normalizeProgress(record) {
  if (!record) return { ...DEFAULT_PROGRESS }
  return {
    completedTaskIds: Array.isArray(record.completedTaskIds) ? record.completedTaskIds : [],
    passedTestKeys: Array.isArray(record.passedTestKeys) ? record.passedTestKeys : [],
    lastPath: record.lastPath || '/',
  }
}

export async function getProgress(email) {
  const prisma = getPrisma()
  const user = await findUser(prisma, email)
  if (!user) return { ...DEFAULT_PROGRESS }
  const progress = await prisma.progress.findUnique({ where: { userId: user.id } })
  return normalizeProgress(progress)
}

// One update at a time: each reads, merges and writes, so two at once would drop each other's changes.
// One queue for all students: SQLite writes one at a time anyway, and while the database is locked
// parallel updates would hold every connection, so that sign-in and reading had to wait as well.
let queue = Promise.resolve()
export function updateProgress(email, changes) {
  const update = queue.then(() => mergeProgress(email, changes))
  queue = update.catch(() => {})
  return update
}

async function mergeProgress(email, { completedTaskIds = [], lastPath, passedTestKeys = [] } = {}) {
  const prisma = getPrisma()
  const user = await findUser(prisma, email)
  if (!user) throw new Error('User not found for progress')
  const existing = await prisma.progress.findUnique({ where: { userId: user.id } })
  const prev = normalizeProgress(existing)
  const mergedIds = Array.from(new Set([...(prev.completedTaskIds || []), ...(completedTaskIds || [])]))
  const mergedPassed = Array.from(new Set([...(prev.passedTestKeys || []), ...(passedTestKeys || [])]))
  const next = {
    completedTaskIds: mergedIds,
    passedTestKeys: mergedPassed,
    lastPath: lastPath !== undefined ? lastPath : prev.lastPath,
  }
  await prisma.progress.upsert({
    where: { userId: user.id },
    update: next,
    create: { userId: user.id, ...next },
  })
  return next
}
