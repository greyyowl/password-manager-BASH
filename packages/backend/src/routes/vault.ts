/**
 * Vault Routes
 * Handles encrypted vault data storage and sync
 */

import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../db/prisma';
import { authenticate } from '../middleware/auth';
import { ValidationError, NotFoundError } from '../utils/errors';
import { logger } from '../utils/logger';

const router = Router();

// All vault routes require authentication
router.use(authenticate);

// Validation schemas
const updateVaultSchema = z.object({
  encryptedData: z.string(),
  vaultSalt: z.string().optional(),
  verificationPayload: z.string().optional(),
  version: z.number().optional(),
});

const syncSchema = z.object({
  encryptedData: z.string(),
  lastSyncVersion: z.number(),
});

/**
 * Get user's vault
 */
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const vault = await prisma.vault.findUnique({
      where: { userId: req.user!.userId },
    });

    if (!vault) {
      throw new NotFoundError('Vault');
    }

    res.json({
      success: true,
      data: {
        encryptedData: vault.encryptedData,
        vaultSalt: vault.vaultSalt,
        verificationPayload: vault.verificationPayload,
        version: vault.version,
        lastModified: vault.lastModified,
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Update vault
 */
router.put('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const validation = updateVaultSchema.safeParse(req.body);
    if (!validation.success) {
      throw new ValidationError('Invalid vault data', { errors: validation.error.errors });
    }

    const { encryptedData, vaultSalt, verificationPayload, version } = validation.data;

    const vault = await prisma.vault.findUnique({
      where: { userId: req.user!.userId },
    });

    if (!vault) {
      throw new NotFoundError('Vault');
    }

    // Check for version conflict
    if (version !== undefined && version !== vault.version) {
      return res.status(409).json({
        success: false,
        error: {
          code: 'SYNC_CONFLICT',
          message: 'Vault version conflict',
          currentVersion: vault.version,
        },
      });
    }

    const updatedVault = await prisma.vault.update({
      where: { userId: req.user!.userId },
      data: {
        encryptedData,
        ...(vaultSalt && { vaultSalt }),
        ...(verificationPayload && { verificationPayload }),
        version: { increment: 1 },
        lastModified: new Date(),
      },
    });

    // Log audit event
    await prisma.auditLog.create({
      data: {
        userId: req.user!.userId,
        action: 'vault_update',
        ipAddress: req.ip || 'unknown',
      },
    });

    res.json({
      success: true,
      data: {
        version: updatedVault.version,
        lastModified: updatedVault.lastModified,
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Sync vault (handles conflict resolution)
 */
router.post('/sync', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const validation = syncSchema.safeParse(req.body);
    if (!validation.success) {
      throw new ValidationError('Invalid sync data', { errors: validation.error.errors });
    }

    const { encryptedData, lastSyncVersion } = validation.data;

    const vault = await prisma.vault.findUnique({
      where: { userId: req.user!.userId },
    });

    if (!vault) {
      throw new NotFoundError('Vault');
    }

    // Check if server has newer version
    if (vault.version > lastSyncVersion) {
      // Conflict - return server version
      return res.status(409).json({
        success: false,
        error: {
          code: 'SYNC_CONFLICT',
          message: 'Server has newer version',
        },
        data: {
          encryptedData: vault.encryptedData,
          version: vault.version,
          lastModified: vault.lastModified,
        },
      });
    }

    // Update vault
    const updatedVault = await prisma.vault.update({
      where: { userId: req.user!.userId },
      data: {
        encryptedData,
        version: { increment: 1 },
        lastModified: new Date(),
      },
    });

    res.json({
      success: true,
      data: {
        version: updatedVault.version,
        lastModified: updatedVault.lastModified,
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Export vault (returns encrypted data)
 */
router.get('/export', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const vault = await prisma.vault.findUnique({
      where: { userId: req.user!.userId },
    });

    if (!vault) {
      throw new NotFoundError('Vault');
    }

    // Log audit event
    await prisma.auditLog.create({
      data: {
        userId: req.user!.userId,
        action: 'export',
        ipAddress: req.ip || 'unknown',
      },
    });

    res.json({
      success: true,
      data: {
        encryptedData: vault.encryptedData,
        vaultSalt: vault.vaultSalt,
        version: vault.version,
        exportedAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Import vault
 */
router.post('/import', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { encryptedData, vaultSalt, verificationPayload } = req.body;

    if (!encryptedData) {
      throw new ValidationError('Encrypted data is required');
    }

    const vault = await prisma.vault.upsert({
      where: { userId: req.user!.userId },
      create: {
        userId: req.user!.userId,
        encryptedData,
        vaultSalt: vaultSalt || '',
        verificationPayload: verificationPayload || '',
      },
      update: {
        encryptedData,
        ...(vaultSalt && { vaultSalt }),
        ...(verificationPayload && { verificationPayload }),
        version: { increment: 1 },
        lastModified: new Date(),
      },
    });

    // Log audit event
    await prisma.auditLog.create({
      data: {
        userId: req.user!.userId,
        action: 'import',
        ipAddress: req.ip || 'unknown',
      },
    });

    logger.info('Vault imported', { userId: req.user!.userId });

    res.json({
      success: true,
      data: {
        version: vault.version,
        lastModified: vault.lastModified,
      },
    });
  } catch (error) {
    next(error);
  }
});

export default router;
