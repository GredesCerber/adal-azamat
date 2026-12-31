// pm2: the API. It reads the root .env itself.
// The built client (`npm run build`) is served by nginx, see deploy/nginx.conf.example.
module.exports = {
  apps: [
    {
      name: 'adal-api',
      cwd: './server',
      script: 'index.js',
      env: { NODE_ENV: 'production' },
      autorestart: true,
      max_memory_restart: '300M',
      time: true,
    },
  ],
}
