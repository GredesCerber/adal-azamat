module.exports = {
  apps: [
    {
      name: "adal-api",
      cwd: "./server",
      script: "npm",
      args: "run start",
      // Load server/.env and also export minimal overrides here
      env_file: "../server/.env",
      env: {
        NODE_ENV: "production",
        PORT: 4510,
        HOST: "0.0.0.0"
      },
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      watch: false,
      max_memory_restart: "300M"
    }
  ]
}
