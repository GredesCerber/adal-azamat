// Creates a fictional demo student: all five tasks done and five of the six tests
// passed, so one test is left before the certificate. Refuses to run in production.
import bcrypt from 'bcryptjs'
import { nanoid } from 'nanoid'
import { NODE_ENV, TOTAL_TASKS } from './config.js'
import { getPrisma, resetPrisma } from './prismaClient.js'
import { updateProgress } from './progressStore.js'
import { QUESTION_KEYS } from './questions.js'

export const DEMO_EMAIL = 'demo@example.com'
export const DEMO_PASSWORD = 'demo-only-password'

if (NODE_ENV === 'production') {
  console.error('The demo account has a public password: not created in production.')
  process.exit(1)
}

const prisma = getPrisma()
await prisma.user.deleteMany({ where: { email: DEMO_EMAIL } })
await prisma.user.create({
  data: {
    id: nanoid(),
    email: DEMO_EMAIL,
    hash: await bcrypt.hash(DEMO_PASSWORD, 10),
    // SEED_LANG=ru for a Russian or Kazakh demo; the default is Latin script.
    ...(process.env.SEED_LANG === 'ru'
      ? { lastName: 'Демонстрационов', firstName: 'Арман', patronymic: 'Примерович' }
      : { lastName: 'Sample', firstName: 'Arman' }),
  },
})
await updateProgress(DEMO_EMAIL, {
  completedTaskIds: Array.from({ length: TOTAL_TASKS }, (_, i) => i + 1),
  passedTestKeys: Object.keys(QUESTION_KEYS).slice(1),
  lastPath: '/tests',
})
await resetPrisma()
console.log(`Demo student ${DEMO_EMAIL} is ready (password in server/seed-demo.js).`)
