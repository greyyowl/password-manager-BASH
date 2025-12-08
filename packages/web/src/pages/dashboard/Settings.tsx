import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  User,
  Shield,
  Bell,
  Moon,
  Sun,
  Key,
  Smartphone,
  Download,
  Upload,
  Trash2,
  LogOut,
  ChevronRight,
} from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import toast from 'react-hot-toast';
import clsx from 'clsx';

type SettingsTab = 'account' | 'security' | 'preferences' | 'import-export';

export default function Settings() {
  const { user, logout, updateSettings } = useAuthStore();
  const [activeTab, setActiveTab] = useState<SettingsTab>('account');
  const [darkMode, setDarkMode] = useState(() => {
    return document.documentElement.classList.contains('dark');
  });

  const tabs = [
    { id: 'account', label: 'Account', icon: User },
    { id: 'security', label: 'Security', icon: Shield },
    { id: 'preferences', label: 'Preferences', icon: Bell },
    { id: 'import-export', label: 'Import / Export', icon: Download },
  ] as const;

  const toggleDarkMode = () => {
    const newMode = !darkMode;
    setDarkMode(newMode);
    if (newMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    toast.success(`${newMode ? 'Dark' : 'Light'} mode enabled`);
  };

  const handleLogout = async () => {
    await logout();
    window.location.href = '/login';
  };

  return (
    <div className="p-6 lg:p-8 max-w-5xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="mt-1 text-gray-600 dark:text-gray-400">
          Manage your account and preferences
        </p>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Sidebar */}
        <div className="lg:w-64">
          <nav className="space-y-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={clsx(
                  'flex items-center gap-3 w-full px-4 py-3 rounded-lg text-left transition-colors',
                  activeTab === tab.id
                    ? 'bg-primary-50 text-primary-700 dark:bg-primary-900/20 dark:text-primary-400'
                    : 'hover:bg-gray-100 dark:hover:bg-gray-800'
                )}
              >
                <tab.icon className="h-5 w-5" />
                <span className="font-medium">{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>

        {/* Content */}
        <div className="flex-1">
          {/* Account Settings */}
          {activeTab === 'account' && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <div className="card">
                <h2 className="text-lg font-semibold mb-6">Profile Information</h2>

                <div className="flex items-center gap-4 mb-6">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-100 dark:bg-primary-900">
                    <span className="text-2xl font-bold text-primary-700 dark:text-primary-300">
                      {user?.email?.[0]?.toUpperCase() || 'U'}
                    </span>
                  </div>
                  <div>
                    <div className="font-medium">{user?.email}</div>
                    <div className="text-sm text-gray-500 capitalize">
                      {user?.subscriptionTier || 'Free'} Plan
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Email</label>
                    <input
                      type="email"
                      value={user?.email || ''}
                      disabled
                      className="input bg-gray-50 dark:bg-gray-900"
                    />
                  </div>
                </div>
              </div>

              <div className="card">
                <h2 className="text-lg font-semibold mb-6">Subscription</h2>
                <div className="flex items-center justify-between p-4 rounded-lg border border-gray-200 dark:border-gray-700">
                  <div>
                    <div className="font-medium capitalize">{user?.subscriptionTier || 'Free'} Plan</div>
                    <div className="text-sm text-gray-500">
                      {user?.subscriptionTier === 'free'
                        ? 'Upgrade for unlimited features'
                        : 'Full access to all features'}
                    </div>
                  </div>
                  <button className="btn-primary">
                    Upgrade
                  </button>
                </div>
              </div>

              <div className="card border-red-200 dark:border-red-900">
                <h2 className="text-lg font-semibold text-red-600 mb-4">Danger Zone</h2>
                <div className="space-y-4">
                  <button
                    onClick={handleLogout}
                    className="flex items-center justify-between w-full p-4 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
                  >
                    <div className="flex items-center gap-3">
                      <LogOut className="h-5 w-5 text-gray-400" />
                      <div className="text-left">
                        <div className="font-medium">Sign Out</div>
                        <div className="text-sm text-gray-500">Sign out of your account</div>
                      </div>
                    </div>
                    <ChevronRight className="h-5 w-5 text-gray-400" />
                  </button>

                  <button className="flex items-center justify-between w-full p-4 rounded-lg border border-red-200 dark:border-red-900 hover:bg-red-50 dark:hover:bg-red-900/20">
                    <div className="flex items-center gap-3">
                      <Trash2 className="h-5 w-5 text-red-500" />
                      <div className="text-left">
                        <div className="font-medium text-red-600">Delete Account</div>
                        <div className="text-sm text-gray-500">Permanently delete your account and all data</div>
                      </div>
                    </div>
                    <ChevronRight className="h-5 w-5 text-gray-400" />
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* Security Settings */}
          {activeTab === 'security' && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <div className="card">
                <h2 className="text-lg font-semibold mb-6">Master Password</h2>
                <div className="flex items-center justify-between p-4 rounded-lg border border-gray-200 dark:border-gray-700">
                  <div className="flex items-center gap-3">
                    <Key className="h-5 w-5 text-gray-400" />
                    <div>
                      <div className="font-medium">Change Master Password</div>
                      <div className="text-sm text-gray-500">Update your master password</div>
                    </div>
                  </div>
                  <button className="btn-secondary">
                    Change
                  </button>
                </div>
              </div>

              <div className="card">
                <h2 className="text-lg font-semibold mb-6">Two-Factor Authentication</h2>
                <div className="flex items-center justify-between p-4 rounded-lg border border-gray-200 dark:border-gray-700">
                  <div className="flex items-center gap-3">
                    <Smartphone className="h-5 w-5 text-gray-400" />
                    <div>
                      <div className="font-medium">Authenticator App</div>
                      <div className="text-sm text-gray-500">
                        {user?.twoFactorEnabled
                          ? 'Two-factor authentication is enabled'
                          : 'Add an extra layer of security'}
                      </div>
                    </div>
                  </div>
                  <button className={user?.twoFactorEnabled ? 'btn-danger' : 'btn-primary'}>
                    {user?.twoFactorEnabled ? 'Disable' : 'Enable'}
                  </button>
                </div>
              </div>

              <div className="card">
                <h2 className="text-lg font-semibold mb-6">Active Sessions</h2>
                <p className="text-sm text-gray-500 mb-4">
                  Manage devices that are signed into your account
                </p>
                <button className="btn-secondary">
                  View Active Sessions
                </button>
              </div>
            </motion.div>
          )}

          {/* Preferences */}
          {activeTab === 'preferences' && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <div className="card">
                <h2 className="text-lg font-semibold mb-6">Appearance</h2>
                <div className="flex items-center justify-between p-4 rounded-lg border border-gray-200 dark:border-gray-700">
                  <div className="flex items-center gap-3">
                    {darkMode ? <Moon className="h-5 w-5 text-gray-400" /> : <Sun className="h-5 w-5 text-gray-400" />}
                    <div>
                      <div className="font-medium">Dark Mode</div>
                      <div className="text-sm text-gray-500">Toggle dark mode</div>
                    </div>
                  </div>
                  <button
                    onClick={toggleDarkMode}
                    className={clsx(
                      'relative inline-flex h-6 w-11 items-center rounded-full transition-colors',
                      darkMode ? 'bg-primary-600' : 'bg-gray-200'
                    )}
                  >
                    <span
                      className={clsx(
                        'inline-block h-4 w-4 transform rounded-full bg-white transition-transform',
                        darkMode ? 'translate-x-6' : 'translate-x-1'
                      )}
                    />
                  </button>
                </div>
              </div>

              <div className="card">
                <h2 className="text-lg font-semibold mb-6">Security Settings</h2>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 rounded-lg border border-gray-200 dark:border-gray-700">
                    <div>
                      <div className="font-medium">Auto-lock Timeout</div>
                      <div className="text-sm text-gray-500">Lock vault after inactivity</div>
                    </div>
                    <select className="input w-32">
                      <option value="5">5 minutes</option>
                      <option value="15">15 minutes</option>
                      <option value="30">30 minutes</option>
                      <option value="60">1 hour</option>
                    </select>
                  </div>

                  <div className="flex items-center justify-between p-4 rounded-lg border border-gray-200 dark:border-gray-700">
                    <div>
                      <div className="font-medium">Clipboard Timeout</div>
                      <div className="text-sm text-gray-500">Clear clipboard after</div>
                    </div>
                    <select className="input w-32">
                      <option value="10">10 seconds</option>
                      <option value="30">30 seconds</option>
                      <option value="60">1 minute</option>
                      <option value="0">Never</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="card">
                <h2 className="text-lg font-semibold mb-6">Notifications</h2>
                <div className="space-y-4">
                  <label className="flex items-center justify-between p-4 rounded-lg border border-gray-200 dark:border-gray-700 cursor-pointer">
                    <div>
                      <div className="font-medium">Security Alerts</div>
                      <div className="text-sm text-gray-500">Get notified about security issues</div>
                    </div>
                    <input
                      type="checkbox"
                      defaultChecked
                      className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                    />
                  </label>

                  <label className="flex items-center justify-between p-4 rounded-lg border border-gray-200 dark:border-gray-700 cursor-pointer">
                    <div>
                      <div className="font-medium">Breach Alerts</div>
                      <div className="text-sm text-gray-500">Get notified if your passwords are compromised</div>
                    </div>
                    <input
                      type="checkbox"
                      defaultChecked
                      className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                    />
                  </label>
                </div>
              </div>
            </motion.div>
          )}

          {/* Import/Export */}
          {activeTab === 'import-export' && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <div className="card">
                <h2 className="text-lg font-semibold mb-6">Import Data</h2>
                <p className="text-sm text-gray-500 mb-4">
                  Import passwords from another password manager or browser
                </p>
                <div className="grid grid-cols-2 gap-4">
                  <button className="flex items-center gap-3 p-4 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800">
                    <Upload className="h-5 w-5 text-gray-400" />
                    <div className="text-left">
                      <div className="font-medium">CSV File</div>
                      <div className="text-xs text-gray-500">Generic CSV format</div>
                    </div>
                  </button>
                  <button className="flex items-center gap-3 p-4 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800">
                    <Upload className="h-5 w-5 text-gray-400" />
                    <div className="text-left">
                      <div className="font-medium">Chrome</div>
                      <div className="text-xs text-gray-500">Chrome passwords</div>
                    </div>
                  </button>
                  <button className="flex items-center gap-3 p-4 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800">
                    <Upload className="h-5 w-5 text-gray-400" />
                    <div className="text-left">
                      <div className="font-medium">1Password</div>
                      <div className="text-xs text-gray-500">1PIF format</div>
                    </div>
                  </button>
                  <button className="flex items-center gap-3 p-4 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800">
                    <Upload className="h-5 w-5 text-gray-400" />
                    <div className="text-left">
                      <div className="font-medium">LastPass</div>
                      <div className="text-xs text-gray-500">LastPass export</div>
                    </div>
                  </button>
                </div>
              </div>

              <div className="card">
                <h2 className="text-lg font-semibold mb-6">Export Data</h2>
                <p className="text-sm text-gray-500 mb-4">
                  Export your vault data for backup or migration
                </p>
                <div className="space-y-4">
                  <button className="flex items-center justify-between w-full p-4 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800">
                    <div className="flex items-center gap-3">
                      <Download className="h-5 w-5 text-gray-400" />
                      <div className="text-left">
                        <div className="font-medium">Encrypted Export</div>
                        <div className="text-sm text-gray-500">Secure encrypted backup</div>
                      </div>
                    </div>
                    <ChevronRight className="h-5 w-5 text-gray-400" />
                  </button>
                  <button className="flex items-center justify-between w-full p-4 rounded-lg border border-orange-200 dark:border-orange-900 hover:bg-orange-50 dark:hover:bg-orange-900/20">
                    <div className="flex items-center gap-3">
                      <Download className="h-5 w-5 text-orange-500" />
                      <div className="text-left">
                        <div className="font-medium text-orange-600">Unencrypted CSV</div>
                        <div className="text-sm text-gray-500">Warning: Contains plain text passwords</div>
                      </div>
                    </div>
                    <ChevronRight className="h-5 w-5 text-gray-400" />
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
