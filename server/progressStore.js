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

export async function updateProgress(email, { completedTaskIds = [], lastPath, passedTestKeys = [] } = {}) {
  const prisma = getPrisma()
  const user = await findUser(prisma, email)
  if (!user) throw new Error(`User not found for progress: ${email}`)
  const existing = await prisma.progress.findUnique({ where: { userId: user.id } })
  const prev = normalizeProgress(existing)
  const mergedIds = Array.from(new Set([...(prev.completedTaskIds || []), ...(completedTaskIds || [])]))
  const mergedPassed = Array.from(new Set([...(prev.passedTestKeys || []), ...(passedTestKeys || [])]))
  const next = {
    completedTaskIds: mergedIds,
    passedTestKeys: mergedPassed,
    lastPath: lastPath !== undefined ? lastPath : prev.lastPath,
  }
  console.debug('[progressStore:update]', email, 'prev=', prev, 'next=', next)
  await prisma.progress.upsert({
    where: { userId: user.id },
    update: next,
    create: { userId: user.id, ...next },
  })
  return next
}
