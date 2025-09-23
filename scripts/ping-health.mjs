const url = process.argv[2] || 'http://127.0.0.1:4000/api/health'
try {
  const res = await fetch(url)
  const text = await res.text()
  console.log('STATUS', res.status)
  console.log('BODY', text)
  process.exit(res.ok ? 0 : 1)
} catch (e) {
  console.error('ERROR', e?.message || e)
  process.exit(1)
}
