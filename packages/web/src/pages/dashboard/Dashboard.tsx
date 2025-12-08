import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Key,
  CreditCard,
  User,
  FileText,
  AlertTriangle,
  Shield,
  TrendingUp,
  Clock,
  Plus,
} from 'lucide-react';
import { useVaultStore } from '../../stores/vaultStore';
import { useAuthStore } from '../../stores/authStore';

export default function Dashboard() {
  const { items, fetchVault, getSecurityStats, getItemsByType } = useVaultStore();
  const { user } = useAuthStore();

  useEffect(() => {
    fetchVault();
  }, [fetchVault]);

  const stats = getSecurityStats();
  const passwords = getItemsByType('password');
  const cards = getItemsByType('card');
  const identities = getItemsByType('identity');
  const notes = getItemsByType('note');

  const quickStats = [
    { name: 'Passwords', count: passwords.length, icon: Key, color: 'bg-blue-500' },
    { name: 'Cards', count: cards.length, icon: CreditCard, color: 'bg-green-500' },
    { name: 'Identities', count: identities.length, icon: User, color: 'bg-purple-500' },
    { name: 'Notes', count: notes.length, icon: FileText, color: 'bg-pink-500' },
  ];

  const securityIssues = [
    { type: 'weak', count: stats.weak, label: 'Weak passwords', severity: 'high' },
    { type: 'reused', count: stats.reused, label: 'Reused passwords', severity: 'high' },
    { type: 'old', count: stats.old, label: 'Old passwords (90+ days)', severity: 'medium' },
  ].filter((issue) => issue.count > 0);

  const recentItems = [...items]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 5);

  return (
    <div className="p-6 lg:p-8">
      {/* Welcome Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold">
          Welcome back{user?.email ? `, ${user.email.split('@')[0]}` : ''}
        </h1>
        <p className="mt-1 text-gray-600 dark:text-gray-400">
          Here's an overview of your password vault
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Quick Stats */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {quickStats.map((stat, index) => (
              <motion.div
                key={stat.name}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="card"
              >
                <div className={`inline-flex rounded-lg p-2 ${stat.color}`}>
                  <stat.icon className="h-5 w-5 text-white" />
                </div>
                <div className="mt-3">
                  <div className="text-2xl font-bold">{stat.count}</div>
                  <div className="text-sm text-gray-500 dark:text-gray-400">{stat.name}</div>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Security Alerts */}
          {securityIssues.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="card"
            >
              <div className="flex items-center gap-2 mb-4">
                <AlertTriangle className="h-5 w-5 text-amber-500" />
                <h2 className="text-lg font-semibold">Security Alerts</h2>
              </div>
              <div className="space-y-3">
                {securityIssues.map((issue) => (
                  <div
                    key={issue.type}
                    className="flex items-center justify-between rounded-lg bg-amber-50 p-3 dark:bg-amber-900/20"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`h-2 w-2 rounded-full ${
                          issue.severity === 'high' ? 'bg-red-500' : 'bg-amber-500'
                        }`}
                      />
                      <span className="text-sm font-medium text-amber-800 dark:text-amber-200">
                        {issue.count} {issue.label}
                      </span>
                    </div>
                    <Link
                      to="/security"
                      className="text-sm font-medium text-amber-700 hover:text-amber-800 dark:text-amber-300"
                    >
                      Fix now →
                    </Link>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* Recent Items */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="card"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-gray-400" />
                <h2 className="text-lg font-semibold">Recent Items</h2>
              </div>
              <Link
                to="/vault"
                className="text-sm font-medium text-primary-600 hover:text-primary-700"
              >
                View all →
              </Link>
            </div>

            {recentItems.length === 0 ? (
              <div className="py-8 text-center">
                <Key className="mx-auto h-12 w-12 text-gray-300 dark:text-gray-600" />
                <p className="mt-2 text-gray-500 dark:text-gray-400">No items yet</p>
                <button className="btn-primary mt-4">
                  <Plus className="h-4 w-4 mr-2" />
                  Add your first item
                </button>
              </div>
            ) : (
              <div className="divide-y divide-gray-100 dark:divide-gray-700">
                {recentItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gray-100 dark:bg-gray-700">
                      {item.type === 'password' && <Key className="h-5 w-5 text-blue-500" />}
                      {item.type === 'card' && <CreditCard className="h-5 w-5 text-green-500" />}
                      {item.type === 'identity' && <User className="h-5 w-5 text-purple-500" />}
                      {item.type === 'note' && <FileText className="h-5 w-5 text-pink-500" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium truncate">{item.name}</div>
                      <div className="text-sm text-gray-500 dark:text-gray-400 truncate">
                        {item.type === 'password' && (item as any).data?.username}
                        {item.type === 'card' && `•••• ${(item as any).data?.cardNumber?.slice(-4)}`}
                        {item.type === 'identity' && `${(item as any).data?.firstName} ${(item as any).data?.lastName}`}
                        {item.type === 'note' && 'Secure note'}
                      </div>
                    </div>
                    <div className="text-xs text-gray-400">
                      {new Date(item.updatedAt).toLocaleDateString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Security Score */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="card"
          >
            <div className="flex items-center gap-2 mb-4">
              <Shield className="h-5 w-5 text-primary-500" />
              <h2 className="text-lg font-semibold">Security Score</h2>
            </div>

            <div className="flex items-center justify-center py-4">
              <div className="relative">
                <svg className="h-32 w-32 -rotate-90 transform">
                  <circle
                    cx="64"
                    cy="64"
                    r="56"
                    stroke="currentColor"
                    strokeWidth="12"
                    fill="none"
                    className="text-gray-200 dark:text-gray-700"
                  />
                  <circle
                    cx="64"
                    cy="64"
                    r="56"
                    stroke="currentColor"
                    strokeWidth="12"
                    fill="none"
                    strokeDasharray={`${(stats.score / 100) * 352} 352`}
                    strokeLinecap="round"
                    className={
                      stats.score >= 80
                        ? 'text-green-500'
                        : stats.score >= 60
                        ? 'text-yellow-500'
                        : 'text-red-500'
                    }
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-3xl font-bold">{stats.score}</span>
                  <span className="text-sm text-gray-500">/ 100</span>
                </div>
              </div>
            </div>

            <Link
              to="/security"
              className="btn-secondary w-full justify-center mt-4"
            >
              <TrendingUp className="h-4 w-4 mr-2" />
              Improve Score
            </Link>
          </motion.div>

          {/* Quick Actions */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="card"
          >
            <h2 className="text-lg font-semibold mb-4">Quick Actions</h2>
            <div className="space-y-2">
              <button className="btn-secondary w-full justify-start">
                <Plus className="h-4 w-4 mr-2" />
                Add Password
              </button>
              <button className="btn-secondary w-full justify-start">
                <CreditCard className="h-4 w-4 mr-2" />
                Add Card
              </button>
              <Link to="/generator" className="btn-secondary w-full justify-start">
                <Key className="h-4 w-4 mr-2" />
                Generate Password
              </Link>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
