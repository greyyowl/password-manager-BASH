/**
 * JWT Utility Functions
 */

import jwt, { SignOptions, JwtPayload } from 'jsonwebtoken';
import { config } from '../config';

export interface TokenPayload {
  userId: string;
  email: string;
  sessionId: string;
}

/**
 * Generate an access token
 */
export function generateAccessToken(payload: TokenPayload): string {
  const options: SignOptions = {
    expiresIn: config.accessTokenExpiry as string,
    issuer: 'vaultguard',
    audience: 'vaultguard-api',
  };

  return jwt.sign(payload, config.jwtAccessSecret, options);
}

/**
 * Generate a refresh token
 */
export function generateRefreshToken(payload: TokenPayload): string {
  const options: SignOptions = {
    expiresIn: config.refreshTokenExpiry as string,
    issuer: 'vaultguard',
    audience: 'vaultguard-api',
  };

  return jwt.sign(payload, config.jwtRefreshSecret, options);
}

/**
 * Verify an access token
 */
export function verifyAccessToken(token: string): TokenPayload | null {
  try {
    const decoded = jwt.verify(token, config.jwtAccessSecret, {
      issuer: 'vaultguard',
      audience: 'vaultguard-api',
    }) as JwtPayload & TokenPayload;

    return {
      userId: decoded.userId,
      email: decoded.email,
      sessionId: decoded.sessionId,
    };
  } catch {
    return null;
  }
}

/**
 * Verify a refresh token
 */
export function verifyRefreshToken(token: string): TokenPayload | null {
  try {
    const decoded = jwt.verify(token, config.jwtRefreshSecret, {
      issuer: 'vaultguard',
      audience: 'vaultguard-api',
    }) as JwtPayload & TokenPayload;

    return {
      userId: decoded.userId,
      email: decoded.email,
      sessionId: decoded.sessionId,
    };
  } catch {
    return null;
  }
}

/**
 * Decode a token without verification (for debugging)
 */
export function decodeToken(token: string): JwtPayload | null {
  try {
    return jwt.decode(token) as JwtPayload;
  } catch {
    return null;
  }
}

/**
 * Generate email verification token
 */
export function generateEmailVerificationToken(userId: string, email: string): string {
  const options: SignOptions = {
    expiresIn: '24h',
    issuer: 'vaultguard',
  };

  return jwt.sign({ userId, email, purpose: 'email-verification' }, config.jwtAccessSecret, options);
}

/**
 * Verify email verification token
 */
export function verifyEmailVerificationToken(token: string): { userId: string; email: string } | null {
  try {
    const decoded = jwt.verify(token, config.jwtAccessSecret, {
      issuer: 'vaultguard',
    }) as JwtPayload & { userId: string; email: string; purpose: string };

    if (decoded.purpose !== 'email-verification') {
      return null;
    }

    return { userId: decoded.userId, email: decoded.email };
  } catch {
    return null;
  }
}

/**
 * Generate password reset token
 */
export function generatePasswordResetToken(userId: string, email: string): string {
  const options: SignOptions = {
    expiresIn: '1h',
    issuer: 'vaultguard',
  };

  return jwt.sign({ userId, email, purpose: 'password-reset' }, config.jwtAccessSecret, options);
}

/**
 * Verify password reset token
 */
export function verifyPasswordResetToken(token: string): { userId: string; email: string } | null {
  try {
    const decoded = jwt.verify(token, config.jwtAccessSecret, {
      issuer: 'vaultguard',
    }) as JwtPayload & { userId: string; email: string; purpose: string };

    if (decoded.purpose !== 'password-reset') {
      return null;
    }

    return { userId: decoded.userId, email: decoded.email };
  } catch {
    return null;
  }
}
