import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: Number(process.env.API_GATEWAY_PORT || 3000),
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-key',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'dev-refresh-secret-key',
  jwtExpiresIn: Number(process.env.JWT_EXPIRATION || 900),
  jwtRefreshExpiresIn: Number(process.env.JWT_REFRESH_EXPIRATION || 604800),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
};
