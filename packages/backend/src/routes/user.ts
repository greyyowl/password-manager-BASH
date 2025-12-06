/**
 * User Routes
 * Handles user profile, settings, and sessions
 */

import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../db/prisma';
import { authenticate } from '../middleware/auth';
import { ValidationError, NotFoundError } from '../utils/errors';
import { logger } from '../utils/logger';

const router = Router();

// All user routes require authentication
router.use(authenticate);

// Validation schemas
const updateSettingsSchema = z.object({
  theme: z.enum(['light', 'dark', 'system']).optional(),
  language: z.string().optional(),
  autoLockTimeout: z.number().min(1).max(60).optional(),
  clipboardTimeout: z.number().min(5).max(300).optional(),
  showPasswordStrength: z.boolean().optional(),
  defaultPasswordLength: z.number().min(8).max(64).optional(),
  securityAlerts: z.boolean().optional(),
  breachAlerts: z.boolean().optional(),
  weeklyReport: z.boolean().optional(),
});

/**
 * Get user profile
 */
router.get('/profile', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      include: { settings: true },
    });

    if (!user) {
      throw new NotFoundError('User');
    }

    res.json({
      success: true,
      data: {
        id: user.id,
        email: user.email,
        subscriptionTier: user.subscriptionTier,
        twoFactorEnabled: user.twoFactorEnabled,
        emailVerified: user.emailVerified,
        createdAt: user.createdAt,
        lastLogin: user.lastLogin,
        settings: user.settings,
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Get user settings
 */
router.get('/settings', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const settings = await prisma.userSettings.findUnique({
      where: { userId: req.user!.userId },
    });

    if (!settings) {
      // Create default settings if not exists
      const newSettings = await prisma.userSettings.create({
        data: { userId: req.user!.userId },
      });
      return res.json({ success: true, data: newSettings });
    }

    res.json({ success: true, data: settings });
  } catch (error) {
    next(error);
  }
});

/**
 * Update user settings
 */
router.put('/settings', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const validation = updateSettingsSchema.safeParse(req.body);
    if (!validation.success) {
      throw new ValidationError('Invalid settings data', { errors: validation.error.errors });
    }

    const settings = await prisma.userSettings.upsert({
      where: { userId: req.user!.userId },
      create: {
        userId: req.user!.userId,
        ...validation.data,
      },
      update: validation.data,
    });

    // Log audit event
    await prisma.auditLog.create({
      data: {
        userId: req.user!.userId,
        action: 'settings_change',
        details: validation.data,
        ipAddress: req.ip || 'unknown',
      },
    });

    res.json({ success: true, data: settings });
  } catch (error) {
    next(error);
  }
});

/**
 * Get active sessions
 */
router.get('/sessions', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const sessions = await prisma.session.findMany({
      where: { userId: req.user!.userId },
      orderBy: { lastActivity: 'desc' },
      select: {
        id: true,
        deviceInfo: true,
        ipAddress: true,
        lastActivity: true,
        createdAt: true,
      },
    });

    const currentSessionId = req.sessionId;
    const formattedSessions = sessions.map(session => ({
      ...session,
      isCurrent: session.id === currentSessionId,
    }));

    res.json({ success: true, data: formattedSessions });
  } catch (error) {
    next(error);
  }
});

/**
 * Delete a session (logout from device)
 */
router.delete('/sessions/:sessionId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { sessionId } = req.params;

    const session = await prisma.session.findFirst({
      where: {
        id: sessionId,
        userId: req.user!.userId,
      },
    });

    if (!session) {
      throw new NotFoundError('Session');
    }

    await prisma.session.delete({
      where: { id: sessionId },
    });

    // Log audit event
    await prisma.auditLog.create({
      data: {
        userId: req.user!.userId,
        action: 'logout',
        details: { sessionId },
        ipAddress: req.ip || 'unknown',
      },
    });

    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

/**
 * Delete all other sessions
 */
router.delete('/sessions', async (req: Request, res: Response, next: NextFunction) => {
  try {
    await prisma.session.deleteMany({
      where: {
        userId: req.user!.userId,
        id: { not: req.sessionId },
      },
    });

    // Log audit event
    await prisma.auditLog.create({
      data: {
        userId: req.user!.userId,
        action: 'logout',
        details: { allOtherSessions: true },
        ipAddress: req.ip || 'unknown',
      },
    });

    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

/**
 * Get audit log
 */
router.get('/audit-log', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);
    const skip = (page - 1) * limit;

    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({
        where: { userId: req.user!.userId },
        orderBy: { timestamp: 'desc' },
        skip,
        take: limit,
      }),
      prisma.auditLog.count({
        where: { userId: req.user!.userId },
      }),
    ]);

    res.json({
      success: true,
      data: logs,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Delete account
 */
router.delete('/account', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { masterPasswordHash } = req.body;

    if (!masterPasswordHash) {
      throw new ValidationError('Master password is required');
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
    });

    if (!user) {
      throw new NotFoundError('User');
    }

    // Verify password
    const bcrypt = await import('bcrypt');
    const isValid = await bcrypt.compare(masterPasswordHash, user.masterPasswordHash);
    if (!isValid) {
      throw new ValidationError('Invalid master password');
    }

    // Delete user (cascades to related data)
    await prisma.user.delete({
      where: { id: user.id },
    });

    logger.info('Account deleted', { userId: user.id, email: user.email });

    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

export default router;
