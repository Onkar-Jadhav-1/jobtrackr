import 'dotenv/config';

const nodeEnv = process.env.NODE_ENV ?? 'development';

const env = {
  nodeEnv,
  isProduction: nodeEnv === 'production',
  isTest: nodeEnv === 'test',
  port: Number(process.env.PORT) || 5000,
  useEmbeddedDb: process.env.USE_EMBEDDED_DB === 'true',
  mongoUri: process.env.MONGO_URI ?? 'mongodb://127.0.0.1:27017/jobtrackr',
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  clientOrigin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173',
};

if (!env.jwtSecret || env.jwtSecret === 'change-me') {
  if (env.isProduction) {
    throw new Error('JWT_SECRET must be set to a strong value in production');
  }
  env.jwtSecret = 'dev-only-insecure-secret';
  if (!env.isTest) console.warn('JWT_SECRET not set - using an insecure development secret.');
}

export default env;
