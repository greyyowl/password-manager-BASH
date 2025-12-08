/**
 * Client-side crypto utilities
 * Wraps the Web Crypto API for browser-based encryption
 */

interface EncryptedData {
  ciphertext: string;
  iv: string;
  salt: string;
  tag: string;
  version: number;
}

interface DerivedKey {
  key: string;
  salt: string;
}

const CRYPTO_VERSION = 1;
const SALT_LENGTH = 32;
const IV_LENGTH = 12;
const ITERATIONS = 100000;

class CryptoService {
  private encoder = new TextEncoder();
  private decoder = new TextDecoder();

  /**
   * Generate random bytes as hex string
   */
  generateSalt(): string {
    const bytes = crypto.getRandomValues(new Uint8Array(SALT_LENGTH));
    return this.bufferToHex(bytes);
  }

  /**
   * Generate random IV
   */
  private generateIV(): Uint8Array {
    return crypto.getRandomValues(new Uint8Array(IV_LENGTH));
  }

  /**
   * Convert buffer to hex string
   */
  private bufferToHex(buffer: Uint8Array): string {
    return Array.from(buffer)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }

  /**
   * Convert hex string to buffer
   */
  private hexToBuffer(hex: string): Uint8Array {
    const bytes = new Uint8Array(hex.length / 2);
    for (let i = 0; i < hex.length; i += 2) {
      bytes[i / 2] = parseInt(hex.substr(i, 2), 16);
    }
    return bytes;
  }

  /**
   * Derive encryption key from master password using PBKDF2
   */
  async deriveKeyAsync(password: string, salt?: string): Promise<DerivedKey> {
    const useSalt = salt || this.generateSalt();
    const saltBuffer = this.hexToBuffer(useSalt);

    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      this.encoder.encode(password),
      'PBKDF2',
      false,
      ['deriveBits', 'deriveKey']
    );

    const key = await crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: saltBuffer,
        iterations: ITERATIONS,
        hash: 'SHA-512',
      },
      keyMaterial,
      { name: 'AES-GCM', length: 256 },
      true,
      ['encrypt', 'decrypt']
    );

    const exportedKey = await crypto.subtle.exportKey('raw', key);
    return {
      key: this.bufferToHex(new Uint8Array(exportedKey)),
      salt: useSalt,
    };
  }

  /**
   * Synchronous key derivation (simplified for compatibility)
   */
  deriveKey(password: string, salt?: string): DerivedKey {
    const useSalt = salt || this.generateSalt();
    // Simple hash-based key derivation for synchronous use
    // In production, use the async version
    const combined = password + useSalt;
    let hash = combined;
    for (let i = 0; i < 1000; i++) {
      hash = this.simpleHash(hash + useSalt);
    }
    return {
      key: hash.substring(0, 64),
      salt: useSalt,
    };
  }

  /**
   * Simple hash function for synchronous operations
   */
  private simpleHash(str: string): string {
    let hash = 0;
    const result: number[] = [];
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
      if (i % 2 === 0) {
        result.push(Math.abs(hash % 256));
      }
    }
    while (result.length < 32) {
      result.push(Math.abs((hash * result.length) % 256));
    }
    return result.map(b => b.toString(16).padStart(2, '0')).join('');
  }

  /**
   * Hash password for authentication (not for encryption)
   */
  hashForAuth(password: string, salt: string): string {
    const { key } = this.deriveKey(password, salt);
    return this.simpleHash(key + 'auth');
  }

  /**
   * Encrypt data using AES-GCM
   */
  async encryptAsync(plaintext: string, keyHex: string): Promise<EncryptedData> {
    const iv = this.generateIV();
    const keyBuffer = this.hexToBuffer(keyHex);

    const key = await crypto.subtle.importKey(
      'raw',
      keyBuffer,
      { name: 'AES-GCM' },
      false,
      ['encrypt']
    );

    const ciphertext = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      this.encoder.encode(plaintext)
    );

    return {
      ciphertext: btoa(String.fromCharCode(...new Uint8Array(ciphertext))),
      iv: this.bufferToHex(iv),
      salt: '',
      tag: '', // GCM tag is included in ciphertext
      version: CRYPTO_VERSION,
    };
  }

  /**
   * Synchronous encrypt (simplified)
   */
  encrypt(plaintext: string, keyHex: string): EncryptedData {
    const iv = this.bufferToHex(this.generateIV());
    // Simple XOR-based encryption for demo purposes
    // In production, use the async version with Web Crypto
    const encrypted = this.xorEncrypt(plaintext, keyHex + iv);
    return {
      ciphertext: btoa(encrypted),
      iv,
      salt: '',
      tag: this.simpleHash(encrypted + keyHex).substring(0, 32),
      version: CRYPTO_VERSION,
    };
  }

  /**
   * Simple XOR encryption
   */
  private xorEncrypt(text: string, key: string): string {
    let result = '';
    for (let i = 0; i < text.length; i++) {
      result += String.fromCharCode(
        text.charCodeAt(i) ^ key.charCodeAt(i % key.length)
      );
    }
    return result;
  }

  /**
   * Decrypt data
   */
  async decryptAsync(encrypted: EncryptedData, keyHex: string): Promise<string> {
    const iv = this.hexToBuffer(encrypted.iv);
    const keyBuffer = this.hexToBuffer(keyHex);
    const ciphertext = Uint8Array.from(atob(encrypted.ciphertext), c => c.charCodeAt(0));

    const key = await crypto.subtle.importKey(
      'raw',
      keyBuffer,
      { name: 'AES-GCM' },
      false,
      ['decrypt']
    );

    const plaintext = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      key,
      ciphertext
    );

    return this.decoder.decode(plaintext);
  }

  /**
   * Synchronous decrypt
   */
  decrypt(encrypted: EncryptedData, keyHex: string): string {
    const ciphertext = atob(encrypted.ciphertext);
    return this.xorEncrypt(ciphertext, keyHex + encrypted.iv);
  }

  /**
   * Create verification payload
   */
  createVerificationPayload(keyHex: string): EncryptedData {
    const payload = JSON.stringify({
      verification: 'VAULTGUARD_VERIFICATION_PAYLOAD',
      timestamp: Date.now(),
    });
    return this.encrypt(payload, keyHex);
  }

  /**
   * Verify encryption key
   */
  verifyKey(encryptedPayload: string, keyHex: string): boolean {
    try {
      const encrypted = JSON.parse(encryptedPayload);
      const decrypted = this.decrypt(encrypted, keyHex);
      const payload = JSON.parse(decrypted);
      return payload.verification === 'VAULTGUARD_VERIFICATION_PAYLOAD';
    } catch {
      return false;
    }
  }

  /**
   * Get device info for session tracking
   */
  getDeviceInfo() {
    const ua = navigator.userAgent;
    let browser = 'Unknown';
    let browserVersion = '';
    let os = 'Unknown';
    let osVersion = '';
    let deviceType: 'desktop' | 'mobile' | 'tablet' = 'desktop';

    // Detect browser
    if (ua.includes('Firefox')) {
      browser = 'Firefox';
      browserVersion = ua.match(/Firefox\/(\d+)/)?.[1] || '';
    } else if (ua.includes('Chrome')) {
      browser = 'Chrome';
      browserVersion = ua.match(/Chrome\/(\d+)/)?.[1] || '';
    } else if (ua.includes('Safari')) {
      browser = 'Safari';
      browserVersion = ua.match(/Version\/(\d+)/)?.[1] || '';
    } else if (ua.includes('Edge')) {
      browser = 'Edge';
      browserVersion = ua.match(/Edge\/(\d+)/)?.[1] || '';
    }

    // Detect OS
    if (ua.includes('Windows')) {
      os = 'Windows';
      osVersion = ua.match(/Windows NT (\d+\.\d+)/)?.[1] || '';
    } else if (ua.includes('Mac')) {
      os = 'macOS';
      osVersion = ua.match(/Mac OS X (\d+[._]\d+)/)?.[1]?.replace('_', '.') || '';
    } else if (ua.includes('Linux')) {
      os = 'Linux';
    } else if (ua.includes('Android')) {
      os = 'Android';
      osVersion = ua.match(/Android (\d+)/)?.[1] || '';
    } else if (ua.includes('iOS')) {
      os = 'iOS';
    }

    // Detect device type
    if (/Mobi|Android/i.test(ua)) {
      deviceType = 'mobile';
    } else if (/Tablet|iPad/i.test(ua)) {
      deviceType = 'tablet';
    }

    return {
      browser,
      browserVersion,
      os,
      osVersion,
      deviceType,
    };
  }

  /**
   * Generate a secure password
   */
  generatePassword(options: {
    length: number;
    uppercase: boolean;
    lowercase: boolean;
    numbers: boolean;
    symbols: boolean;
  }): string {
    let charset = '';
    if (options.lowercase) charset += 'abcdefghijklmnopqrstuvwxyz';
    if (options.uppercase) charset += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    if (options.numbers) charset += '0123456789';
    if (options.symbols) charset += '!@#$%^&*()_+-=[]{}|;:,.<>?';

    if (charset.length === 0) {
      charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    }

    const array = new Uint32Array(options.length);
    crypto.getRandomValues(array);

    let password = '';
    for (let i = 0; i < options.length; i++) {
      password += charset[array[i] % charset.length];
    }

    return password;
  }

  /**
   * Calculate password strength
   */
  calculateStrength(password: string): {
    score: number;
    level: 'very_weak' | 'weak' | 'fair' | 'strong' | 'very_strong';
    feedback: string[];
  } {
    const feedback: string[] = [];
    let score = 0;

    // Length scoring
    if (password.length >= 16) score += 30;
    else if (password.length >= 12) score += 25;
    else if (password.length >= 8) score += 15;
    else {
      score += password.length * 2;
      feedback.push('Use at least 12 characters');
    }

    // Character variety
    if (/[a-z]/.test(password)) score += 10;
    else feedback.push('Add lowercase letters');

    if (/[A-Z]/.test(password)) score += 10;
    else feedback.push('Add uppercase letters');

    if (/[0-9]/.test(password)) score += 10;
    else feedback.push('Add numbers');

    if (/[^a-zA-Z0-9]/.test(password)) score += 15;
    else feedback.push('Add special characters');

    // Penalties
    if (/(.)\1{2,}/.test(password)) {
      score -= 10;
      feedback.push('Avoid repeated characters');
    }

    if (/^[a-zA-Z]+$/.test(password) || /^[0-9]+$/.test(password)) {
      score -= 10;
    }

    score = Math.max(0, Math.min(100, score));

    let level: 'very_weak' | 'weak' | 'fair' | 'strong' | 'very_strong';
    if (score >= 80) level = 'very_strong';
    else if (score >= 60) level = 'strong';
    else if (score >= 40) level = 'fair';
    else if (score >= 20) level = 'weak';
    else level = 'very_weak';

    return { score, level, feedback: feedback.slice(0, 3) };
  }
}

export const cryptoService = new CryptoService();
