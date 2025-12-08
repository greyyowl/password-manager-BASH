import { create } from 'zustand';
import { api } from '../lib/api';
import { cryptoService } from '../lib/crypto';
import { useAuthStore } from './authStore';
import type { VaultItem, PasswordItem, CardItem, IdentityItem, NoteItem, BankItem } from '@vaultguard/shared';

interface VaultState {
  items: VaultItem[];
  isLoading: boolean;
  error: string | null;
  selectedCategory: string;
  searchQuery: string;
  selectedItem: VaultItem | null;

  // Actions
  fetchVault: () => Promise<void>;
  addItem: (item: Omit<VaultItem, 'id' | 'createdAt' | 'updatedAt'>) => Promise<VaultItem>;
  updateItem: (id: string, updates: Partial<VaultItem>) => Promise<void>;
  deleteItem: (id: string) => Promise<void>;
  setSelectedCategory: (category: string) => void;
  setSearchQuery: (query: string) => void;
  setSelectedItem: (item: VaultItem | null) => void;
  syncVault: () => Promise<void>;

  // Computed getters
  getFilteredItems: () => VaultItem[];
  getItemsByType: (type: VaultItem['type']) => VaultItem[];
  getFavorites: () => VaultItem[];
  getSecurityStats: () => SecurityStats;
}

interface SecurityStats {
  total: number;
  weak: number;
  reused: number;
  old: number;
  score: number;
}

export const useVaultStore = create<VaultState>((set, get) => ({
  items: [],
  isLoading: false,
  error: null,
  selectedCategory: 'all',
  searchQuery: '',
  selectedItem: null,

  fetchVault: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get('/vault');
      const { encryptedData, vaultSalt } = response.data.data;

      // Get encryption key from auth store
      const encryptionKey = useAuthStore.getState().encryptionKey;
      if (!encryptionKey) {
        throw new Error('No encryption key available');
      }

      // Decrypt vault
      if (encryptedData) {
        const encrypted = JSON.parse(encryptedData);
        const decrypted = cryptoService.decrypt(encrypted, encryptionKey);
        const items = JSON.parse(decrypted) as VaultItem[];
        set({ items, isLoading: false });
      } else {
        set({ items: [], isLoading: false });
      }
    } catch (error: any) {
      const message = error.message || 'Failed to fetch vault';
      set({ error: message, isLoading: false });
    }
  },

  addItem: async (itemData) => {
    const encryptionKey = useAuthStore.getState().encryptionKey;
    if (!encryptionKey) {
      throw new Error('No encryption key available');
    }

    const newItem: VaultItem = {
      ...itemData,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    } as VaultItem;

    const { items } = get();
    const updatedItems = [...items, newItem];

    // Encrypt and save
    const encryptedData = cryptoService.encrypt(JSON.stringify(updatedItems), encryptionKey);
    await api.put('/vault', {
      encryptedData: JSON.stringify(encryptedData),
    });

    set({ items: updatedItems });
    return newItem;
  },

  updateItem: async (id: string, updates: Partial<VaultItem>) => {
    const encryptionKey = useAuthStore.getState().encryptionKey;
    if (!encryptionKey) {
      throw new Error('No encryption key available');
    }

    const { items } = get();
    const updatedItems = items.map((item) =>
      item.id === id
        ? { ...item, ...updates, updatedAt: new Date().toISOString() }
        : item
    );

    const encryptedData = cryptoService.encrypt(JSON.stringify(updatedItems), encryptionKey);
    await api.put('/vault', {
      encryptedData: JSON.stringify(encryptedData),
    });

    set({ items: updatedItems });
  },

  deleteItem: async (id: string) => {
    const encryptionKey = useAuthStore.getState().encryptionKey;
    if (!encryptionKey) {
      throw new Error('No encryption key available');
    }

    const { items } = get();
    const updatedItems = items.filter((item) => item.id !== id);

    const encryptedData = cryptoService.encrypt(JSON.stringify(updatedItems), encryptionKey);
    await api.put('/vault', {
      encryptedData: JSON.stringify(encryptedData),
    });

    set({ items: updatedItems, selectedItem: null });
  },

  setSelectedCategory: (category: string) => set({ selectedCategory: category }),
  setSearchQuery: (query: string) => set({ searchQuery: query }),
  setSelectedItem: (item: VaultItem | null) => set({ selectedItem: item }),

  syncVault: async () => {
    await get().fetchVault();
  },

  getFilteredItems: () => {
    const { items, selectedCategory, searchQuery } = get();
    let filtered = items;

    // Filter by category
    if (selectedCategory !== 'all') {
      if (selectedCategory === 'favorites') {
        filtered = filtered.filter((item) => item.favorite);
      } else if (selectedCategory === 'passwords') {
        filtered = filtered.filter((item) => item.type === 'password');
      } else if (selectedCategory === 'cards') {
        filtered = filtered.filter((item) => item.type === 'card');
      } else if (selectedCategory === 'identities') {
        filtered = filtered.filter((item) => item.type === 'identity');
      } else if (selectedCategory === 'notes') {
        filtered = filtered.filter((item) => item.type === 'note');
      } else if (selectedCategory === 'bank') {
        filtered = filtered.filter((item) => item.type === 'bank');
      } else {
        filtered = filtered.filter((item) => item.category === selectedCategory);
      }
    }

    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((item) => {
        const name = item.name.toLowerCase();
        if (name.includes(query)) return true;

        if (item.type === 'password') {
          const pwd = item as PasswordItem;
          return (
            pwd.data.website?.toLowerCase().includes(query) ||
            pwd.data.username?.toLowerCase().includes(query)
          );
        }
        return false;
      });
    }

    return filtered;
  },

  getItemsByType: (type: VaultItem['type']) => {
    return get().items.filter((item) => item.type === type);
  },

  getFavorites: () => {
    return get().items.filter((item) => item.favorite);
  },

  getSecurityStats: () => {
    const passwords = get().getItemsByType('password') as PasswordItem[];
    const total = passwords.length;

    if (total === 0) {
      return { total: 0, weak: 0, reused: 0, old: 0, score: 100 };
    }

    // Check for weak passwords (less than 8 chars or no variety)
    const weak = passwords.filter((p) => {
      const pwd = p.data.password;
      if (!pwd || pwd.length < 8) return true;
      const hasLower = /[a-z]/.test(pwd);
      const hasUpper = /[A-Z]/.test(pwd);
      const hasNumber = /[0-9]/.test(pwd);
      return !(hasLower && hasUpper && hasNumber);
    }).length;

    // Check for reused passwords
    const passwordCounts = new Map<string, number>();
    passwords.forEach((p) => {
      const pwd = p.data.password;
      if (pwd) {
        passwordCounts.set(pwd, (passwordCounts.get(pwd) || 0) + 1);
      }
    });
    const reused = passwords.filter((p) => {
      const count = passwordCounts.get(p.data.password) || 0;
      return count > 1;
    }).length;

    // Check for old passwords (older than 90 days)
    const ninetyDaysAgo = new Date();
    ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
    const old = passwords.filter((p) => {
      const updated = new Date(p.updatedAt);
      return updated < ninetyDaysAgo;
    }).length;

    // Calculate score
    const weakPenalty = (weak / total) * 40;
    const reusedPenalty = (reused / total) * 35;
    const oldPenalty = (old / total) * 25;
    const score = Math.max(0, Math.round(100 - weakPenalty - reusedPenalty - oldPenalty));

    return { total, weak, reused, old, score };
  },
}));
