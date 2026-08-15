import jwt from 'jsonwebtoken';
import { AuthTokenPayload } from '../types';
import { config } from '../config';

export const createAccessToken = (user: AuthTokenPayload) =>
  jwt.sign(user, config.jwtSecret, { expiresIn: config.jwtExpiresIn });

export const createRefreshToken = (user: AuthTokenPayload) =>
  jwt.sign(user, config.jwtRefreshSecret, { expiresIn: config.jwtRefreshExpiresIn });

export const verifyAccessToken = (token: string) =>
  jwt.verify(token, config.jwtSecret) as AuthTokenPayload;

export const verifyRefreshToken = (token: string) =>
  jwt.verify(token, config.jwtRefreshSecret) as AuthTokenPayload;
