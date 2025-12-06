/**
 * Security Routes
 * Handles password breach checking and security scoring
 */

import { Router, Request, Response, NextFunction } from 'express';
import * as crypto from 'crypto';
import { prisma } from '../db/prisma';
import { authenticate } from '../middleware/auth';
import { config } from '../config';
import { logger } from '../utils/logger';

const router = Router();

/**
 * Check if a password has been compromised
 * Uses k-anonymity to protect the password
 */
router.post('/check-breach', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { passwordHash } = req.body;

    if (!passwordHash) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Password hash is required' },
      });
    }

    // Get first 5 characters of SHA-1 hash (k-anonymity)
    const sha1 = crypto.createHash('sha1').update(passwordHash).digest('hex').toUpperCase();
    const prefix = sha1.slice(0, 5);
    const suffix = sha1.slice(5);

    // Check cache first
    const cached = await prisma.breachCache.findUnique({
      where: { hashPrefix: prefix },
    });

    let data: string;

    if (cached && cached.expiresAt > new Date()) {
      data = cached.data;
    } else {
      // Fetch from Have I Been Pwned API
      try {
        const response = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`, {
          headers: {
            'User-Agent': 'VaultGuard-PasswordManager',
            ...(config.hibpApiKey && { 'hibp-api-key': config.hibpApiKey }),
          },
        });

        if (!response.ok) {
          throw new Error('HIBP API error');
        }

        data = await response.text();

        // Cache the response
        await prisma.breachCache.upsert({
          where: { hashPrefix: prefix },
          create: {
            hashPrefix: prefix,
            data,
            expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
          },
          update: {
            data,
            fetchedAt: new Date(),
            expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
          },
        });
      } catch (error) {
        // If API fails, return unknown status
        logger.error('HIBP API error', { error });
        return res.json({
          success: true,
          data: { compromised: false, unknown: true },
        });
      }
    }

    // Check if our hash suffix is in the response
    const lines = data.split('\n');
    for (const line of lines) {
      const [hashSuffix, countStr] = line.split(':');
      if (hashSuffix.trim() === suffix) {
        const count = parseInt(countStr.trim(), 10);
        return res.json({
          success: true,
          data: { compromised: true, count },
        });
      }
    }

    res.json({
      success: true,
      data: { compromised: false },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Batch check multiple password hashes
 */
router.post('/check-breach/batch', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { passwordHashes } = req.body;

    if (!Array.isArray(passwordHashes) || passwordHashes.length === 0) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Password hashes array is required' },
      });
    }

    // Limit batch size
    if (passwordHashes.length > 100) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Maximum 100 passwords per batch' },
      });
    }

    const results: Record<string, { compromised: boolean; count?: number }> = {};

    // Group by prefix to minimize API calls
    const prefixGroups = new Map<string, { suffix: string; original: string }[]>();

    for (const hash of passwordHashes) {
      const sha1 = crypto.createHash('sha1').update(hash).digest('hex').toUpperCase();
      const prefix = sha1.slice(0, 5);
      const suffix = sha1.slice(5);

      if (!prefixGroups.has(prefix)) {
        prefixGroups.set(prefix, []);
      }
      prefixGroups.get(prefix)!.push({ suffix, original: hash });
    }

    // Check each prefix group
    for (const [prefix, suffixes] of prefixGroups) {
      try {
        // Check cache
        const cached = await prisma.breachCache.findUnique({
          where: { hashPrefix: prefix },
        });

        let data: string;

        if (cached && cached.expiresAt > new Date()) {
          data = cached.data;
        } else {
          const response = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`, {
            headers: {
              'User-Agent': 'VaultGuard-PasswordManager',
              ...(config.hibpApiKey && { 'hibp-api-key': config.hibpApiKey }),
            },
          });

          if (!response.ok) {
            // Mark all as unknown
            for (const { original } of suffixes) {
              results[original] = { compromised: false };
            }
            continue;
          }

          data = await response.text();

          // Cache
          await prisma.breachCache.upsert({
            where: { hashPrefix: prefix },
            create: {
              hashPrefix: prefix,
              data,
              expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
            },
            update: {
              data,
              fetchedAt: new Date(),
              expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
            },
          });
        }

        // Parse response
        const hashMap = new Map<string, number>();
        const lines = data.split('\n');
        for (const line of lines) {
          const [hashSuffix, countStr] = line.split(':');
          hashMap.set(hashSuffix.trim(), parseInt(countStr.trim(), 10));
        }

        // Check each suffix
        for (const { suffix, original } of suffixes) {
          const count = hashMap.get(suffix);
          if (count !== undefined) {
            results[original] = { compromised: true, count };
          } else {
            results[original] = { compromised: false };
          }
        }
      } catch (error) {
        // Mark all in this group as unknown
        for (const { original } of suffixes) {
          results[original] = { compromised: false };
        }
      }
    }

    res.json({
      success: true,
      data: results,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Get security recommendations
 */
router.get('/recommendations', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      include: { settings: true },
    });

    const recommendations: Array<{
      id: string;
      priority: 'high' | 'medium' | 'low';
      title: string;
      description: string;
      action: string;
    }> = [];

    // Check 2FA
    if (!user?.twoFactorEnabled) {
      recommendations.push({
        id: 'enable-2fa',
        priority: 'high',
        title: 'Enable Two-Factor Authentication',
        description: 'Add an extra layer of security to your account by enabling 2FA.',
        action: 'settings.2fa',
      });
    }

    // Check email verification
    if (!user?.emailVerified) {
      recommendations.push({
        id: 'verify-email',
        priority: 'medium',
        title: 'Verify Your Email',
        description: 'Verify your email address to enable account recovery options.',
        action: 'settings.email',
      });
    }

    // Check auto-lock setting
    if (user?.settings && user.settings.autoLockTimeout > 30) {
      recommendations.push({
        id: 'reduce-auto-lock',
        priority: 'low',
        title: 'Reduce Auto-Lock Timeout',
        description: 'Consider reducing your auto-lock timeout for better security.',
        action: 'settings.security',
      });
    }

    res.json({
      success: true,
      data: recommendations,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
