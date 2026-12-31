import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import config from '../../ecosystem.config.cjs'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..')

describe('pm2 config', () => {
  it('starts only programs of this repository', () => {
    expect(config.apps.length).toBeGreaterThan(0)
    for (const { cwd = '.', script } of config.apps) {
      expect(fs.existsSync(path.resolve(root, cwd, script)), script).toBe(true)
    }
  })
})
