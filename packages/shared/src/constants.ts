/**
 * Shared Constants for VaultGuard
 */

// Application Info
export const APP_NAME = 'VaultGuard';
export const APP_VERSION = '1.0.0';

// Security Constants
export const MIN_MASTER_PASSWORD_LENGTH = 8;
export const MAX_MASTER_PASSWORD_LENGTH = 128;
export const RECOMMENDED_PASSWORD_LENGTH = 12;
export const DEFAULT_AUTO_LOCK_TIMEOUT = 15; // minutes
export const DEFAULT_CLIPBOARD_TIMEOUT = 30; // seconds
export const MAX_LOGIN_ATTEMPTS = 5;
export const LOCKOUT_DURATION = 15 * 60 * 1000; // 15 minutes in ms
export const SESSION_DURATION = 24 * 60 * 60 * 1000; // 24 hours in ms
export const REFRESH_TOKEN_DURATION = 7 * 24 * 60 * 60 * 1000; // 7 days in ms

// Password Policy
export const PASSWORD_POLICY = {
  minLength: 12,
  maxLength: 128,
  requireUppercase: true,
  requireLowercase: true,
  requireNumbers: true,
  requireSymbols: false,
} as const;

// API Routes
export const API_ROUTES = {
  // Auth
  AUTH_LOGIN: '/api/auth/login',
  AUTH_REGISTER: '/api/auth/register',
  AUTH_LOGOUT: '/api/auth/logout',
  AUTH_REFRESH: '/api/auth/refresh',
  AUTH_VERIFY_EMAIL: '/api/auth/verify-email',
  AUTH_FORGOT_PASSWORD: '/api/auth/forgot-password',
  AUTH_RESET_PASSWORD: '/api/auth/reset-password',
  AUTH_CHANGE_PASSWORD: '/api/auth/change-password',
  AUTH_2FA_SETUP: '/api/auth/2fa/setup',
  AUTH_2FA_VERIFY: '/api/auth/2fa/verify',
  AUTH_2FA_DISABLE: '/api/auth/2fa/disable',

  // Vault
  VAULT_GET: '/api/vault',
  VAULT_SYNC: '/api/vault/sync',
  VAULT_ITEM: '/api/vault/items',
  VAULT_ITEM_BY_ID: (id: string) => `/api/vault/items/${id}`,
  VAULT_BATCH: '/api/vault/items/batch',
  VAULT_IMPORT: '/api/vault/import',
  VAULT_EXPORT: '/api/vault/export',

  // User
  USER_PROFILE: '/api/user/profile',
  USER_SETTINGS: '/api/user/settings',
  USER_SESSIONS: '/api/user/sessions',
  USER_DELETE_SESSION: (id: string) => `/api/user/sessions/${id}`,
  USER_AUDIT_LOG: '/api/user/audit-log',

  // Sharing
  SHARE_CREATE: '/api/share',
  SHARE_ACCEPT: '/api/share/accept',
  SHARE_REVOKE: (id: string) => `/api/share/${id}`,
  SHARE_LIST: '/api/share/list',

  // Emergency Access
  EMERGENCY_CONTACTS: '/api/emergency/contacts',
  EMERGENCY_REQUEST: '/api/emergency/request',
  EMERGENCY_APPROVE: (id: string) => `/api/emergency/approve/${id}`,
  EMERGENCY_DENY: (id: string) => `/api/emergency/deny/${id}`,

  // Security
  SECURITY_CHECK_BREACH: '/api/security/check-breach',
  SECURITY_SCORE: '/api/security/score',
} as const;

// Error Codes
export const ERROR_CODES = {
  // Auth Errors
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  ACCOUNT_LOCKED: 'ACCOUNT_LOCKED',
  EMAIL_NOT_VERIFIED: 'EMAIL_NOT_VERIFIED',
  INVALID_TOKEN: 'INVALID_TOKEN',
  TOKEN_EXPIRED: 'TOKEN_EXPIRED',
  TWO_FACTOR_REQUIRED: 'TWO_FACTOR_REQUIRED',
  INVALID_TWO_FACTOR_CODE: 'INVALID_TWO_FACTOR_CODE',

  // Validation Errors
  INVALID_EMAIL: 'INVALID_EMAIL',
  INVALID_PASSWORD: 'INVALID_PASSWORD',
  PASSWORD_TOO_WEAK: 'PASSWORD_TOO_WEAK',
  VALIDATION_ERROR: 'VALIDATION_ERROR',

  // Resource Errors
  NOT_FOUND: 'NOT_FOUND',
  ALREADY_EXISTS: 'ALREADY_EXISTS',
  FORBIDDEN: 'FORBIDDEN',

  // Server Errors
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',

  // Rate Limiting
  RATE_LIMIT_EXCEEDED: 'RATE_LIMIT_EXCEEDED',

  // Sync Errors
  SYNC_CONFLICT: 'SYNC_CONFLICT',
  VAULT_CORRUPTED: 'VAULT_CORRUPTED',
} as const;

// Item Icons by Type
export const ITEM_TYPE_ICONS = {
  password: 'key',
  card: 'credit-card',
  identity: 'user',
  note: 'file-text',
  bank: 'building',
} as const;

// Card Type Patterns
export const CARD_TYPE_PATTERNS = {
  visa: /^4[0-9]{12}(?:[0-9]{3})?$/,
  mastercard: /^5[1-5][0-9]{14}$/,
  amex: /^3[47][0-9]{13}$/,
  discover: /^6(?:011|5[0-9]{2})[0-9]{12}$/,
} as const;

// Common Website Icons/Favicons
export const FALLBACK_FAVICON = 'globe';

// Local Storage Keys
export const STORAGE_KEYS = {
  ACCESS_TOKEN: 'vg_access_token',
  REFRESH_TOKEN: 'vg_refresh_token',
  USER: 'vg_user',
  SETTINGS: 'vg_settings',
  THEME: 'vg_theme',
  LAST_SYNC: 'vg_last_sync',
  ENCRYPTION_KEY: 'vg_encryption_key', // Stored only in memory in production
  VAULT_CACHE: 'vg_vault_cache',
  DEVICE_ID: 'vg_device_id',
} as const;

// Password Strength Colors
export const STRENGTH_COLORS = {
  very_weak: '#ef4444', // red
  weak: '#f97316', // orange
  fair: '#eab308', // yellow
  strong: '#22c55e', // green
  very_strong: '#10b981', // emerald
} as const;

// Maximum Limits
export const LIMITS = {
  MAX_VAULT_ITEMS: 10000,
  MAX_TAGS_PER_ITEM: 10,
  MAX_TAG_LENGTH: 50,
  MAX_NOTE_LENGTH: 10000,
  MAX_CUSTOM_FIELDS: 20,
  MAX_SHARED_ITEMS: 100,
  MAX_SESSIONS: 10,
  MAX_EMERGENCY_CONTACTS: 5,
} as const;

// Regular Expressions
export const REGEX = {
  EMAIL: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
  URL: /^(https?:\/\/)?([\da-z.-]+)\.([a-z.]{2,6})([\/\w .-]*)*\/?$/,
  PHONE: /^[+]?[(]?[0-9]{1,3}[)]?[-\s.]?[(]?[0-9]{1,3}[)]?[-\s.]?[0-9]{1,4}[-\s.]?[0-9]{1,4}$/,
  CREDIT_CARD: /^[0-9]{13,19}$/,
  CVV: /^[0-9]{3,4}$/,
  POSTAL_CODE: /^[a-zA-Z0-9\s-]{3,10}$/,
} as const;
