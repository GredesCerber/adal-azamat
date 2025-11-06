module.exports = {
  apps: [
    {
      name: "adal-api",
      cwd: "./server",
      script: "npm",
      args: "run start",
      env: {
        NODE_ENV: "production"
      },
      env_file: "./server/.env",
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      watch: false,
      max_memory_restart: "300M",
      time: true
    }
  ]
}
