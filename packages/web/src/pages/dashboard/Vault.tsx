import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Key,
  CreditCard,
  User,
  FileText,
  Building,
  Star,
  MoreVertical,
  Copy,
  Eye,
  EyeOff,
  Trash2,
  Edit,
  ExternalLink,
  Plus,
} from 'lucide-react';
import { useVaultStore } from '../../stores/vaultStore';
import toast from 'react-hot-toast';
import clsx from 'clsx';
import type { VaultItem, PasswordItem, CardItem } from '@vaultguard/shared';

const typeIcons = {
  password: Key,
  card: CreditCard,
  identity: User,
  note: FileText,
  bank: Building,
};

const typeColors = {
  password: 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400',
  card: 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400',
  identity: 'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400',
  note: 'bg-pink-100 text-pink-600 dark:bg-pink-900/30 dark:text-pink-400',
  bank: 'bg-teal-100 text-teal-600 dark:bg-teal-900/30 dark:text-teal-400',
};

export default function Vault() {
  const {
    items,
    isLoading,
    fetchVault,
    getFilteredItems,
    selectedItem,
    setSelectedItem,
    updateItem,
    deleteItem,
  } = useVaultStore();

  const [showPassword, setShowPassword] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState<string | null>(null);

  useEffect(() => {
    fetchVault();
  }, [fetchVault]);

  const filteredItems = getFilteredItems();

  const copyToClipboard = async (text: string, label: string) => {
    await navigator.clipboard.writeText(text);
    toast.success(`${label} copied to clipboard`);
  };

  const toggleFavorite = async (item: VaultItem) => {
    await updateItem(item.id, { favorite: !item.favorite });
    toast.success(item.favorite ? 'Removed from favorites' : 'Added to favorites');
  };

  const handleDelete = async (item: VaultItem) => {
    if (confirm(`Are you sure you want to delete "${item.name}"?`)) {
      await deleteItem(item.id);
      toast.success('Item deleted');
    }
  };

  const getSubtitle = (item: VaultItem): string => {
    switch (item.type) {
      case 'password':
        return (item as PasswordItem).data.username || (item as PasswordItem).data.website;
      case 'card':
        return `•••• ${(item as CardItem).data.cardNumber?.slice(-4) || '****'}`;
      case 'identity':
        const identity = item as any;
        return `${identity.data.firstName || ''} ${identity.data.lastName || ''}`.trim();
      case 'note':
        return 'Secure note';
      case 'bank':
        return (item as any).data.bankName || 'Bank account';
      default:
        return '';
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="flex h-full">
      {/* Item List */}
      <div className="flex-1 overflow-auto border-r border-gray-200 dark:border-gray-700">
        <div className="p-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">
              {filteredItems.length} {filteredItems.length === 1 ? 'item' : 'items'}
            </h2>
          </div>

          {filteredItems.length === 0 ? (
            <div className="py-12 text-center">
              <Key className="mx-auto h-16 w-16 text-gray-300 dark:text-gray-600" />
              <h3 className="mt-4 text-lg font-medium">No items found</h3>
              <p className="mt-1 text-gray-500 dark:text-gray-400">
                Get started by adding your first password
              </p>
              <button className="btn-primary mt-6">
                <Plus className="h-4 w-4 mr-2" />
                Add Item
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredItems.map((item) => {
                const Icon = typeIcons[item.type];
                return (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={clsx(
                      'group relative rounded-lg border p-4 cursor-pointer transition-colors',
                      selectedItem?.id === item.id
                        ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                        : 'border-gray-200 bg-white hover:border-gray-300 dark:border-gray-700 dark:bg-gray-800 dark:hover:border-gray-600'
                    )}
                    onClick={() => setSelectedItem(item)}
                  >
                    <div className="flex items-center gap-3">
                      <div className={clsx('flex h-10 w-10 items-center justify-center rounded-lg', typeColors[item.type])}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium truncate">{item.name}</span>
                          {item.favorite && (
                            <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                          )}
                        </div>
                        <div className="text-sm text-gray-500 dark:text-gray-400 truncate">
                          {getSubtitle(item)}
                        </div>
                      </div>

                      {/* Quick Actions */}
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        {item.type === 'password' && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              copyToClipboard((item as PasswordItem).data.password, 'Password');
                            }}
                            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
                            title="Copy password"
                          >
                            <Copy className="h-4 w-4" />
                          </button>
                        )}
                        <div className="relative">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setMenuOpen(menuOpen === item.id ? null : item.id);
                            }}
                            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
                          >
                            <MoreVertical className="h-4 w-4" />
                          </button>

                          <AnimatePresence>
                            {menuOpen === item.id && (
                              <motion.div
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.95 }}
                                className="absolute right-0 top-full z-10 mt-1 w-48 rounded-lg border border-gray-200 bg-white py-1 shadow-lg dark:border-gray-700 dark:bg-gray-800"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  onClick={() => {
                                    toggleFavorite(item);
                                    setMenuOpen(null);
                                  }}
                                  className="flex w-full items-center gap-2 px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700"
                                >
                                  <Star className="h-4 w-4" />
                                  {item.favorite ? 'Remove from favorites' : 'Add to favorites'}
                                </button>
                                <button
                                  onClick={() => {
                                    setSelectedItem(item);
                                    setMenuOpen(null);
                                  }}
                                  className="flex w-full items-center gap-2 px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700"
                                >
                                  <Edit className="h-4 w-4" />
                                  Edit
                                </button>
                                <hr className="my-1 border-gray-200 dark:border-gray-700" />
                                <button
                                  onClick={() => {
                                    handleDelete(item);
                                    setMenuOpen(null);
                                  }}
                                  className="flex w-full items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-gray-100 dark:hover:bg-gray-700"
                                >
                                  <Trash2 className="h-4 w-4" />
                                  Delete
                                </button>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Item Detail Panel */}
      <div className="hidden w-96 overflow-auto lg:block">
        {selectedItem ? (
          <div className="p-6">
            <div className="flex items-center gap-3 mb-6">
              {(() => {
                const Icon = typeIcons[selectedItem.type];
                return (
                  <div className={clsx('flex h-12 w-12 items-center justify-center rounded-lg', typeColors[selectedItem.type])}>
                    <Icon className="h-6 w-6" />
                  </div>
                );
              })()}
              <div>
                <h2 className="text-xl font-semibold">{selectedItem.name}</h2>
                <p className="text-sm text-gray-500 capitalize">{selectedItem.type}</p>
              </div>
            </div>

            {/* Password Details */}
            {selectedItem.type === 'password' && (
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Website
                  </label>
                  <div className="mt-1 flex items-center gap-2">
                    <span className="flex-1">{(selectedItem as PasswordItem).data.website}</span>
                    {(selectedItem as PasswordItem).data.url && (
                      <a
                        href={(selectedItem as PasswordItem).data.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1 hover:bg-gray-100 rounded dark:hover:bg-gray-700"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    )}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Username
                  </label>
                  <div className="mt-1 flex items-center gap-2">
                    <span className="flex-1 font-mono">{(selectedItem as PasswordItem).data.username}</span>
                    <button
                      onClick={() => copyToClipboard((selectedItem as PasswordItem).data.username, 'Username')}
                      className="p-1 hover:bg-gray-100 rounded dark:hover:bg-gray-700"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Password
                  </label>
                  <div className="mt-1 flex items-center gap-2">
                    <span className="flex-1 font-mono">
                      {showPassword === selectedItem.id
                        ? (selectedItem as PasswordItem).data.password
                        : '••••••••••••'}
                    </span>
                    <button
                      onClick={() => setShowPassword(showPassword === selectedItem.id ? null : selectedItem.id)}
                      className="p-1 hover:bg-gray-100 rounded dark:hover:bg-gray-700"
                    >
                      {showPassword === selectedItem.id ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                    <button
                      onClick={() => copyToClipboard((selectedItem as PasswordItem).data.password, 'Password')}
                      className="p-1 hover:bg-gray-100 rounded dark:hover:bg-gray-700"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Card Details */}
            {selectedItem.type === 'card' && (
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Cardholder Name
                  </label>
                  <div className="mt-1">{(selectedItem as CardItem).data.cardholderName}</div>
                </div>

                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Card Number
                  </label>
                  <div className="mt-1 flex items-center gap-2">
                    <span className="flex-1 font-mono">
                      {showPassword === selectedItem.id
                        ? (selectedItem as CardItem).data.cardNumber
                        : `•••• •••• •••• ${(selectedItem as CardItem).data.cardNumber?.slice(-4)}`}
                    </span>
                    <button
                      onClick={() => setShowPassword(showPassword === selectedItem.id ? null : selectedItem.id)}
                      className="p-1 hover:bg-gray-100 rounded dark:hover:bg-gray-700"
                    >
                      {showPassword === selectedItem.id ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Expires
                    </label>
                    <div className="mt-1">
                      {(selectedItem as CardItem).data.expirationMonth}/{(selectedItem as CardItem).data.expirationYear}
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                      CVV
                    </label>
                    <div className="mt-1 flex items-center gap-2">
                      <span>{showPassword === selectedItem.id ? (selectedItem as CardItem).data.cvv : '•••'}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Notes */}
            {selectedItem.notes && (
              <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Notes
                </label>
                <p className="mt-1 text-sm whitespace-pre-wrap">{selectedItem.notes}</p>
              </div>
            )}

            {/* Metadata */}
            <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700 text-sm text-gray-500">
              <div className="flex justify-between">
                <span>Created</span>
                <span>{new Date(selectedItem.createdAt).toLocaleDateString()}</span>
              </div>
              <div className="flex justify-between mt-1">
                <span>Updated</span>
                <span>{new Date(selectedItem.updatedAt).toLocaleDateString()}</span>
              </div>
            </div>

            {/* Actions */}
            <div className="mt-6 flex gap-2">
              <button className="btn-secondary flex-1">
                <Edit className="h-4 w-4 mr-2" />
                Edit
              </button>
              <button
                onClick={() => handleDelete(selectedItem)}
                className="btn-danger"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : (
          <div className="flex h-full items-center justify-center p-6">
            <div className="text-center">
              <Key className="mx-auto h-12 w-12 text-gray-300 dark:text-gray-600" />
              <p className="mt-2 text-gray-500 dark:text-gray-400">
                Select an item to view details
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
