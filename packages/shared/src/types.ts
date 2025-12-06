/**
 * Shared Types for VaultGuard
 */

// User Types
export interface User {
  id: string;
  email: string;
  createdAt: string;
  updatedAt: string;
  subscriptionTier: SubscriptionTier;
  twoFactorEnabled: boolean;
  settings: UserSettings;
}

export interface UserSettings {
  theme: 'light' | 'dark' | 'system';
  language: string;
  autoLockTimeout: number; // minutes
  clipboardTimeout: number; // seconds
  showPasswordStrength: boolean;
  defaultPasswordLength: number;
  biometricEnabled: boolean;
  notifications: NotificationSettings;
}

export interface NotificationSettings {
  securityAlerts: boolean;
  breachAlerts: boolean;
  weeklyReport: boolean;
  productUpdates: boolean;
}

export type SubscriptionTier = 'free' | 'premium' | 'family' | 'business';

// Vault Item Types
export type VaultItemType = 'password' | 'card' | 'identity' | 'note' | 'bank';

export interface BaseVaultItem {
  id: string;
  type: VaultItemType;
  name: string;
  category: string;
  tags: string[];
  favorite: boolean;
  createdAt: string;
  updatedAt: string;
  lastUsed?: string;
  notes?: string;
}

export interface PasswordItem extends BaseVaultItem {
  type: 'password';
  data: {
    website: string;
    username: string;
    password: string;
    url?: string;
    totp?: string;
    customFields?: CustomField[];
  };
}

export interface CardItem extends BaseVaultItem {
  type: 'card';
  data: {
    cardholderName: string;
    cardNumber: string;
    expirationMonth: string;
    expirationYear: string;
    cvv: string;
    cardType: CardType;
    billingAddress?: Address;
    pin?: string;
  };
}

export interface IdentityItem extends BaseVaultItem {
  type: 'identity';
  data: {
    title?: string;
    firstName: string;
    middleName?: string;
    lastName: string;
    email?: string;
    phone?: string;
    address?: Address;
    dateOfBirth?: string;
    socialSecurityNumber?: string;
    passportNumber?: string;
    driverLicense?: string;
    taxNumber?: string;
  };
}

export interface NoteItem extends BaseVaultItem {
  type: 'note';
  data: {
    content: string;
    color?: string;
  };
}

export interface BankItem extends BaseVaultItem {
  type: 'bank';
  data: {
    bankName: string;
    accountType: 'checking' | 'savings' | 'other';
    accountNumber: string;
    routingNumber?: string;
    iban?: string;
    swift?: string;
    pin?: string;
  };
}

export type VaultItem = PasswordItem | CardItem | IdentityItem | NoteItem | BankItem;

export interface CustomField {
  id: string;
  name: string;
  value: string;
  type: 'text' | 'hidden' | 'url';
}

export interface Address {
  street: string;
  street2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export type CardType = 'visa' | 'mastercard' | 'amex' | 'discover' | 'other';

// Category Types
export interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
  itemCount: number;
  isDefault: boolean;
}

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'all', name: 'All Items', icon: 'grid', color: '#6366f1', itemCount: 0, isDefault: true },
  { id: 'favorites', name: 'Favorites', icon: 'star', color: '#f59e0b', itemCount: 0, isDefault: true },
  { id: 'passwords', name: 'Passwords', icon: 'key', color: '#3b82f6', itemCount: 0, isDefault: true },
  { id: 'cards', name: 'Payment Cards', icon: 'credit-card', color: '#10b981', itemCount: 0, isDefault: true },
  { id: 'identities', name: 'Identities', icon: 'user', color: '#8b5cf6', itemCount: 0, isDefault: true },
  { id: 'notes', name: 'Secure Notes', icon: 'file-text', color: '#ec4899', itemCount: 0, isDefault: true },
  { id: 'bank', name: 'Bank Accounts', icon: 'building', color: '#14b8a6', itemCount: 0, isDefault: true },
];

// Sharing Types
export interface SharedItem {
  id: string;
  itemId: string;
  sharedBy: string;
  sharedWith: string;
  permissions: SharePermission;
  createdAt: string;
  expiresAt?: string;
}

export type SharePermission = 'view' | 'edit' | 'full';

// Security Types
export interface SecurityScore {
  overall: number;
  breakdown: {
    weakPasswords: number;
    reusedPasswords: number;
    oldPasswords: number;
    compromisedPasswords: number;
    twoFactorEnabled: number;
  };
  weakPasswords: SecurityIssue[];
  reusedPasswords: SecurityIssue[];
  oldPasswords: SecurityIssue[];
  compromisedPasswords: SecurityIssue[];
}

export interface SecurityIssue {
  itemId: string;
  itemName: string;
  issue: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  recommendation: string;
}

// Session Types
export interface Session {
  id: string;
  userId: string;
  deviceInfo: DeviceInfo;
  ipAddress: string;
  createdAt: string;
  expiresAt: string;
  lastActivity: string;
  isCurrent: boolean;
}

export interface DeviceInfo {
  browser: string;
  browserVersion: string;
  os: string;
  osVersion: string;
  deviceType: 'desktop' | 'mobile' | 'tablet';
  deviceName?: string;
}

// Audit Log Types
export interface AuditLogEntry {
  id: string;
  userId: string;
  action: AuditAction;
  itemId?: string;
  itemType?: VaultItemType;
  details?: Record<string, any>;
  ipAddress: string;
  deviceInfo: DeviceInfo;
  timestamp: string;
}

export type AuditAction =
  | 'login'
  | 'logout'
  | 'password_change'
  | 'item_create'
  | 'item_update'
  | 'item_delete'
  | 'item_view'
  | 'item_share'
  | 'item_unshare'
  | 'export'
  | 'import'
  | 'settings_change'
  | '2fa_enable'
  | '2fa_disable';

// API Response Types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: ApiError;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
  };
}

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, any>;
}

// Auth Types
export interface LoginRequest {
  email: string;
  masterPasswordHash: string;
  deviceInfo: DeviceInfo;
  twoFactorCode?: string;
}

export interface LoginResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
  encryptedVault: string;
  vaultSalt: string;
  verificationPayload: string;
}

export interface RegisterRequest {
  email: string;
  masterPasswordHash: string;
  passwordSalt: string;
  encryptedVault: string;
  vaultSalt: string;
  verificationPayload: string;
  deviceInfo: DeviceInfo;
}

// Sync Types
export interface SyncData {
  items: EncryptedVaultItem[];
  deletedItemIds: string[];
  lastSyncAt: string;
  version: number;
}

export interface EncryptedVaultItem {
  id: string;
  encryptedData: string;
  updatedAt: string;
  version: number;
}

// Import/Export Types
export interface ImportResult {
  success: boolean;
  imported: number;
  skipped: number;
  errors: string[];
}

export type ExportFormat = 'json' | 'csv' | 'encrypted';

export interface ExportOptions {
  format: ExportFormat;
  includePasswords: boolean;
  itemTypes?: VaultItemType[];
  categories?: string[];
}

// Emergency Access Types
export interface EmergencyContact {
  id: string;
  userId: string;
  contactEmail: string;
  status: 'pending' | 'accepted' | 'rejected';
  waitingPeriod: number; // days
  accessLevel: 'view' | 'full';
  createdAt: string;
  acceptedAt?: string;
}

export interface EmergencyAccessRequest {
  id: string;
  emergencyContactId: string;
  requestedAt: string;
  grantedAt?: string;
  status: 'pending' | 'approved' | 'denied' | 'expired';
}
