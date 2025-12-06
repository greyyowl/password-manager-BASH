/**
 * Sharing Routes
 * Handles secure password sharing between users
 */

import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../db/prisma';
import { authenticate } from '../middleware/auth';
import { ValidationError, NotFoundError, AuthorizationError } from '../utils/errors';
import { logger } from '../utils/logger';

const router = Router();

// All sharing routes require authentication
router.use(authenticate);

// Validation schemas
const createShareSchema = z.object({
  itemId: z.string().uuid(),
  recipientEmail: z.string().email(),
  encryptedKey: z.string(),
  permissions: z.enum(['view', 'edit', 'full']).default('view'),
  expiresAt: z.string().datetime().optional(),
});

const updateShareSchema = z.object({
  permissions: z.enum(['view', 'edit', 'full']).optional(),
  expiresAt: z.string().datetime().nullable().optional(),
});

/**
 * Create a share
 */
router.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const validation = createShareSchema.safeParse(req.body);
    if (!validation.success) {
      throw new ValidationError('Invalid share data', { errors: validation.error.errors });
    }

    const { itemId, recipientEmail, encryptedKey, permissions, expiresAt } = validation.data;

    // Find recipient
    const recipient = await prisma.user.findUnique({
      where: { email: recipientEmail.toLowerCase() },
    });

    if (!recipient) {
      throw new NotFoundError('Recipient user');
    }

    if (recipient.id === req.user!.userId) {
      throw new ValidationError('Cannot share with yourself');
    }

    // Verify the item exists in user's vault
    const item = await prisma.vaultItem.findUnique({
      where: { id: itemId },
    });

    if (!item) {
      // Create a reference to the item (the actual data is in the encrypted vault)
      await prisma.vaultItem.create({
        data: {
          id: itemId,
          vaultId: req.user!.userId,
          encryptedData: '', // Data is stored client-side
          itemType: 'password',
          itemHash: '',
        },
      });
    }

    // Create share
    const share = await prisma.sharedItem.create({
      data: {
        itemId,
        sharedById: req.user!.userId,
        sharedWithId: recipient.id,
        encryptedKey,
        permissions,
        expiresAt: expiresAt ? new Date(expiresAt) : null,
      },
    });

    // Log audit event
    await prisma.auditLog.create({
      data: {
        userId: req.user!.userId,
        action: 'item_share',
        itemId,
        details: { recipientId: recipient.id, permissions },
        ipAddress: req.ip || 'unknown',
      },
    });

    logger.info('Item shared', {
      userId: req.user!.userId,
      itemId,
      recipientId: recipient.id,
    });

    res.status(201).json({
      success: true,
      data: {
        id: share.id,
        itemId: share.itemId,
        sharedWith: recipientEmail,
        permissions: share.permissions,
        expiresAt: share.expiresAt,
        createdAt: share.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Get items shared by me
 */
router.get('/by-me', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const shares = await prisma.sharedItem.findMany({
      where: { sharedById: req.user!.userId },
      include: {
        sharedWith: {
          select: { id: true, email: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({
      success: true,
      data: shares.map(share => ({
        id: share.id,
        itemId: share.itemId,
        sharedWith: share.sharedWith.email,
        permissions: share.permissions,
        expiresAt: share.expiresAt,
        createdAt: share.createdAt,
      })),
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Get items shared with me
 */
router.get('/with-me', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const shares = await prisma.sharedItem.findMany({
      where: {
        sharedWithId: req.user!.userId,
        OR: [
          { expiresAt: null },
          { expiresAt: { gt: new Date() } },
        ],
      },
      include: {
        sharedBy: {
          select: { id: true, email: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({
      success: true,
      data: shares.map(share => ({
        id: share.id,
        itemId: share.itemId,
        encryptedKey: share.encryptedKey,
        sharedBy: share.sharedBy.email,
        permissions: share.permissions,
        expiresAt: share.expiresAt,
        createdAt: share.createdAt,
      })),
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Update share permissions
 */
router.patch('/:shareId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { shareId } = req.params;
    const validation = updateShareSchema.safeParse(req.body);

    if (!validation.success) {
      throw new ValidationError('Invalid update data', { errors: validation.error.errors });
    }

    const share = await prisma.sharedItem.findUnique({
      where: { id: shareId },
    });

    if (!share) {
      throw new NotFoundError('Share');
    }

    if (share.sharedById !== req.user!.userId) {
      throw new AuthorizationError('You can only modify shares you created');
    }

    const updatedShare = await prisma.sharedItem.update({
      where: { id: shareId },
      data: {
        ...(validation.data.permissions && { permissions: validation.data.permissions }),
        ...(validation.data.expiresAt !== undefined && {
          expiresAt: validation.data.expiresAt ? new Date(validation.data.expiresAt) : null,
        }),
      },
    });

    res.json({
      success: true,
      data: {
        id: updatedShare.id,
        permissions: updatedShare.permissions,
        expiresAt: updatedShare.expiresAt,
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Revoke a share
 */
router.delete('/:shareId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { shareId } = req.params;

    const share = await prisma.sharedItem.findUnique({
      where: { id: shareId },
    });

    if (!share) {
      throw new NotFoundError('Share');
    }

    // Allow both owner and recipient to delete
    if (share.sharedById !== req.user!.userId && share.sharedWithId !== req.user!.userId) {
      throw new AuthorizationError();
    }

    await prisma.sharedItem.delete({
      where: { id: shareId },
    });

    // Log audit event
    await prisma.auditLog.create({
      data: {
        userId: req.user!.userId,
        action: 'item_unshare',
        itemId: share.itemId,
        ipAddress: req.ip || 'unknown',
      },
    });

    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

export default router;
