// PM2: mantiene la API arriba y la reinicia si se cae.  pm2 start deploy/ecosystem.config.cjs
module.exports = {
  apps: [{
    name: 'aguamarina-api',
    cwd: './server',
    script: 'src/index.js',
    instances: 1, // una sola cabina: el candado de agenda vive en la base, pero 1 proceso basta
    env: { NODE_ENV: 'production', PORT: 4000, TRUST_PROXY: 1 }, // el resto (secretos, DB) va en server/.env
    max_memory_restart: '300M',
  }],
};
