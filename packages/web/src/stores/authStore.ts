import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { api } from '../lib/api';
import { cryptoService } from '../lib/crypto';
import type { User, UserSettings } from '@vaultguard/shared';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  encryptionKey: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;

  // Actions
  login: (email: string, masterPassword: string, twoFactorCode?: string) => Promise<void>;
  register: (email: string, masterPassword: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshAccessToken: () => Promise<void>;
  initializeAuth: () => void;
  clearError: () => void;
  updateSettings: (settings: Partial<UserSettings>) => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      encryptionKey: null,
      isAuthenticated: false,
      isLoading: true,
      error: null,

      login: async (email: string, masterPassword: string, twoFactorCode?: string) => {
        set({ isLoading: true, error: null });
        try {
          // Derive encryption key from master password
          const { key, salt } = cryptoService.deriveKey(masterPassword);

          // Create master password hash for authentication
          const masterPasswordHash = cryptoService.hashForAuth(masterPassword, salt);

          // Get device info
          const deviceInfo = cryptoService.getDeviceInfo();

          // Call login API
          const response = await api.post('/auth/login', {
            email,
            masterPasswordHash,
            deviceInfo,
            twoFactorCode,
          });

          const { user, accessToken, refreshToken, encryptedVault, vaultSalt, verificationPayload } = response.data.data;

          // Verify the master password by decrypting verification payload
          if (verificationPayload) {
            const { key: vaultKey } = cryptoService.deriveKey(masterPassword, vaultSalt);
            const isValid = cryptoService.verifyKey(verificationPayload, vaultKey);
            if (!isValid) {
              throw new Error('Failed to verify master password');
            }
          }

          // Store encryption key in memory only (not persisted)
          set({
            user,
            accessToken,
            refreshToken,
            encryptionKey: key,
            isAuthenticated: true,
            isLoading: false,
          });

          // Set API authorization header
          api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
        } catch (error: any) {
          const message = error.response?.data?.error?.message || error.message || 'Login failed';
          set({ error: message, isLoading: false });
          throw error;
        }
      },

      register: async (email: string, masterPassword: string) => {
        set({ isLoading: true, error: null });
        try {
          // Derive encryption key
          const { key, salt: passwordSalt } = cryptoService.deriveKey(masterPassword);

          // Create master password hash for authentication
          const masterPasswordHash = cryptoService.hashForAuth(masterPassword, passwordSalt);

          // Create empty encrypted vault
          const vaultSalt = cryptoService.generateSalt();
          const { key: vaultKey } = cryptoService.deriveKey(masterPassword, vaultSalt);
          const encryptedVault = cryptoService.encrypt(JSON.stringify([]), vaultKey);
          const verificationPayload = cryptoService.createVerificationPayload(vaultKey);

          // Get device info
          const deviceInfo = cryptoService.getDeviceInfo();

          // Call register API
          const response = await api.post('/auth/register', {
            email,
            masterPasswordHash,
            passwordSalt,
            encryptedVault: JSON.stringify(encryptedVault),
            vaultSalt,
            verificationPayload: JSON.stringify(verificationPayload),
            deviceInfo,
          });

          const { user, accessToken, refreshToken } = response.data.data;

          set({
            user,
            accessToken,
            refreshToken,
            encryptionKey: key,
            isAuthenticated: true,
            isLoading: false,
          });

          api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
        } catch (error: any) {
          const message = error.response?.data?.error?.message || error.message || 'Registration failed';
          set({ error: message, isLoading: false });
          throw error;
        }
      },

      logout: async () => {
        try {
          await api.post('/auth/logout');
        } catch {
          // Ignore logout errors
        }

        // Clear state
        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          encryptionKey: null,
          isAuthenticated: false,
          isLoading: false,
        });

        delete api.defaults.headers.common['Authorization'];
      },

      refreshAccessToken: async () => {
        const { refreshToken } = get();
        if (!refreshToken) {
          throw new Error('No refresh token');
        }

        try {
          const response = await api.post('/auth/refresh', { refreshToken });
          const { accessToken } = response.data.data;

          set({ accessToken });
          api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
        } catch {
          // Refresh failed, logout
          get().logout();
          throw new Error('Session expired');
        }
      },

      initializeAuth: () => {
        const { accessToken, refreshToken, user } = get();

        if (accessToken && user) {
          api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
          set({ isAuthenticated: true, isLoading: false });
        } else {
          set({ isLoading: false });
        }
      },

      clearError: () => set({ error: null }),

      updateSettings: async (settings: Partial<UserSettings>) => {
        try {
          const response = await api.put('/user/settings', settings);
          const { user } = get();
          if (user) {
            set({
              user: {
                ...user,
                settings: response.data.data,
              },
            });
          }
        } catch (error: any) {
          throw error;
        }
      },
    }),
    {
      name: 'vaultguard-auth',
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        // Note: encryptionKey is NOT persisted for security
      }),
    }
  )
);
