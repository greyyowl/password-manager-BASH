/**
 * Authentication Middleware
 */

import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken, TokenPayload } from '../utils/jwt';
import { AuthenticationError } from '../utils/errors';
import { prisma } from '../db/prisma';

// Extend Express Request type
declare global {
  namespace Express {
    interface Request {
      user?: TokenPayload;
      sessionId?: string;
    }
  }
}

/**
 * Verify JWT and attach user to request
 */
export async function authenticate(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    // Get token from header
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AuthenticationError('No token provided', 'INVALID_TOKEN');
    }

    const token = authHeader.substring(7);
    const payload = verifyAccessToken(token);

    if (!payload) {
      throw new AuthenticationError('Invalid or expired token', 'INVALID_TOKEN');
    }

    // Verify session is still valid
    const session = await prisma.session.findUnique({
      where: { id: payload.sessionId },
    });

    if (!session || session.expiresAt < new Date()) {
      throw new AuthenticationError('Session expired', 'TOKEN_EXPIRED');
    }

    // Update last activity
    await prisma.session.update({
      where: { id: payload.sessionId },
      data: { lastActivity: new Date() },
    });

    // Attach user to request
    req.user = payload;
    req.sessionId = payload.sessionId;

    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Optional authentication - doesn't fail if no token
 */
export async function optionalAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next();
    }

    const token = authHeader.substring(7);
    const payload = verifyAccessToken(token);

    if (payload) {
      req.user = payload;
      req.sessionId = payload.sessionId;
    }

    next();
  } catch {
    // Ignore errors for optional auth
    next();
  }
}

/**
 * Check if user has required subscription tier
 */
export function requireSubscription(...tiers: string[]) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw new AuthenticationError();
      }

      const user = await prisma.user.findUnique({
        where: { id: req.user.userId },
        select: { subscriptionTier: true },
      });

      if (!user || !tiers.includes(user.subscriptionTier)) {
        throw new AuthenticationError(
          'This feature requires a premium subscription',
          'SUBSCRIPTION_REQUIRED'
        );
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}
