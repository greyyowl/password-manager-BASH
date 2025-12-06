/**
 * Crypto Types
 */

export interface EncryptedData {
  ciphertext: string;
  iv: string;
  salt: string;
  tag: string;
  version: number;
}

export interface DerivedKey {
  key: string;
  salt: string;
}

export interface HashResult {
  hash: string;
  salt: string;
}

export interface PasswordStrength {
  score: number; // 0-100
  level: 'very_weak' | 'weak' | 'fair' | 'strong' | 'very_strong';
  feedback: string[];
  estimatedCrackTime: string;
}

export interface PasswordGeneratorOptions {
  length: number;
  uppercase: boolean;
  lowercase: boolean;
  numbers: boolean;
  symbols: boolean;
  excludeAmbiguous: boolean;
  excludeSimilar: boolean;
  customExclude?: string;
  minUppercase?: number;
  minLowercase?: number;
  minNumbers?: number;
  minSymbols?: number;
}

export interface VaultItem {
  id: string;
  type: 'password' | 'card' | 'identity' | 'note' | 'bank';
  name: string;
  data: Record<string, any>;
  category?: string;
  tags?: string[];
  favorite: boolean;
  createdAt: string;
  updatedAt: string;
  lastUsed?: string;
}

export interface EncryptedVault {
  items: EncryptedData;
  metadata: {
    itemCount: number;
    lastModified: string;
    version: number;
  };
}

export const CRYPTO_VERSION = 1;
export const SALT_LENGTH = 32;
export const IV_LENGTH = 16;
export const KEY_LENGTH = 32; // 256 bits
export const TAG_LENGTH = 16;
export const PBKDF2_ITERATIONS = 100000;
export const ARGON2_MEMORY_COST = 65536; // 64MB
export const ARGON2_TIME_COST = 3;
export const ARGON2_PARALLELISM = 4;
