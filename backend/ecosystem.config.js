module.exports = {
  apps: [
    {
      name: "flight-booking-api",
      script: "./bin/www",
      instances: "max", // Use all available CPU cores
      exec_mode: "cluster",
      env: {
        NODE_ENV: "development",
        PORT: 5000,
      },
      env_production: {
        NODE_ENV: "production",
        PORT: 5000,
      },
      // Logging
      log_file: "./logs/combined.log",
      out_file: "./logs/out.log",
      error_file: "./logs/error.log",
      log_date_format: "YYYY-MM-DD HH:mm:ss Z",

      // Auto restart configuration
      watch: false, // Set to true for development
      ignore_watch: ["node_modules", "logs", "tests"],
      max_memory_restart: "1G",

      // Advanced configuration
      min_uptime: "10s",
      max_restarts: 10,
      autorestart: true,

      // Health monitoring
      health_check_grace_period: 3000,
      health_check_fatal_exceptions: true,
    },
  ],

  deploy: {
    production: {
      user: "deploy",
      host: "your-server.com",
      ref: "origin/main",
      repo: "git@github.com:your-username/flight-booking-system.git",
      path: "/var/www/flight-booking-system",
      "pre-deploy-local": "",
      "post-deploy":
        "npm install --production && npm run seed && node scripts/optimizeDatabase.js && pm2 reload ecosystem.config.js --env production",
      "pre-setup": "",
    },
  },
};
