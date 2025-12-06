/**
 * Key Derivation Functions
 * Implements secure key derivation for the zero-knowledge architecture
 */

import * as crypto from 'crypto';
import {
  DerivedKey,
  PBKDF2_ITERATIONS,
  KEY_LENGTH,
  SALT_LENGTH,
} from './types';
import { generateSalt, hexToBuffer, bufferToHex } from './utils';

/**
 * Derive an encryption key from a master password using PBKDF2
 * This is the primary key derivation function for client-side encryption
 */
export function deriveKeyFromPassword(
  masterPassword: string,
  salt?: string
): DerivedKey {
  const useSalt = salt || generateSalt();
  const saltBuffer = hexToBuffer(useSalt);

  const keyBuffer = crypto.pbkdf2Sync(
    masterPassword,
    saltBuffer,
    PBKDF2_ITERATIONS,
    KEY_LENGTH,
    'sha512'
  );

  return {
    key: bufferToHex(keyBuffer),
    salt: useSalt,
  };
}

/**
 * Derive multiple keys from a single master password
 * Used to generate separate keys for encryption and authentication
 */
export function deriveMultipleKeys(
  masterPassword: string,
  salt: string,
  keyCount: number = 2
): string[] {
  const saltBuffer = hexToBuffer(salt);
  const keys: string[] = [];

  for (let i = 0; i < keyCount; i++) {
    const info = `key_derivation_${i}`;
    const keyBuffer = crypto.pbkdf2Sync(
      masterPassword + info,
      saltBuffer,
      PBKDF2_ITERATIONS,
      KEY_LENGTH,
      'sha512'
    );
    keys.push(bufferToHex(keyBuffer));
  }

  return keys;
}

/**
 * Derive a vault key from the master key
 * This creates a secondary key specifically for vault encryption
 */
export function deriveVaultKey(masterKey: string, vaultId: string): string {
  const combined = masterKey + vaultId;
  const hash = crypto.createHash('sha512').update(combined).digest();
  return hash.slice(0, KEY_LENGTH).toString('hex');
}

/**
 * Derive a sharing key for secure password sharing
 */
export function deriveSharingKey(
  masterKey: string,
  recipientPublicKey: string
): string {
  const combined = masterKey + recipientPublicKey;
  const hash = crypto.createHash('sha512').update(combined).digest();
  return hash.slice(0, KEY_LENGTH).toString('hex');
}

/**
 * Stretch a password to increase computational cost for attackers
 */
export function stretchPassword(
  password: string,
  iterations: number = PBKDF2_ITERATIONS
): string {
  let result = password;
  const salt = crypto.createHash('sha256').update(password).digest();

  for (let i = 0; i < Math.min(iterations / 1000, 100); i++) {
    result = crypto
      .pbkdf2Sync(result, salt, 1000, KEY_LENGTH, 'sha512')
      .toString('hex');
  }

  return result;
}

/**
 * Generate a recovery key for account recovery
 */
export function generateRecoveryKey(): string {
  const bytes = crypto.randomBytes(32);
  // Format as groups of 4 characters separated by dashes
  const hex = bytes.toString('hex').toUpperCase();
  const groups = hex.match(/.{1,4}/g) || [];
  return groups.slice(0, 8).join('-');
}

/**
 * Verify a recovery key format
 */
export function isValidRecoveryKey(key: string): boolean {
  const pattern = /^[A-F0-9]{4}(-[A-F0-9]{4}){7}$/;
  return pattern.test(key);
}

/**
 * Derive encryption key from recovery key
 */
export function deriveKeyFromRecoveryKey(recoveryKey: string): DerivedKey {
  const cleanKey = recoveryKey.replace(/-/g, '');
  const salt = crypto.createHash('sha256').update(cleanKey).digest('hex');

  return deriveKeyFromPassword(cleanKey, salt);
}

/**
 * Create a key encryption key (KEK) for wrapping other keys
 */
export function createKeyEncryptionKey(masterKey: string): string {
  return crypto
    .createHash('sha256')
    .update('kek:' + masterKey)
    .digest('hex');
}
