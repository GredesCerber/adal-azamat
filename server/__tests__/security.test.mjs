// Black-box regression tests: they start the real server (index.js) on a free port
// with a throwaway SQLite database, so they cover the wiring as well as the routes.
import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest'
import { spawn, execFileSync } from 'node:child_process'
import fs from 'node:fs'
import http from 'node:http'
import net from 'node:net'
import path from 'node:path'
import zlib from 'node:zlib'
import { fileURLToPath, pathToFileURL } from 'node:url'
import express from 'express'
import jwt from 'jsonwebtoken'
import { rateLimit } from '../rateLimit.js'

const serverRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const tmpDir = path.join(serverRoot, 'tmp', 'security-tests')
const prismaCli = path.join(serverRoot, 'node_modules', 'prisma', 'build', 'index.js')
const SECRET = 'test-only-secret-0123456789-abcdefghij'
const running = []

function freePort() {
  return new Promise((resolve) => {
    const srv = net.createServer()
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address()
      srv.close(() => resolve(port))
    })
  })
}

let template

function createDatabase(name) {
  fs.mkdirSync(tmpDir, { recursive: true })
  const toUrl = (file) => `file:${file.replace(/\\/g, '/')}`
  if (!template) {
    // One schema push per run; every server gets its own copy.
    template = path.join(tmpDir, 'template.sqlite')
    fs.rmSync(template, { force: true })
    execFileSync(process.execPath, [prismaCli, 'db', 'push', '--schema', 'prisma/schema.sqlite.prisma', '--skip-generate'], {
      cwd: serverRoot,
      env: { ...process.env, DATABASE_URL: toUrl(template) },
      stdio: 'ignore',
    })
  }
  const file = path.join(tmpDir, `${name}.sqlite`)
  fs.copyFileSync(template, file)
  return toUrl(file)
}

async function startServer(name, env = {}) {
  const port = await freePort()
  const child = spawn(process.execPath, ['index.js'], {
    cwd: serverRoot,
    env: {
      ...process.env,
      PORT: String(port),
      HOST: '127.0.0.1',
      DATABASE_URL: createDatabase(name),
      JWT_SECRET: SECRET,
      NODE_ENV: 'development',
      ALLOWED_DOMAINS: '',
      ALLOWED_ORIGINS: '',
      TOTAL_TASKS: '5',
      ...env,
    },
  })
  const server = { base: `http://127.0.0.1:${port}`, child, log: '', exitCode: null }
  running.push(server)
  child.stdout.on('data', (d) => { server.log += d })
  child.stderr.on('data', (d) => { server.log += d })
  child.on('exit', (code) => { server.exitCode = code })
  const deadline = Date.now() + 60_000
  while (Date.now() < deadline && server.exitCode === null) {
    try {
      const res = await fetch(`${server.base}/api/health`)
      if (res.ok) return server
    } catch { /* not listening yet */ }
    await new Promise((r) => setTimeout(r, 150))
  }
  return server
}

async function call(server, route, { method = 'GET', body, raw, token, headers = {} } = {}) {
  const res = await fetch(server.base + route, {
    method,
    headers: {
      ...(body !== undefined || raw !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: raw ?? (body !== undefined ? JSON.stringify(body) : undefined),
  })
  const bytes = Buffer.from(await res.arrayBuffer())
  let json = null
  try { json = JSON.parse(bytes.toString('utf8')) } catch { /* not JSON */ }
  return { status: res.status, headers: res.headers, json, bytes }
}

async function register(server, email) {
  const res = await call(server, '/api/auth/register', { method: 'POST', body: { email, password: 'demo-pass-123' } })
  return res.json.token
}

afterAll(() => {
  for (const s of running) s.child.kill()
})

describe('API security', () => {
  let server
  let token
  const email = 'student@example.com'

  beforeAll(async () => {
    server = await startServer('main')
    token = await register(server, email)
  }, 180_000)

  it('sends questions without the answers', async () => {
    const res = await call(server, '/api/tests/questions/labor', { token })
    expect(res.status).toBe(200)
    expect(res.json.questions).toHaveLength(15)
    for (const q of res.json.questions) expect(Object.keys(q).sort()).toEqual(['en', 'kk', 'ru'])
    expect((await call(server, '/api/tests/questions/labor')).status).toBe(401)
  })

  it('does not reveal the right answers of a failed attempt', async () => {
    const t = await register(server, 'probe@example.com')
    const res = await call(server, '/api/tests/attempts/labor', { method: 'POST', token: t, body: { answers: Array(15).fill(3) } })
    const lists = [res.json.attempt, ...res.json.attempts, ...(await call(server, '/api/tests/attempts/labor', { token: t })).json.attempts]
    for (const attempt of lists) {
      expect(Object.keys(attempt.result).sort()).toEqual(['correctCount', 'percent', 'total'])
    }
  })

  it('answers a refusal with a code the client can translate', async () => {
    const res = await call(server, '/api/auth/login', { method: 'POST', body: { email, password: 'wrong-password' } })
    expect(res.json.code).toBe('BAD_CREDENTIALS')
    expect((await call(server, '/api/certificate', { token })).json.code).toBe('NOT_READY')
  })

  it('does not let the client mark tests as passed', async () => {
    const keys = (await call(server, '/api/tests/meta')).json.values.map((v) => v.key)
    await call(server, '/api/progress', { method: 'POST', token, body: { completedTaskIds: [1, 2, 3, 4, 5], passedTestKeys: keys } })
    const progress = (await call(server, '/api/progress', { token })).json
    expect(progress.passedTestKeys).toEqual([])
    expect((await call(server, '/api/certificate', { token })).status).toBe(400)
  })

  it('stores only real task ids', async () => {
    const t = await register(server, 'ids@example.com')
    await call(server, '/api/progress', { method: 'POST', token: t, body: { completedTaskIds: ['a', 'b', 6, 0, -1, 2.5, 3] } })
    expect((await call(server, '/api/progress', { token: t })).json.completedTaskIds).toEqual([3])
  })

  it('ignores a lastPath that is not a local path', async () => {
    for (const lastPath of ['//evil.example', 'https://evil.example', 42, `/${'x'.repeat(500)}`]) {
      const res = await call(server, '/api/progress', { method: 'POST', token, body: { lastPath } })
      expect(res.status).toBe(200)
    }
    expect((await call(server, '/api/progress', { token })).json.lastPath).toBe('/')
  })

  it('answers the same way for an unknown e-mail and a wrong password', async () => {
    const wrong = await call(server, '/api/auth/login', { method: 'POST', body: { email, password: 'nope-nope' } })
    const unknown = await call(server, '/api/auth/login', { method: 'POST', body: { email: 'ghost@example.com', password: 'nope-nope' } })
    expect([unknown.status, unknown.json]).toEqual([wrong.status, wrong.json])
    expect(wrong.status).toBe(401)
  })

  it('rejects malformed input with 400, not 500', async () => {
    const badJson = await call(server, '/api/auth/login', { method: 'POST', raw: '{"email":' })
    const badType = await call(server, '/api/auth/register', { method: 'POST', body: { email: 'n@example.com', password: 12345678 } })
    expect([badJson.status, badType.status]).toEqual([400, 400])
  })

  it('accepts only HS256 tokens', async () => {
    const other = jwt.sign({ id: 'x', email }, SECRET, { algorithm: 'HS512' })
    expect((await call(server, '/api/progress', { token: other })).status).toBe(401)
  })

  it('has no debug dump endpoint', async () => {
    expect((await call(server, '/api/tests/debug/raw', { token })).status).toBe(404)
  })

  it('marks the preview certificate with a diagonal watermark', async () => {
    const res = await call(server, '/api/certificate/preview', { token })
    expect(res.status).toBe(200)
    const pdf = res.bytes.toString('latin1')
    const streams = [...pdf.matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)].map((m) => {
      try { return zlib.inflateSync(Buffer.from(m[1], 'latin1')).toString('latin1') } catch { return m[1] }
    })
    // A 45 degree text matrix: cos = sin = 0.7071...
    expect(streams.join('\n')).toMatch(/0\.7071\d* 0\.7071\d* -0\.7071\d* 0\.7071/)
  })

  it('does not write e-mail addresses to the log', async () => {
    await call(server, '/api/progress', { method: 'POST', token, body: { completedTaskIds: [1] } })
    const answers = new Array(15).fill(1)
    await call(server, '/api/tests/attempts/labor', { method: 'POST', token, body: { answers } })
    await new Promise((r) => setTimeout(r, 300))
    expect(server.log).not.toContain(email)
  })
})

describe('login rate limit', () => {
  it('cannot be reset by sending a new X-Forwarded-For', async () => {
    const server = await startServer('limit')
    const statuses = []
    for (let i = 0; i < 12; i++) {
      const res = await call(server, '/api/auth/login', {
        method: 'POST',
        body: { email: 'student@example.com', password: 'guess-guess' },
        headers: { 'X-Forwarded-For': `203.0.113.${i + 1}` },
      })
      statuses.push(res.status)
    }
    expect(statuses.slice(10)).toEqual([429, 429])
  }, 180_000)

  describe('at one school address', () => {
    const post = (server, route, email, password = 'demo-pass-123') =>
      call(server, `/api/auth/${route}`, { method: 'POST', body: { email, password } })
    const tally = (list) => list.reduce((all, { status }) => ({ ...all, [status]: (all[status] || 0) + 1 }), {})

    it('lets a whole class sign up and sign in within a minute', async () => {
      const server = await startServer('class')
      const pupils = Array.from({ length: 30 }, (_, i) => `pupil${i}@example.com`)
      expect(tally(await Promise.all(pupils.map((email) => post(server, 'register', email))))).toEqual({ 200: 30 })
      expect(tally(await Promise.all(pupils.map((email) => post(server, 'login', email))))).toEqual({ 200: 30 })
    }, 180_000)

    it('limits wrong passwords per account, also when they are sent at once', async () => {
      const server = await startServer('guess')
      await register(server, 'first@example.com')
      await register(server, 'second@example.com')
      // Right passwords do not use the limit up.
      for (let i = 0; i < 12; i++) expect((await post(server, 'login', 'first@example.com')).status).toBe(200)
      const guesses = Array.from({ length: 15 }, (_, i) => post(server, 'login', i % 2 ? 'first@example.com' : ' FIRST@example.com', `guess-${i}`))
      expect(tally(await Promise.all(guesses))).toEqual({ 401: 10, 429: 5 })
      expect((await post(server, 'login', 'first@example.com')).status).toBe(429)
      expect((await post(server, 'login', 'second@example.com')).status).toBe(200)
    }, 180_000)

    it('counts only failed sign-ins toward the limit of the address', async () => {
      const server = await startServer('failed')
      const pupils = Array.from({ length: 40 }, (_, i) => `pupil${i}@example.com`)
      const failures = (from, to) => Array.from({ length: to - from }, (_, i) => post(server, 'login', `pupil${from + i}@example.com`, 'wrong-pass'))
      await Promise.all(pupils.map((email) => post(server, 'register', email)))
      // Fifteen typos, then the whole class at once.
      expect(tally(await Promise.all(failures(0, 15)))).toEqual({ 401: 15 })
      expect(tally(await Promise.all(pupils.map((email) => post(server, 'login', email))))).toEqual({ 200: 40 })
      expect(tally(await Promise.all(failures(15, 35)))).toEqual({ 401: 15, 429: 5 })
      const refused = await post(server, 'login', pupils[0])
      expect(refused.status).toBe(429)
      expect(refused.json).toEqual({ error: 'Too Many Requests' })
      expect(Number(refused.headers.get('retry-after'))).toBeGreaterThan(60)
    }, 180_000)

    it('does not count a right password whose page was reloaded before the answer', async () => {
      const server = await startServer('reload')
      const pupils = Array.from({ length: 20 }, (_, i) => `pupil${i}@example.com`)
      await Promise.all(pupils.map((email) => post(server, 'register', email)))
      // Typos of two classes leave three places.
      for (let i = 0; i < 27; i++) expect((await post(server, 'login', `typo${i}@example.com`)).status).toBe(401)
      const left = pupils.map((email) => fetch(`${server.base}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: 'demo-pass-123' }),
        signal: AbortSignal.timeout(80),
      }).then(() => 'answered', () => 'left'))
      expect(await Promise.all(left)).toContain('left')
      expect(tally(await Promise.all(pupils.map((email) => post(server, 'login', email))))).toEqual({ 200: 20 })
    }, 180_000)

    it('still has a ceiling for the whole address', async () => {
      const server = await startServer('ceiling')
      const statuses = []
      for (let i = 0; i < 121; i++) statuses.push(await post(server, 'login', `nobody${i}@example.com`, ''))
      expect(tally(statuses)).toEqual({ 400: 120, 429: 1 })
    }, 180_000)
  })
})

describe('rate limit that goes by the answer', () => {
  // Two places. Each request stays open until the test answers it.
  async function limited(key) {
    const handling = []
    const app = express()
    app.get('/', rateLimit({ max: 2, key, counts: (res) => res.statusCode === 401, wait: true }), (_req, res) => { handling.push(res) })
    const srv = app.listen(0, '127.0.0.1')
    await new Promise((resolve) => srv.on('listening', resolve))
    const request = () => {
      const sent = { status: null }
      sent.req = http.get({ port: srv.address().port, host: '127.0.0.1', agent: false }, (res) => { sent.status = res.statusCode; res.resume() })
      sent.req.on('error', () => {})
      return sent
    }
    const arrived = (n) => vi.waitFor(() => expect(handling).toHaveLength(n), 5_000)
    // Leaves before the answer; resolves when the server has noticed.
    const leave = async (sent, i) => {
      sent.req.destroy()
      await vi.waitFor(() => expect(handling[i].destroyed).toBe(true), 5_000)
    }
    return { handling, request, arrived, leave, close: () => { srv.closeAllConnections(); srv.close() } }
  }

  it.each([['right', 200, null], ['wrong', 401, 429]])(
    'handles a %s password the same after the client left', async (name, status, refused) => {
      const { handling, request, arrived, leave, close } = await limited(`left-${name}`)
      try {
        const first = [request(), request()]
        await arrived(2)
        await leave(first[0], 0)
        await leave(first[1], 1)
        // Waits for the two answers instead of being refused too early.
        const next = request()
        await new Promise((resolve) => setTimeout(resolve, 200))
        expect([next.status, handling.length]).toEqual([null, 2])
        handling[0].status(status).end()
        handling[1].status(status).end()
        if (refused) await vi.waitFor(() => expect(next.status).toBe(refused), 5_000)
        else await arrived(3)
      } finally { close() }
    })

  it('frees the place of a request that is never answered, once', async () => {
    const { handling, request, arrived, leave, close } = await limited('silent')
    const later = vi.spyOn(globalThis, 'setTimeout')
    try {
      const first = [request(), request()]
      await arrived(2)
      const next = request()
      await leave(first[0], 0)
      const [free] = later.mock.calls.find(([, ms]) => ms === 30_000)
      free()
      free()
      await new Promise((resolve) => setTimeout(resolve, 200))
      expect(next.status).toBeNull() // the second request is still open
      handling[1].status(401).end()
      await vi.waitFor(() => expect(next.status).toBe(429), 5_000)
    } finally {
      later.mockRestore()
      close()
    }
  })
})

describe('configuration', () => {
  it('does not sign tokens with a public default secret', async () => {
    const server = await startServer('nosecret', { JWT_SECRET: '' })
    const forged = jwt.sign({ id: 'x', email: 'victim@example.com' }, 'dev_secret_change_me')
    expect((await call(server, '/api/progress', { token: forged })).status).toBe(401)
  }, 180_000)

  it('refuses to start in production without a strong secret', async () => {
    for (const [i, JWT_SECRET] of ['', 'short', '<<<REPLACE_WITH_SECRET>>>_and_some_padding_text'].entries()) {
      const server = await startServer(`weak${i}`, { NODE_ENV: 'production', JWT_SECRET })
      expect(server.exitCode).toBeGreaterThan(0)
    }
  }, 180_000)

  it('allows localhost origins only outside production', async () => {
    const server = await startServer('cors', { NODE_ENV: 'production', ALLOWED_ORIGINS: 'https://course.example' })
    const local = await call(server, '/api/health', { headers: { Origin: 'http://localhost:9999' } })
    const listed = await call(server, '/api/health', { headers: { Origin: 'https://course.example' } })
    expect(local.status).toBe(200)
    expect(local.headers.get('access-control-allow-origin')).toBeNull()
    expect(listed.headers.get('access-control-allow-origin')).toBe('https://course.example')
  }, 180_000)

  it('reads the root .env whatever the working directory is', async () => {
    const config = await import(pathToFileURL(path.join(serverRoot, 'config.js')).href)
    expect(config.ENV_PATH).toBe(path.join(serverRoot, '..', '.env'))
  })

  it('creates the database where the server will look for it', () => {
    // The same relative URL the README tells you to use.
    const relative = `tmp/security-tests/push-${process.pid}.db`
    const expected = path.join(serverRoot, relative)
    const misplaced = path.join(serverRoot, 'prisma', relative)
    fs.rmSync(expected, { force: true })
    execFileSync('npm run server:prisma:push', {
      cwd: path.join(serverRoot, '..'),
      env: { ...process.env, DATABASE_URL: `file:./${relative}` },
      stdio: 'ignore',
      shell: true,
    })
    const where = { expected: fs.existsSync(expected), misplaced: fs.existsSync(misplaced) }
    fs.rmSync(path.join(serverRoot, 'prisma', 'tmp'), { recursive: true, force: true })
    expect(where).toEqual({ expected: true, misplaced: false })
  }, 120_000)
})
