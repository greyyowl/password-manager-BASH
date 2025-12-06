/**
 * Encryption Functions
 * Implements AES-256-GCM encryption for vault data
 */

import * as crypto from 'crypto';
import {
  EncryptedData,
  CRYPTO_VERSION,
  IV_LENGTH,
  TAG_LENGTH,
} from './types';
import {
  generateIV,
  generateSalt,
  hexToBuffer,
  bufferToHex,
  bufferToBase64,
  base64ToBuffer,
} from './utils';
import { deriveKeyFromPassword } from './keyDerivation';

/**
 * Encrypt data using AES-256-GCM
 * This is the primary encryption function for vault items
 */
export function encrypt(
  plaintext: string,
  encryptionKey: string,
  additionalData?: string
): EncryptedData {
  const iv = generateIV();
  const ivBuffer = hexToBuffer(iv);
  const keyBuffer = hexToBuffer(encryptionKey);

  const cipher = crypto.createCipheriv('aes-256-gcm', keyBuffer, ivBuffer);

  if (additionalData) {
    cipher.setAAD(Buffer.from(additionalData, 'utf-8'));
  }

  const encrypted = Buffer.concat([
    cipher.update(plaintext, 'utf-8'),
    cipher.final(),
  ]);

  const tag = cipher.getAuthTag();

  return {
    ciphertext: bufferToBase64(encrypted),
    iv,
    salt: '', // Salt is stored separately with the key
    tag: bufferToHex(tag),
    version: CRYPTO_VERSION,
  };
}

/**
 * Decrypt data using AES-256-GCM
 */
export function decrypt(
  encryptedData: EncryptedData,
  encryptionKey: string,
  additionalData?: string
): string {
  const ivBuffer = hexToBuffer(encryptedData.iv);
  const keyBuffer = hexToBuffer(encryptionKey);
  const tagBuffer = hexToBuffer(encryptedData.tag);
  const ciphertext = base64ToBuffer(encryptedData.ciphertext);

  const decipher = crypto.createDecipheriv('aes-256-gcm', keyBuffer, ivBuffer);
  decipher.setAuthTag(tagBuffer);

  if (additionalData) {
    decipher.setAAD(Buffer.from(additionalData, 'utf-8'));
  }

  const decrypted = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]);

  return decrypted.toString('utf-8');
}

/**
 * Encrypt vault data with a master password
 * Combines key derivation and encryption in one step
 */
export function encryptWithPassword(
  plaintext: string,
  masterPassword: string,
  existingSalt?: string
): EncryptedData {
  const { key, salt } = deriveKeyFromPassword(masterPassword, existingSalt);
  const encrypted = encrypt(plaintext, key);
  encrypted.salt = salt;
  return encrypted;
}

/**
 * Decrypt vault data with a master password
 */
export function decryptWithPassword(
  encryptedData: EncryptedData,
  masterPassword: string
): string {
  const { key } = deriveKeyFromPassword(masterPassword, encryptedData.salt);
  return decrypt(encryptedData, key);
}

/**
 * Encrypt an object (serializes to JSON first)
 */
export function encryptObject<T>(obj: T, encryptionKey: string): EncryptedData {
  const json = JSON.stringify(obj);
  return encrypt(json, encryptionKey);
}

/**
 * Decrypt an object
 */
export function decryptObject<T>(
  encryptedData: EncryptedData,
  encryptionKey: string
): T {
  const json = decrypt(encryptedData, encryptionKey);
  return JSON.parse(json) as T;
}

/**
 * Re-encrypt data with a new key (for password changes)
 */
export function reencrypt(
  encryptedData: EncryptedData,
  oldKey: string,
  newKey: string
): EncryptedData {
  const plaintext = decrypt(encryptedData, oldKey);
  return encrypt(plaintext, newKey);
}

/**
 * Encrypt a single vault item
 */
export function encryptVaultItem(
  item: Record<string, any>,
  encryptionKey: string
): EncryptedData {
  return encryptObject(item, encryptionKey);
}

/**
 * Decrypt a single vault item
 */
export function decryptVaultItem<T>(
  encryptedItem: EncryptedData,
  encryptionKey: string
): T {
  return decryptObject<T>(encryptedItem, encryptionKey);
}

/**
 * Create an encrypted blob for the entire vault
 */
export function encryptVault(
  items: Record<string, any>[],
  encryptionKey: string
): EncryptedData {
  return encryptObject(items, encryptionKey);
}

/**
 * Decrypt the entire vault
 */
export function decryptVault<T>(
  encryptedVault: EncryptedData,
  encryptionKey: string
): T[] {
  return decryptObject<T[]>(encryptedVault, encryptionKey);
}

/**
 * Generate a test payload for password verification
 * The client encrypts a known value; successful decryption verifies the password
 */
export function createVerificationPayload(encryptionKey: string): EncryptedData {
  const payload = {
    timestamp: Date.now(),
    verification: 'VAULTGUARD_VERIFICATION_PAYLOAD',
  };
  return encryptObject(payload, encryptionKey);
}

/**
 * Verify the encryption key by decrypting the verification payload
 */
export function verifyEncryptionKey(
  verificationPayload: EncryptedData,
  encryptionKey: string
): boolean {
  try {
    const decrypted = decryptObject<{ verification: string }>(
      verificationPayload,
      encryptionKey
    );
    return decrypted.verification === 'VAULTGUARD_VERIFICATION_PAYLOAD';
  } catch {
    return false;
  }
}

/**
 * Encrypt sensitive field (like credit card number)
 */
export function encryptSensitiveField(
  value: string,
  encryptionKey: string
): string {
  const encrypted = encrypt(value, encryptionKey);
  return JSON.stringify(encrypted);
}

/**
 * Decrypt sensitive field
 */
export function decryptSensitiveField(
  encryptedValue: string,
  encryptionKey: string
): string {
  const encrypted = JSON.parse(encryptedValue) as EncryptedData;
  return decrypt(encrypted, encryptionKey);
}
