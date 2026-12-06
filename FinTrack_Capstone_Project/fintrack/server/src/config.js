// Reads settings from environment variables (.env in development).
require('dotenv').config({ quiet: true });

const config = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  // The account that registers with this email automatically becomes an admin.
  adminEmail: (process.env.ADMIN_EMAIL || '').trim().toLowerCase(),
  authRateLimit: Number(process.env.AUTH_RATE_LIMIT) || 30,
};
config.isProduction = config.nodeEnv === 'production';

for (const key of ['mongoUri', 'jwtSecret']) {
  if (!config[key]) throw new Error(`Missing environment variable for "${key}". See .env.example`);
}

module.exports = config;
