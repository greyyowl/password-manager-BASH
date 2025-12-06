/**
 * Hashing Functions
 * Implements secure password hashing for authentication
 */

import * as crypto from 'crypto';
import { HashResult, SALT_LENGTH, PBKDF2_ITERATIONS } from './types';
import { generateSalt, hexToBuffer, bufferToHex, secureCompare } from './utils';

/**
 * Hash a master password for authentication verification
 * Note: This hash is used for server-side verification, NOT for encryption
 * The server never sees the actual master password
 */
export function hashMasterPassword(
  masterPassword: string,
  salt?: string
): HashResult {
  const useSalt = salt || generateSalt();
  const saltBuffer = hexToBuffer(useSalt);

  // First, derive a key from the password
  const derivedKey = crypto.pbkdf2Sync(
    masterPassword,
    saltBuffer,
    PBKDF2_ITERATIONS,
    32,
    'sha512'
  );

  // Then hash the derived key to create the authentication hash
  // This prevents the server from being able to derive the encryption key
  const authHash = crypto
    .createHash('sha256')
    .update(derivedKey)
    .update(saltBuffer)
    .digest('hex');

  return {
    hash: authHash,
    salt: useSalt,
  };
}

/**
 * Verify a master password against a stored hash
 */
export function verifyMasterPassword(
  masterPassword: string,
  storedHash: string,
  salt: string
): boolean {
  const { hash } = hashMasterPassword(masterPassword, salt);
  return secureCompare(hash, storedHash);
}

/**
 * Create a hash of the encryption key for verification
 * This is used to verify the master password without exposing the key
 */
export function createKeyVerificationHash(encryptionKey: string): string {
  return crypto
    .createHash('sha256')
    .update('verify:' + encryptionKey)
    .digest('hex');
}

/**
 * Create a secure hash of data
 */
export function hashData(data: string, algorithm: string = 'sha256'): string {
  return crypto.createHash(algorithm).update(data).digest('hex');
}

/**
 * Create an HMAC for data integrity
 */
export function createHMAC(data: string, key: string): string {
  return crypto.createHmac('sha256', key).update(data).digest('hex');
}

/**
 * Verify an HMAC
 */
export function verifyHMAC(data: string, key: string, mac: string): boolean {
  const computedMac = createHMAC(data, key);
  return secureCompare(computedMac, mac);
}

/**
 * Hash an email for privacy-preserving lookups
 */
export function hashEmail(email: string): string {
  const normalizedEmail = email.toLowerCase().trim();
  return crypto.createHash('sha256').update(normalizedEmail).digest('hex');
}

/**
 * Create a fingerprint of the vault for sync verification
 */
export function createVaultFingerprint(vaultData: string): string {
  return crypto.createHash('sha256').update(vaultData).digest('hex').slice(0, 16);
}

/**
 * Generate a session token hash
 */
export function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

/**
 * Create a device fingerprint hash
 */
export function createDeviceFingerprint(deviceInfo: {
  userAgent: string;
  platform: string;
  language: string;
}): string {
  const data = JSON.stringify(deviceInfo);
  return crypto.createHash('sha256').update(data).digest('hex');
}
