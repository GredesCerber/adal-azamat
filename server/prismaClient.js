import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { PrismaClient } from '@prisma/client'
import './config.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export function resolveSqliteUrl(url) {
  if (!url) return url
  if (!url.startsWith('file:')) return url
  const filePath = url.slice(5)
  if (!filePath) return url
  if (path.isAbsolute(filePath)) return url
  const absolute = path.resolve(__dirname, filePath)
  const normalized = absolute.replace(/\\/g, '/')
  return `file:${normalized}`
}

// Normalize and defensively strip surrounding quotes in case .env values include them
let rawDatabaseUrl = process.env.DATABASE_URL || ''
if (!rawDatabaseUrl) {
  rawDatabaseUrl = 'file:./prisma/dev.db'
  process.env.DATABASE_URL = rawDatabaseUrl
  console.warn('[prisma] DATABASE_URL missing, defaulting to file:./prisma/dev.db')
}
const originalDatabaseUrl = rawDatabaseUrl.trim().replace(/^"(.*)"$/, '$1').replace(/^'(.*)'$/, '$1')
const resolvedDatabaseUrl = resolveSqliteUrl(originalDatabaseUrl)
if (resolvedDatabaseUrl && resolvedDatabaseUrl !== originalDatabaseUrl) {
  process.env.DATABASE_URL = resolvedDatabaseUrl
  console.log('[prisma] Using database', resolvedDatabaseUrl)
}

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
