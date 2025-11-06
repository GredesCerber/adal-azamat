const path = require('path')
require('dotenv').config({ path: path.resolve(__dirname, '.env') })

module.exports = {
  apps: [
    {
      name: "adal-api",
      cwd: "./server",
      script: "npm",
      args: "run start",
      env: {
        NODE_ENV: process.env.NODE_ENV || "production",
        PORT: process.env.PORT || 4510,
        HOST: process.env.HOST || "0.0.0.0",
        JWT_SECRET: process.env.JWT_SECRET,
        DATABASE_URL: process.env.DATABASE_URL || "file:./prisma/dev.db",
        TOTAL_TASKS: process.env.TOTAL_TASKS || 5,
        ALLOWED_DOMAINS: process.env.ALLOWED_DOMAINS || "gmail.com,mail.ru",
        ALLOWED_ORIGINS: process.env.ALLOWED_ORIGINS || "http://localhost:5210"
      },
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      watch: false,
      max_memory_restart: "300M"
    },
    {
      name: "adal-web",
      script: "npx",
      args: `serve -s client/dist -l ${process.env.VITE_PORT || 5210}`,
      env: {
        NODE_ENV: "production"
      },
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      watch: false,
      max_memory_restart: "200M"
    }
  ]
}
