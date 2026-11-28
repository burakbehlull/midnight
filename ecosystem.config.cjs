module.exports = {
  apps: [
    {
      name: 'midnight-bot',
      script: 'main.js',
      cwd: '/home/ubuntu/projects/midnight',
      interpreter: 'node',
      env: {
        NODE_ENV: 'production'
      },
      error_file: './logs/bot-error.log',
      out_file: './logs/bot-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      restart_delay: 5000,
      max_restarts: 10,
      min_uptime: '10s'
    },
    {
      name: 'midnight-dashboard',
      script: 'npm',
      args: 'run dev',
      cwd: '/home/ubuntu/projects/midnight/dashboard',
      interpreter: 'none',
      env: {
        NODE_ENV: 'development',
        HOST: '0.0.0.0',
        PORT: 8000
      },
      error_file: './logs/dashboard-error.log',
      out_file: './logs/dashboard-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      restart_delay: 5000,
      max_restarts: 10,
      min_uptime: '10s'
    },
    {
      name: 'midnight-api',
      script: 'api/server.js',
      cwd: '/home/ubuntu/projects/midnight',
      interpreter: 'node',
      env: {
        NODE_ENV: 'production',
        PORT: 3001
      },
      error_file: './logs/api-error.log',
      out_file: './logs/api-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      restart_delay: 5000,
      max_restarts: 10,
      min_uptime: '10s'
    }
  ]
};
