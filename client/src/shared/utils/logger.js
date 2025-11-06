// Lightweight structured logger. Extend later with log levels & sinks.
export function createLogger(scope) {
  function base(level, msg, meta) {
    const entry = { time: new Date().toISOString(), level, scope, msg, ...(meta || {}) }
    // For now output JSON line; production could route differently.
    if (level === 'error') {
      console.error(JSON.stringify(entry))
    } else if (level === 'warn') {
      console.warn(JSON.stringify(entry))
    } else {
      console.log(JSON.stringify(entry))
    }
  }
  return {
    info: (m, meta) => base('info', m, meta),
    warn: (m, meta) => base('warn', m, meta),
    error: (m, meta) => base('error', m, meta),
    debug: (m, meta) => {
      // Use import.meta when available (ESM in browser / Vite). Fallback to always log in non-prod unknown env.
      try {
        if (typeof import.meta !== 'undefined') {
          if (import.meta?.env?.MODE !== 'production') base('debug', m, meta)
          return
        }
      } catch {
        // ignore detection errors
      }
      // Node or unknown environment: guard by NODE_ENV if present
      if (process?.env?.NODE_ENV && process.env.NODE_ENV === 'production') return
      base('debug', m, meta)
    },
  }
}
