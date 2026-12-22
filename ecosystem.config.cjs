// pm2: the API and the built client. The API reads the root .env itself.
// Run `npm run build` first.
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
    {
      name: 'adal-web',
      script: 'npx',
      args: `serve -s client/dist -l ${process.env.VITE_PORT || 5210}`,
      autorestart: true,
      max_memory_restart: '200M',
    },
  ],
}
