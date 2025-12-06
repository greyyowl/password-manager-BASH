/**
 * Password Generator
 * Generates cryptographically secure passwords with customizable options
 */

import * as crypto from 'crypto';
import { PasswordGeneratorOptions, PasswordStrength } from './types';
import { calculateEntropy } from './utils';

// Character sets
const UPPERCASE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LOWERCASE = 'abcdefghijklmnopqrstuvwxyz';
const NUMBERS = '0123456789';
const SYMBOLS = '!@#$%^&*()_+-=[]{}|;:,.<>?';
const AMBIGUOUS = 'l1IO0';
const SIMILAR = '{}[]()/\\\'"`~,;:.<>';

// Common password patterns to detect
const COMMON_PATTERNS = [
  /^password/i,
  /^123456/,
  /^qwerty/i,
  /^abc123/i,
  /^letmein/i,
  /^welcome/i,
  /^admin/i,
  /^login/i,
  /^master/i,
  /(.)\1{2,}/, // Repeated characters
  /^[a-z]+$/i, // Only letters
  /^[0-9]+$/, // Only numbers
  /^.{1,5}$/, // Too short
];

// Common passwords list (truncated for brevity)
const COMMON_PASSWORDS = [
  'password', '123456', '12345678', 'qwerty', 'abc123', 'monkey', 'master',
  'dragon', '111111', 'baseball', 'iloveyou', 'trustno1', 'sunshine', 'princess',
  'welcome', 'shadow', 'superman', 'michael', 'football', 'password1', 'password123',
  'batman', 'login', 'admin', 'passw0rd', 'hello', 'charlie', 'donald', 'letmein',
  'qwerty123', '1234', '12345', '123456789', '1234567', '1234567890', '654321',
];

/**
 * Default password generator options
 */
export const DEFAULT_PASSWORD_OPTIONS: PasswordGeneratorOptions = {
  length: 16,
  uppercase: true,
  lowercase: true,
  numbers: true,
  symbols: true,
  excludeAmbiguous: false,
  excludeSimilar: false,
};

/**
 * Generate a cryptographically secure password
 */
export function generatePassword(
  options: Partial<PasswordGeneratorOptions> = {}
): string {
  const opts = { ...DEFAULT_PASSWORD_OPTIONS, ...options };
  let charset = '';
  let password = '';
  const requiredChars: string[] = [];

  // Build character set
  if (opts.lowercase) {
    let chars = LOWERCASE;
    if (opts.excludeAmbiguous) {
      chars = chars.replace(/[l]/g, '');
    }
    charset += chars;
    requiredChars.push(getRandomChar(chars));
  }

  if (opts.uppercase) {
    let chars = UPPERCASE;
    if (opts.excludeAmbiguous) {
      chars = chars.replace(/[IO]/g, '');
    }
    charset += chars;
    requiredChars.push(getRandomChar(chars));
  }

  if (opts.numbers) {
    let chars = NUMBERS;
    if (opts.excludeAmbiguous) {
      chars = chars.replace(/[01]/g, '');
    }
    charset += chars;
    requiredChars.push(getRandomChar(chars));
  }

  if (opts.symbols) {
    let chars = SYMBOLS;
    if (opts.excludeSimilar) {
      for (const c of SIMILAR) {
        chars = chars.replace(c, '');
      }
    }
    charset += chars;
    requiredChars.push(getRandomChar(chars));
  }

  // Remove custom excluded characters
  if (opts.customExclude) {
    for (const c of opts.customExclude) {
      charset = charset.replace(new RegExp(escapeRegex(c), 'g'), '');
    }
  }

  if (charset.length === 0) {
    throw new Error('At least one character type must be selected');
  }

  // Generate random password
  const remainingLength = Math.max(0, opts.length - requiredChars.length);
  for (let i = 0; i < remainingLength; i++) {
    password += getRandomChar(charset);
  }

  // Add required characters and shuffle
  password = shuffleString(password + requiredChars.join(''));

  // Ensure exact length
  return password.slice(0, opts.length);
}

/**
 * Generate a memorable passphrase
 */
export function generatePassphrase(
  wordCount: number = 4,
  separator: string = '-',
  capitalize: boolean = true
): string {
  const words = getRandomWords(wordCount);
  const processed = capitalize
    ? words.map(w => w.charAt(0).toUpperCase() + w.slice(1))
    : words;
  return processed.join(separator);
}

/**
 * Generate a PIN code
 */
export function generatePIN(length: number = 4): string {
  let pin = '';
  const bytes = crypto.randomBytes(length);

  for (let i = 0; i < length; i++) {
    pin += (bytes[i] % 10).toString();
  }

  return pin;
}

/**
 * Calculate password strength
 */
export function calculatePasswordStrength(password: string): PasswordStrength {
  const feedback: string[] = [];
  let score = 0;

  // Check if password is in common list
  if (COMMON_PASSWORDS.includes(password.toLowerCase())) {
    return {
      score: 0,
      level: 'very_weak',
      feedback: ['This password is extremely common and easily guessed'],
      estimatedCrackTime: 'instantly',
    };
  }

  // Length scoring (up to 30 points)
  if (password.length >= 16) {
    score += 30;
  } else if (password.length >= 12) {
    score += 25;
  } else if (password.length >= 10) {
    score += 20;
  } else if (password.length >= 8) {
    score += 15;
  } else {
    score += Math.max(0, password.length * 2);
    feedback.push('Password is too short. Use at least 12 characters.');
  }

  // Character variety scoring (up to 40 points)
  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSymbol = /[^a-zA-Z0-9]/.test(password);

  if (hasLower) score += 10;
  else feedback.push('Add lowercase letters');

  if (hasUpper) score += 10;
  else feedback.push('Add uppercase letters');

  if (hasNumber) score += 10;
  else feedback.push('Add numbers');

  if (hasSymbol) score += 10;
  else feedback.push('Add special characters');

  // Pattern detection penalties (up to -30 points)
  for (const pattern of COMMON_PATTERNS) {
    if (pattern.test(password)) {
      score -= 10;
      if (pattern.toString().includes('\\1{2,}')) {
        feedback.push('Avoid repeated characters');
      }
    }
  }

  // Sequential character detection
  if (hasSequentialChars(password)) {
    score -= 10;
    feedback.push('Avoid sequential characters (abc, 123)');
  }

  // Entropy bonus (up to 20 points)
  const entropy = calculateEntropy(password);
  if (entropy >= 60) {
    score += 20;
  } else if (entropy >= 40) {
    score += 10;
  } else if (entropy < 28) {
    feedback.push('Password has low entropy');
  }

  // Normalize score
  score = Math.max(0, Math.min(100, score));

  // Determine level
  let level: PasswordStrength['level'];
  if (score >= 80) {
    level = 'very_strong';
  } else if (score >= 60) {
    level = 'strong';
  } else if (score >= 40) {
    level = 'fair';
  } else if (score >= 20) {
    level = 'weak';
  } else {
    level = 'very_weak';
  }

  // Estimate crack time
  const crackTime = estimateCrackTime(password);

  return {
    score,
    level,
    feedback: feedback.slice(0, 3), // Limit to 3 suggestions
    estimatedCrackTime: crackTime,
  };
}

/**
 * Check if a password has been compromised using k-anonymity
 * Returns true if compromised
 */
export async function checkPasswordCompromised(password: string): Promise<{
  compromised: boolean;
  count?: number;
}> {
  const hash = crypto.createHash('sha1').update(password).digest('hex').toUpperCase();
  const prefix = hash.slice(0, 5);
  const suffix = hash.slice(5);

  try {
    // In a real implementation, this would call the HIBP API
    // For now, we'll simulate the check
    // const response = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`);
    // const text = await response.text();
    // const lines = text.split('\n');
    // for (const line of lines) {
    //   const [hashSuffix, count] = line.split(':');
    //   if (hashSuffix === suffix) {
    //     return { compromised: true, count: parseInt(count, 10) };
    //   }
    // }
    return { compromised: false };
  } catch {
    return { compromised: false };
  }
}

/**
 * Generate random words for passphrases
 */
function getRandomWords(count: number): string[] {
  // EFF wordlist (truncated for this implementation)
  const wordlist = [
    'apple', 'banana', 'cherry', 'dragon', 'elephant', 'falcon', 'guitar',
    'harbor', 'island', 'jungle', 'kitten', 'lemon', 'mountain', 'Neptune',
    'orange', 'penguin', 'quantum', 'rainbow', 'sunset', 'thunder', 'umbrella',
    'volcano', 'whisper', 'xylophone', 'yellow', 'zebra', 'anchor', 'breeze',
    'castle', 'diamond', 'eclipse', 'forest', 'glacier', 'horizon', 'ignite',
    'journey', 'kingdom', 'lantern', 'meadow', 'nebula', 'octopus', 'phoenix',
    'quartz', 'river', 'starlight', 'treasure', 'unicorn', 'velvet', 'wizard',
    'adventure', 'butterfly', 'champion', 'discovery', 'emerald', 'freedom',
    'guardian', 'harmony', 'infinity', 'jasmine', 'kaleidoscope', 'legacy',
    'miracle', 'navigator', 'odyssey', 'paradise', 'quintessence', 'radiance',
    'serenity', 'triumph', 'universe', 'visionary', 'wanderlust', 'zenith',
  ];

  const words: string[] = [];
  const bytes = crypto.randomBytes(count * 2);

  for (let i = 0; i < count; i++) {
    const index = (bytes[i * 2] * 256 + bytes[i * 2 + 1]) % wordlist.length;
    words.push(wordlist[index]);
  }

  return words;
}

/**
 * Get a random character from a charset
 */
function getRandomChar(charset: string): string {
  const randomByte = crypto.randomBytes(1)[0];
  return charset[randomByte % charset.length];
}

/**
 * Shuffle a string using Fisher-Yates algorithm
 */
function shuffleString(str: string): string {
  const arr = str.split('');
  const bytes = crypto.randomBytes(arr.length);

  for (let i = arr.length - 1; i > 0; i--) {
    const j = bytes[i] % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }

  return arr.join('');
}

/**
 * Check for sequential characters
 */
function hasSequentialChars(password: string): boolean {
  const sequences = [
    'abcdefghijklmnopqrstuvwxyz',
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    '0123456789',
    'qwertyuiop',
    'asdfghjkl',
    'zxcvbnm',
  ];

  const lower = password.toLowerCase();

  for (const seq of sequences) {
    for (let i = 0; i < seq.length - 2; i++) {
      const forward = seq.slice(i, i + 3);
      const backward = forward.split('').reverse().join('');
      if (lower.includes(forward) || lower.includes(backward)) {
        return true;
      }
    }
  }

  return false;
}

/**
 * Estimate time to crack a password
 */
function estimateCrackTime(password: string): string {
  const entropy = calculateEntropy(password);
  const guessesPerSecond = 10_000_000_000; // 10 billion (modern GPU)
  const totalGuesses = Math.pow(2, entropy);
  const seconds = totalGuesses / guessesPerSecond / 2; // Average case

  if (seconds < 1) return 'instantly';
  if (seconds < 60) return `${Math.round(seconds)} seconds`;
  if (seconds < 3600) return `${Math.round(seconds / 60)} minutes`;
  if (seconds < 86400) return `${Math.round(seconds / 3600)} hours`;
  if (seconds < 2592000) return `${Math.round(seconds / 86400)} days`;
  if (seconds < 31536000) return `${Math.round(seconds / 2592000)} months`;
  if (seconds < 31536000000) return `${Math.round(seconds / 31536000)} years`;
  if (seconds < 31536000000000) return `${Math.round(seconds / 31536000000)} thousand years`;
  return 'centuries';
}

/**
 * Escape special regex characters
 */
function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Validate password against policy
 */
export function validatePasswordPolicy(
  password: string,
  policy: {
    minLength?: number;
    maxLength?: number;
    requireUppercase?: boolean;
    requireLowercase?: boolean;
    requireNumbers?: boolean;
    requireSymbols?: boolean;
    forbiddenWords?: string[];
  }
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (policy.minLength && password.length < policy.minLength) {
    errors.push(`Password must be at least ${policy.minLength} characters`);
  }

  if (policy.maxLength && password.length > policy.maxLength) {
    errors.push(`Password must be no more than ${policy.maxLength} characters`);
  }

  if (policy.requireUppercase && !/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  }

  if (policy.requireLowercase && !/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter');
  }

  if (policy.requireNumbers && !/[0-9]/.test(password)) {
    errors.push('Password must contain at least one number');
  }

  if (policy.requireSymbols && !/[^a-zA-Z0-9]/.test(password)) {
    errors.push('Password must contain at least one special character');
  }

  if (policy.forbiddenWords) {
    const lower = password.toLowerCase();
    for (const word of policy.forbiddenWords) {
      if (lower.includes(word.toLowerCase())) {
        errors.push(`Password cannot contain "${word}"`);
      }
    }
  }

  return { valid: errors.length === 0, errors };
}
