/**
 * Shared Validators for VaultGuard
 */

import { REGEX, MIN_MASTER_PASSWORD_LENGTH, MAX_MASTER_PASSWORD_LENGTH, LIMITS } from './constants';
import { VaultItem, PasswordItem, CardItem, IdentityItem, NoteItem, BankItem } from './types';

// Validation Result Type
export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

/**
 * Validate email format
 */
export function validateEmail(email: string): ValidationResult {
  const errors: string[] = [];

  if (!email) {
    errors.push('Email is required');
  } else if (!REGEX.EMAIL.test(email)) {
    errors.push('Invalid email format');
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Validate master password requirements
 */
export function validateMasterPassword(password: string): ValidationResult {
  const errors: string[] = [];

  if (!password) {
    errors.push('Password is required');
    return { valid: false, errors };
  }

  if (password.length < MIN_MASTER_PASSWORD_LENGTH) {
    errors.push(`Password must be at least ${MIN_MASTER_PASSWORD_LENGTH} characters`);
  }

  if (password.length > MAX_MASTER_PASSWORD_LENGTH) {
    errors.push(`Password must be no more than ${MAX_MASTER_PASSWORD_LENGTH} characters`);
  }

  if (!/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter');
  }

  if (!/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  }

  if (!/[0-9]/.test(password)) {
    errors.push('Password must contain at least one number');
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Validate URL format
 */
export function validateUrl(url: string): ValidationResult {
  const errors: string[] = [];

  if (url && !REGEX.URL.test(url)) {
    errors.push('Invalid URL format');
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Validate phone number format
 */
export function validatePhone(phone: string): ValidationResult {
  const errors: string[] = [];

  if (phone && !REGEX.PHONE.test(phone)) {
    errors.push('Invalid phone number format');
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Validate credit card number using Luhn algorithm
 */
export function validateCreditCard(cardNumber: string): ValidationResult {
  const errors: string[] = [];

  // Remove spaces and dashes
  const cleanNumber = cardNumber.replace(/[\s-]/g, '');

  if (!REGEX.CREDIT_CARD.test(cleanNumber)) {
    errors.push('Invalid credit card number format');
    return { valid: false, errors };
  }

  // Luhn algorithm check
  let sum = 0;
  let isEven = false;

  for (let i = cleanNumber.length - 1; i >= 0; i--) {
    let digit = parseInt(cleanNumber[i], 10);

    if (isEven) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }

    sum += digit;
    isEven = !isEven;
  }

  if (sum % 10 !== 0) {
    errors.push('Invalid credit card number');
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Validate CVV
 */
export function validateCVV(cvv: string): ValidationResult {
  const errors: string[] = [];

  if (!REGEX.CVV.test(cvv)) {
    errors.push('CVV must be 3 or 4 digits');
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Validate expiration date
 */
export function validateExpirationDate(month: string, year: string): ValidationResult {
  const errors: string[] = [];

  const monthNum = parseInt(month, 10);
  const yearNum = parseInt(year, 10);

  if (monthNum < 1 || monthNum > 12) {
    errors.push('Invalid expiration month');
  }

  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;

  // Handle 2-digit year
  const fullYear = yearNum < 100 ? 2000 + yearNum : yearNum;

  if (fullYear < currentYear || (fullYear === currentYear && monthNum < currentMonth)) {
    errors.push('Card has expired');
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Validate vault item base properties
 */
export function validateVaultItemBase(item: Partial<VaultItem>): ValidationResult {
  const errors: string[] = [];

  if (!item.name || item.name.trim().length === 0) {
    errors.push('Item name is required');
  }

  if (item.name && item.name.length > 255) {
    errors.push('Item name must be 255 characters or less');
  }

  if (item.tags && item.tags.length > LIMITS.MAX_TAGS_PER_ITEM) {
    errors.push(`Maximum ${LIMITS.MAX_TAGS_PER_ITEM} tags allowed`);
  }

  if (item.tags) {
    for (const tag of item.tags) {
      if (tag.length > LIMITS.MAX_TAG_LENGTH) {
        errors.push(`Tag "${tag}" exceeds maximum length of ${LIMITS.MAX_TAG_LENGTH}`);
      }
    }
  }

  if (item.notes && item.notes.length > LIMITS.MAX_NOTE_LENGTH) {
    errors.push(`Notes must be ${LIMITS.MAX_NOTE_LENGTH} characters or less`);
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Validate password item
 */
export function validatePasswordItem(item: Partial<PasswordItem>): ValidationResult {
  const baseResult = validateVaultItemBase(item);
  const errors = [...baseResult.errors];

  if (!item.data) {
    errors.push('Password data is required');
    return { valid: false, errors };
  }

  if (!item.data.website) {
    errors.push('Website name is required');
  }

  if (!item.data.username && !item.data.password) {
    errors.push('Username or password is required');
  }

  if (item.data.url) {
    const urlResult = validateUrl(item.data.url);
    errors.push(...urlResult.errors);
  }

  if (item.data.customFields && item.data.customFields.length > LIMITS.MAX_CUSTOM_FIELDS) {
    errors.push(`Maximum ${LIMITS.MAX_CUSTOM_FIELDS} custom fields allowed`);
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Validate card item
 */
export function validateCardItem(item: Partial<CardItem>): ValidationResult {
  const baseResult = validateVaultItemBase(item);
  const errors = [...baseResult.errors];

  if (!item.data) {
    errors.push('Card data is required');
    return { valid: false, errors };
  }

  if (!item.data.cardholderName) {
    errors.push('Cardholder name is required');
  }

  if (item.data.cardNumber) {
    const cardResult = validateCreditCard(item.data.cardNumber);
    errors.push(...cardResult.errors);
  } else {
    errors.push('Card number is required');
  }

  if (item.data.expirationMonth && item.data.expirationYear) {
    const expResult = validateExpirationDate(item.data.expirationMonth, item.data.expirationYear);
    errors.push(...expResult.errors);
  }

  if (item.data.cvv) {
    const cvvResult = validateCVV(item.data.cvv);
    errors.push(...cvvResult.errors);
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Validate identity item
 */
export function validateIdentityItem(item: Partial<IdentityItem>): ValidationResult {
  const baseResult = validateVaultItemBase(item);
  const errors = [...baseResult.errors];

  if (!item.data) {
    errors.push('Identity data is required');
    return { valid: false, errors };
  }

  if (!item.data.firstName || !item.data.lastName) {
    errors.push('First and last name are required');
  }

  if (item.data.email) {
    const emailResult = validateEmail(item.data.email);
    errors.push(...emailResult.errors);
  }

  if (item.data.phone) {
    const phoneResult = validatePhone(item.data.phone);
    errors.push(...phoneResult.errors);
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Validate note item
 */
export function validateNoteItem(item: Partial<NoteItem>): ValidationResult {
  const baseResult = validateVaultItemBase(item);
  const errors = [...baseResult.errors];

  if (!item.data) {
    errors.push('Note data is required');
    return { valid: false, errors };
  }

  if (!item.data.content || item.data.content.trim().length === 0) {
    errors.push('Note content is required');
  }

  if (item.data.content && item.data.content.length > LIMITS.MAX_NOTE_LENGTH) {
    errors.push(`Note content must be ${LIMITS.MAX_NOTE_LENGTH} characters or less`);
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Validate bank item
 */
export function validateBankItem(item: Partial<BankItem>): ValidationResult {
  const baseResult = validateVaultItemBase(item);
  const errors = [...baseResult.errors];

  if (!item.data) {
    errors.push('Bank data is required');
    return { valid: false, errors };
  }

  if (!item.data.bankName) {
    errors.push('Bank name is required');
  }

  if (!item.data.accountNumber) {
    errors.push('Account number is required');
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Validate any vault item based on its type
 */
export function validateVaultItem(item: Partial<VaultItem>): ValidationResult {
  switch (item.type) {
    case 'password':
      return validatePasswordItem(item as Partial<PasswordItem>);
    case 'card':
      return validateCardItem(item as Partial<CardItem>);
    case 'identity':
      return validateIdentityItem(item as Partial<IdentityItem>);
    case 'note':
      return validateNoteItem(item as Partial<NoteItem>);
    case 'bank':
      return validateBankItem(item as Partial<BankItem>);
    default:
      return { valid: false, errors: ['Unknown item type'] };
  }
}

/**
 * Sanitize string input (prevent XSS)
 */
export function sanitizeString(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Validate TOTP code format
 */
export function validateTOTPCode(code: string): ValidationResult {
  const errors: string[] = [];

  if (!/^\d{6}$/.test(code)) {
    errors.push('TOTP code must be 6 digits');
  }

  return { valid: errors.length === 0, errors };
}
