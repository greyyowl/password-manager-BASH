/**
 * Authentication Routes
 */

import { Router, Request, Response, NextFunction } from 'express';
import bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';
import { authenticator } from 'otplib';
import * as QRCode from 'qrcode';
import { z } from 'zod';
import { prisma } from '../db/prisma';
import { config } from '../config';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  generateEmailVerificationToken,
  generatePasswordResetToken,
} from '../utils/jwt';
import { logger } from '../utils/logger';
import {
  AuthenticationError,
  ValidationError,
  NotFoundError,
  ConflictError,
  TwoFactorRequiredError,
  AccountLockedError,
} from '../utils/errors';
import { authenticate } from '../middleware/auth';

const router = Router();

// Validation schemas
const registerSchema = z.object({
  email: z.string().email(),
  masterPasswordHash: z.string().min(64),
  passwordSalt: z.string().min(32),
  encryptedVault: z.string(),
  vaultSalt: z.string().min(32),
  verificationPayload: z.string(),
  deviceInfo: z.object({
    browser: z.string(),
    browserVersion: z.string(),
    os: z.string(),
    osVersion: z.string(),
    deviceType: z.enum(['desktop', 'mobile', 'tablet']),
    deviceName: z.string().optional(),
  }),
});

const loginSchema = z.object({
  email: z.string().email(),
  masterPasswordHash: z.string().min(64),
  deviceInfo: z.object({
    browser: z.string(),
    browserVersion: z.string(),
    os: z.string(),
    osVersion: z.string(),
    deviceType: z.enum(['desktop', 'mobile', 'tablet']),
    deviceName: z.string().optional(),
  }),
  twoFactorCode: z.string().optional(),
});

/**
 * Register a new user
 */
router.post('/register', async (req: Request, res: Response, next: NextFunction) => {
  try {
    // Validate input
    const validation = registerSchema.safeParse(req.body);
    if (!validation.success) {
      throw new ValidationError('Invalid registration data', { errors: validation.error.errors });
    }

    const { email, masterPasswordHash, passwordSalt, encryptedVault, vaultSalt, verificationPayload, deviceInfo } = validation.data;

    // Check if email already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (existingUser) {
      throw new ConflictError('An account with this email already exists');
    }

    // Hash the master password hash for storage (double hashing for security)
    const storedHash = await bcrypt.hash(masterPasswordHash, 12);
    const emailHash = await bcrypt.hash(email.toLowerCase(), 10);

    // Create user and vault in transaction
    const user = await prisma.$transaction(async (tx) => {
      // Create user
      const newUser = await tx.user.create({
        data: {
          email: email.toLowerCase(),
          emailHash,
          masterPasswordHash: storedHash,
          passwordSalt,
          emailVerificationToken: uuidv4(),
        },
      });

      // Create vault
      await tx.vault.create({
        data: {
          userId: newUser.id,
          encryptedData: encryptedVault,
          vaultSalt,
          verificationPayload,
        },
      });

      // Create default settings
      await tx.userSettings.create({
        data: {
          userId: newUser.id,
        },
      });

      return newUser;
    });

    // Create session
    const sessionId = uuidv4();
    const refreshToken = generateRefreshToken({ userId: user.id, email: user.email, sessionId });
    const accessToken = generateAccessToken({ userId: user.id, email: user.email, sessionId });

    await prisma.session.create({
      data: {
        id: sessionId,
        userId: user.id,
        refreshToken,
        deviceInfo: deviceInfo as any,
        ipAddress: req.ip || 'unknown',
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      },
    });

    // Log audit event
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'register',
        ipAddress: req.ip || 'unknown',
        deviceInfo: deviceInfo as any,
      },
    });

    logger.info('New user registered', { userId: user.id, email: user.email });

    res.status(201).json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          subscriptionTier: user.subscriptionTier,
          twoFactorEnabled: user.twoFactorEnabled,
          createdAt: user.createdAt,
        },
        accessToken,
        refreshToken,
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Login
 */
router.post('/login', async (req: Request, res: Response, next: NextFunction) => {
  try {
    // Validate input
    const validation = loginSchema.safeParse(req.body);
    if (!validation.success) {
      throw new ValidationError('Invalid login data', { errors: validation.error.errors });
    }

    const { email, masterPasswordHash, deviceInfo, twoFactorCode } = validation.data;

    // Find user
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      include: { vault: true, settings: true },
    });

    if (!user) {
      throw new AuthenticationError('Invalid email or password');
    }

    // Check if account is locked
    if (user.lockedUntil && user.lockedUntil > new Date()) {
      throw new AccountLockedError(user.lockedUntil);
    }

    // Verify password
    const isValid = await bcrypt.compare(masterPasswordHash, user.masterPasswordHash);
    if (!isValid) {
      // Increment failed login attempts
      const failedAttempts = user.failedLoginAttempts + 1;
      const updates: any = { failedLoginAttempts: failedAttempts };

      if (failedAttempts >= config.maxLoginAttempts) {
        updates.lockedUntil = new Date(Date.now() + config.lockoutDuration);
        logger.warn('Account locked due to failed login attempts', { userId: user.id, email: user.email });
      }

      await prisma.user.update({
        where: { id: user.id },
        data: updates,
      });

      throw new AuthenticationError('Invalid email or password');
    }

    // Check 2FA if enabled
    if (user.twoFactorEnabled) {
      if (!twoFactorCode) {
        throw new TwoFactorRequiredError();
      }

      if (!user.twoFactorSecret) {
        throw new AuthenticationError('2FA configuration error');
      }

      const isValidCode = authenticator.verify({
        token: twoFactorCode,
        secret: user.twoFactorSecret,
      });

      if (!isValidCode) {
        throw new AuthenticationError('Invalid 2FA code', 'INVALID_TWO_FACTOR_CODE');
      }
    }

    // Reset failed login attempts
    await prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginAttempts: 0,
        lockedUntil: null,
        lastLogin: new Date(),
      },
    });

    // Clean up old sessions (keep only 10 most recent)
    const sessions = await prisma.session.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
    });

    if (sessions.length >= config.maxSessions) {
      const sessionsToDelete = sessions.slice(config.maxSessions - 1);
      await prisma.session.deleteMany({
        where: { id: { in: sessionsToDelete.map(s => s.id) } },
      });
    }

    // Create new session
    const sessionId = uuidv4();
    const refreshToken = generateRefreshToken({ userId: user.id, email: user.email, sessionId });
    const accessToken = generateAccessToken({ userId: user.id, email: user.email, sessionId });

    await prisma.session.create({
      data: {
        id: sessionId,
        userId: user.id,
        refreshToken,
        deviceInfo: deviceInfo as any,
        ipAddress: req.ip || 'unknown',
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    // Log audit event
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'login',
        ipAddress: req.ip || 'unknown',
        deviceInfo: deviceInfo as any,
      },
    });

    logger.info('User logged in', { userId: user.id, email: user.email });

    res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          subscriptionTier: user.subscriptionTier,
          twoFactorEnabled: user.twoFactorEnabled,
          createdAt: user.createdAt,
          settings: user.settings,
        },
        accessToken,
        refreshToken,
        encryptedVault: user.vault?.encryptedData,
        vaultSalt: user.vault?.vaultSalt,
        verificationPayload: user.vault?.verificationPayload,
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Refresh access token
 */
router.post('/refresh', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      throw new AuthenticationError('Refresh token required', 'INVALID_TOKEN');
    }

    const payload = verifyRefreshToken(refreshToken);
    if (!payload) {
      throw new AuthenticationError('Invalid refresh token', 'INVALID_TOKEN');
    }

    // Find session
    const session = await prisma.session.findUnique({
      where: { refreshToken },
      include: { user: true },
    });

    if (!session || session.expiresAt < new Date()) {
      throw new AuthenticationError('Session expired', 'TOKEN_EXPIRED');
    }

    // Generate new tokens
    const newAccessToken = generateAccessToken({
      userId: session.user.id,
      email: session.user.email,
      sessionId: session.id,
    });

    res.json({
      success: true,
      data: { accessToken: newAccessToken },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Logout
 */
router.post('/logout', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    // Delete session
    await prisma.session.delete({
      where: { id: req.sessionId },
    });

    // Log audit event
    await prisma.auditLog.create({
      data: {
        userId: req.user!.userId,
        action: 'logout',
        ipAddress: req.ip || 'unknown',
      },
    });

    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

/**
 * Setup 2FA
 */
router.post('/2fa/setup', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
    });

    if (!user) {
      throw new NotFoundError('User');
    }

    if (user.twoFactorEnabled) {
      throw new ConflictError('2FA is already enabled');
    }

    // Generate secret
    const secret = authenticator.generateSecret();
    const otpauth = authenticator.keyuri(user.email, 'VaultGuard', secret);

    // Generate QR code
    const qrCode = await QRCode.toDataURL(otpauth);

    // Store secret temporarily (not enabled until verified)
    await prisma.user.update({
      where: { id: user.id },
      data: { twoFactorSecret: secret },
    });

    res.json({
      success: true,
      data: {
        secret,
        qrCode,
        otpauth,
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Verify and enable 2FA
 */
router.post('/2fa/verify', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { code } = req.body;

    if (!code || !/^\d{6}$/.test(code)) {
      throw new ValidationError('Invalid 2FA code format');
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
    });

    if (!user || !user.twoFactorSecret) {
      throw new NotFoundError('2FA setup');
    }

    const isValid = authenticator.verify({
      token: code,
      secret: user.twoFactorSecret,
    });

    if (!isValid) {
      throw new AuthenticationError('Invalid 2FA code', 'INVALID_TWO_FACTOR_CODE');
    }

    // Enable 2FA
    await prisma.user.update({
      where: { id: user.id },
      data: { twoFactorEnabled: true },
    });

    // Log audit event
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: '2fa_enable',
        ipAddress: req.ip || 'unknown',
      },
    });

    logger.info('2FA enabled', { userId: user.id });

    res.json({
      success: true,
      data: { message: '2FA enabled successfully' },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Disable 2FA
 */
router.post('/2fa/disable', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { code, masterPasswordHash } = req.body;

    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
    });

    if (!user) {
      throw new NotFoundError('User');
    }

    // Verify master password
    const isValidPassword = await bcrypt.compare(masterPasswordHash, user.masterPasswordHash);
    if (!isValidPassword) {
      throw new AuthenticationError('Invalid master password');
    }

    // Verify 2FA code
    if (user.twoFactorEnabled && user.twoFactorSecret) {
      const isValidCode = authenticator.verify({
        token: code,
        secret: user.twoFactorSecret,
      });

      if (!isValidCode) {
        throw new AuthenticationError('Invalid 2FA code', 'INVALID_TWO_FACTOR_CODE');
      }
    }

    // Disable 2FA
    await prisma.user.update({
      where: { id: user.id },
      data: {
        twoFactorEnabled: false,
        twoFactorSecret: null,
      },
    });

    // Log audit event
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: '2fa_disable',
        ipAddress: req.ip || 'unknown',
      },
    });

    logger.info('2FA disabled', { userId: user.id });

    res.json({
      success: true,
      data: { message: '2FA disabled successfully' },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Change master password
 */
router.post('/change-password', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const {
      currentMasterPasswordHash,
      newMasterPasswordHash,
      newPasswordSalt,
      newEncryptedVault,
      newVaultSalt,
      newVerificationPayload,
    } = req.body;

    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      include: { vault: true },
    });

    if (!user) {
      throw new NotFoundError('User');
    }

    // Verify current password
    const isValid = await bcrypt.compare(currentMasterPasswordHash, user.masterPasswordHash);
    if (!isValid) {
      throw new AuthenticationError('Invalid current password');
    }

    // Hash new password
    const storedHash = await bcrypt.hash(newMasterPasswordHash, 12);

    // Update user and vault in transaction
    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: {
          masterPasswordHash: storedHash,
          passwordSalt: newPasswordSalt,
        },
      });

      await tx.vault.update({
        where: { userId: user.id },
        data: {
          encryptedData: newEncryptedVault,
          vaultSalt: newVaultSalt,
          verificationPayload: newVerificationPayload,
          version: { increment: 1 },
        },
      });
    });

    // Invalidate all other sessions
    await prisma.session.deleteMany({
      where: {
        userId: user.id,
        id: { not: req.sessionId },
      },
    });

    // Log audit event
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'password_change',
        ipAddress: req.ip || 'unknown',
      },
    });

    logger.info('Password changed', { userId: user.id });

    res.json({
      success: true,
      data: { message: 'Password changed successfully' },
    });
  } catch (error) {
    next(error);
  }
});

export default router;
