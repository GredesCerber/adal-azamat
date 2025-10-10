import { nanoid } from 'nanoid'
import { scoreAttempt } from './questions.js'
import { getPrisma } from './prismaClient.js'

const DEBUG_ATTEMPTS = process.env.DEBUG_ATTEMPTS === '1'

export async function initAttemptsStore() {
  // Ensure Prisma client is instantiated for consistency with previous init contract.
  getPrisma()
}

function toPlainAttempt(row) {
  if (!row) return null
  const ts = row.ts ?? (row.createdAt ? BigInt(row.createdAt.getTime()) : null)
  const tsNumber = ts ? Number(ts) : (row.createdAt ? row.createdAt.getTime() : Date.now())
  return {
    id: row.id,
    valueKey: row.valueKey,
    answers: row.answers || [],
    result: row.result || {},
    ts: tsNumber,
  }
}

async function requireUser(prisma, email) {
  const user = await prisma.user.findUnique({ where: { email } })
  if (!user) throw new Error(`User not found for attempts: ${email}`)
  return user
}

export async function addAttempt(email, valueKey, answers) {
  const prisma = getPrisma()
  const user = await requireUser(prisma, email)
  const result = scoreAttempt(valueKey, answers)
  if (DEBUG_ATTEMPTS) {
    console.debug('[attemptsStore][scoreAttempt]', {
      email,
      valueKey,
      answersLength: answers.length,
      correct: result.correctCount,
      total: result.total,
      percent: result.percent,
    })
  }
  const ts = Date.now()
  const created = await prisma.attempt.create({
    data: {
      id: nanoid(8),
      userId: user.id,
      valueKey,
      answers,
      result,
      createdAt: new Date(ts),
      ts: BigInt(ts),
    },
  })
  const attempt = toPlainAttempt(created)
  const attempts = await getAttempts(email, valueKey)
  if (DEBUG_ATTEMPTS) {
    console.debug('[attemptsStore][addAttempt]', {
      email,
      valueKey,
      attemptId: attempt.id,
      attemptsForValue: attempts.length,
    })
  }
  return { attempt, attempts }
}

export async function getAttempts(email, valueKey) {
  const prisma = getPrisma()
  const user = await prisma.user.findUnique({ where: { email } })
  if (!user) return []
  const rows = await prisma.attempt.findMany({
    where: { userId: user.id, valueKey },
    orderBy: { createdAt: 'asc' },
  })
  return rows.map(toPlainAttempt)
}

export async function getAttempt(email, valueKey, id) {
  const prisma = getPrisma()
  const user = await prisma.user.findUnique({ where: { email } })
  if (!user) return null
  const row = await prisma.attempt.findFirst({
    where: { userId: user.id, valueKey, id: String(id) },
  })
  return toPlainAttempt(row)
}

export async function getAllAttempts(email) {
  const prisma = getPrisma()
  const user = await prisma.user.findUnique({ where: { email } })
  if (!user) return {}
  const rows = await prisma.attempt.findMany({
    where: { userId: user.id },
    orderBy: [{ valueKey: 'asc' }, { createdAt: 'asc' }],
  })
  return rows.reduce((acc, row) => {
    const plain = toPlainAttempt(row)
    if (!plain) return acc
    const bucket = acc[plain.valueKey] ||= []
    bucket.push(plain)
    return acc
  }, {})
}
