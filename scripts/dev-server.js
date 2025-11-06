#!/usr/bin/env node
// Starts server only if the configured port is free; otherwise keeps process alive.
import net from 'node:net'
import { spawn } from 'node:child_process'

const PORT = process.env.PORT ? Number(process.env.PORT) : 4510
const HOST = '127.0.0.1'

function waitForever() {
  // Keep the process alive so concurrently doesn't exit
  setInterval(() => {}, 1 << 30)
}

function tryConnect() {
  return new Promise((resolve) => {
    const socket = new net.Socket()
    socket.setTimeout(800)
    socket.once('connect', () => { socket.destroy(); resolve(true) })
    socket.once('timeout', () => { socket.destroy(); resolve(false) })
    socket.once('error', () => { resolve(false) })
    socket.connect(PORT, HOST)
  })
}

(async () => {
  const inUse = await tryConnect()
  if (inUse) {
    console.log(`Server already running on http://${HOST}:${PORT}`)
    return waitForever()
  }
  const cmd = process.platform === 'win32' ? 'npm --prefix server run dev' : 'npm --prefix server run dev'
  const child = spawn(cmd, { stdio: 'inherit', shell: true })
  child.on('error', (err) => {
    console.error('Failed to start server process:', err?.message || err)
    waitForever()
  })
  child.on('exit', (code) => process.exit(code ?? 0))
})()
