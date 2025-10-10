import { PrismaClient } from '@prisma/client'

let prisma
let prismaOptions

export function getPrisma() {
  if (!prisma) prisma = new PrismaClient(prismaOptions)
  return prisma
}

export async function resetPrisma() {
  if (prisma) {
    await prisma.$disconnect()
    prisma = null
  }
}

export async function configurePrisma(options) {
  prismaOptions = options
  if (prisma) {
    await resetPrisma()
  }
}
