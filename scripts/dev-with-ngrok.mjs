#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import process from 'node:process'
import { forward as ngrokForward, authtoken as setNgrokAuthtoken, kill as killNgrok, disconnect as disconnectNgrok } from '@ngrok/ngrok'
import qrcode from 'qrcode-terminal'

const ROOT = process.cwd()
const OUTPUT_FILE = path.join(ROOT, 'public', '_ngrok.json')
let tunnelUrl = null
let listener = null
let keepAliveTimer = null

async function writeTunnelFile(url) {
  const payload = { url, ts: Date.now() }
  await fs.promises.writeFile(OUTPUT_FILE, JSON.stringify(payload, null, 2), 'utf-8')
}

async function cleanup() {
  try {
    if (listener) {
      try { await listener.close() } catch {}
      listener = null
    }
    if (keepAliveTimer) {
      clearInterval(keepAliveTimer)
      keepAliveTimer = null
    }
    await disconnectNgrok().catch(() => {})
    await killNgrok().catch(() => {})
  } catch {}
  if (tunnelUrl) {
    try { await fs.promises.unlink(OUTPUT_FILE) } catch {}
  }
}

process.on('SIGINT', async () => { await cleanup(); process.exit(0) })
process.on('SIGTERM', async () => { await cleanup(); process.exit(0) })
process.on('exit', cleanup)

function readTokenFromConfig() {
  const hints = []

  if (process.env.NGROK_CONFIG) hints.push(process.env.NGROK_CONFIG)

  const localAppData = process.env.LOCALAPPDATA
  if (localAppData) hints.push(path.join(localAppData, 'ngrok', 'ngrok.yml'))

  const homeDir = os.homedir()
  if (homeDir) hints.push(path.join(homeDir, '.ngrok2', 'ngrok.yml'))

  for (const candidate of hints) {
    try {
      const stat = fs.statSync(candidate)
      if (!stat.isFile()) continue
      const contents = fs.readFileSync(candidate, 'utf-8')
      const match = contents.match(/authtoken:\s*(['\"]?)([\w-]+)\1/i)
      if (match && match[2]) {
        return match[2].trim()
      }
    } catch (error) {
      // ignore missing files, log other errors at debug level only when env set
      if (process.env.DEBUG?.includes('ngrok')) {
        console.debug(`[ngrok] unable to read token from ${candidate}:`, error)
      }
    }
  }

  return null
}

function resolveConnectOptions() {
  const { NGROK_AUTHTOKEN, NGROK_AUTHTOKEN_FILE, NGROK_REGION } = process.env
  const forwardOptions = { addr: 'http://127.0.0.1:5173', proto: 'http', authtoken_from_env: true }
  let inlineAuthtoken = null

  if (NGROK_REGION) forwardOptions.region = NGROK_REGION

  if (NGROK_AUTHTOKEN) {
    inlineAuthtoken = NGROK_AUTHTOKEN.trim()
    forwardOptions.authtoken_from_env = false
  } else if (NGROK_AUTHTOKEN_FILE) {
    try {
      inlineAuthtoken = fs.readFileSync(NGROK_AUTHTOKEN_FILE, 'utf-8').trim()
      forwardOptions.authtoken_from_env = false
    } catch (error) {
      console.error(`[ngrok] failed to read NGROK_AUTHTOKEN_FILE at ${NGROK_AUTHTOKEN_FILE}`)
      console.error(error)
    }
  } else {
    const tokenFromConfig = readTokenFromConfig()
    if (tokenFromConfig) {
      inlineAuthtoken = tokenFromConfig
      forwardOptions.authtoken_from_env = false
    }
  }

  return { forwardOptions, inlineAuthtoken }
}

function formatAuthHint() {
  return [
    'Получить токен: https://dashboard.ngrok.com/get-started/your-authtoken',
    'Затем выполните команду: ngrok config add-authtoken <ВАШ_ТОКЕН>',
    'Либо установите переменную окружения NGROK_AUTHTOKEN перед запуском.'
  ].join('\n')
}

async function waitForDevServer(origin = 'http://127.0.0.1:5173', attempts = 20, delay = 500) {
  for (let i = 0; i < attempts; i++) {
    try {
      const response = await fetch(origin, { method: 'HEAD' })
      if (response.ok || response.status === 404) return true
    } catch (error) {
      if (error?.cause?.code && error.cause.code !== 'ECONNREFUSED') {
        console.warn('[ngrok] unexpected error while waiting for dev server:', error)
      }
    }
    await new Promise((resolve) => setTimeout(resolve, delay))
  }
  return false
}

async function start() {
  const { forwardOptions, inlineAuthtoken } = resolveConnectOptions()
  const maxAttempts = 5

  console.log('\u001b[35m[ngrok]\u001b[0m waiting for Vite dev server...')
  const serverReady = await waitForDevServer()
  if (!serverReady) {
    console.error('[ngrok] dev server (http://127.0.0.1:5173) did not become ready in time. Make sure Vite is running.')
    process.exit(1)
  }

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      if (attempt > 1) {
        console.log(`[ngrok] retrying (${attempt}/${maxAttempts})...`)
        await killNgrok().catch(() => {})
        await new Promise((resolve) => setTimeout(resolve, attempt * 500))
      }

      if (inlineAuthtoken) {
        await setNgrokAuthtoken(inlineAuthtoken)
      }

      listener = await ngrokForward(forwardOptions)
      tunnelUrl = listener?.url?.() || null

      if (!tunnelUrl) {
        throw new Error('ngrok returned empty url')
      }
      await writeTunnelFile(tunnelUrl)
      console.log(`\u001b[35m[ngrok]\u001b[0m Tunnel ready: ${tunnelUrl}`)
      qrcode.generate(tunnelUrl, { small: true }, (code) => console.log(code))
      if (!keepAliveTimer) {
        keepAliveTimer = setInterval(() => {}, 60_000)
      }
      return
    } catch (error) {
      console.error(`[ngrok] failed to start tunnel (attempt ${attempt})`)
      if (!inlineAuthtoken && !process.env.NGROK_AUTHTOKEN && !process.env.NGROK_AUTHTOKEN_FILE) {
        console.error('[ngrok] токен не найден в окружении. Используется глобальный конфиг ngrok, если он настроен.')
        console.error(formatAuthHint())
      }
      if (error?.body) {
        console.error(error.body)
      } else if (error?.details) {
        console.error(JSON.stringify(error.details, null, 2))
      } else {
        console.error(error)
      }

      tunnelUrl = null
      try { await fs.promises.unlink(OUTPUT_FILE) } catch {}

      if (attempt === maxAttempts) {
        console.error('[ngrok] giving up after multiple attempts')
        process.exit(1)
      }
    }
  }
}

start()
  .then(() => new Promise(() => {}))
  .catch((error) => {
    console.error('[ngrok] unexpected error', error)
    process.exit(1)
  })
