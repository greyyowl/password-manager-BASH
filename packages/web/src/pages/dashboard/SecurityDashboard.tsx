import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Shield,
  AlertTriangle,
  RefreshCw,
  Key,
  CheckCircle,
  XCircle,
  Clock,
  TrendingUp,
  ExternalLink,
} from 'lucide-react';
import { useVaultStore } from '../../stores/vaultStore';
import { cryptoService } from '../../lib/crypto';
import clsx from 'clsx';
import type { PasswordItem } from '@vaultguard/shared';

interface SecurityIssue {
  id: string;
  type: 'weak' | 'reused' | 'old' | 'compromised';
  itemId: string;
  itemName: string;
  severity: 'high' | 'medium' | 'low';
  description: string;
}

export default function SecurityDashboard() {
  const { items, fetchVault, getSecurityStats, getItemsByType } = useVaultStore();
  const [issues, setIssues] = useState<SecurityIssue[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  useEffect(() => {
    fetchVault();
  }, [fetchVault]);

  useEffect(() => {
    analyzePasswords();
  }, [items]);

  const stats = getSecurityStats();
  const passwords = getItemsByType('password') as PasswordItem[];

  const analyzePasswords = () => {
    setIsAnalyzing(true);
    const newIssues: SecurityIssue[] = [];

    // Check for weak passwords
    passwords.forEach((item) => {
      const strength = cryptoService.calculateStrength(item.data.password || '');
      if (strength.score < 40) {
        newIssues.push({
          id: `weak-${item.id}`,
          type: 'weak',
          itemId: item.id,
          itemName: item.name,
          severity: strength.score < 20 ? 'high' : 'medium',
          description: `Password strength: ${strength.level.replace('_', ' ')}`,
        });
      }
    });

    // Check for reused passwords
    const passwordCounts = new Map<string, PasswordItem[]>();
    passwords.forEach((item) => {
      const pwd = item.data.password;
      if (pwd) {
        const existing = passwordCounts.get(pwd) || [];
        existing.push(item);
        passwordCounts.set(pwd, existing);
      }
    });

    passwordCounts.forEach((items, _) => {
      if (items.length > 1) {
        items.forEach((item) => {
          newIssues.push({
            id: `reused-${item.id}`,
            type: 'reused',
            itemId: item.id,
            itemName: item.name,
            severity: 'high',
            description: `Reused across ${items.length} accounts`,
          });
        });
      }
    });

    // Check for old passwords (90+ days)
    const ninetyDaysAgo = new Date();
    ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);

    passwords.forEach((item) => {
      const updated = new Date(item.updatedAt);
      if (updated < ninetyDaysAgo) {
        const daysSinceUpdate = Math.floor(
          (Date.now() - updated.getTime()) / (1000 * 60 * 60 * 24)
        );
        newIssues.push({
          id: `old-${item.id}`,
          type: 'old',
          itemId: item.id,
          itemName: item.name,
          severity: daysSinceUpdate > 180 ? 'medium' : 'low',
          description: `Not updated in ${daysSinceUpdate} days`,
        });
      }
    });

    setIssues(newIssues);
    setIsAnalyzing(false);
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-500';
    if (score >= 60) return 'text-yellow-500';
    if (score >= 40) return 'text-orange-500';
    return 'text-red-500';
  };

  const getScoreLabel = (score: number) => {
    if (score >= 80) return 'Excellent';
    if (score >= 60) return 'Good';
    if (score >= 40) return 'Fair';
    return 'Needs Improvement';
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'high':
        return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
      case 'medium':
        return 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400';
      case 'low':
        return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  const getIssueIcon = (type: string) => {
    switch (type) {
      case 'weak':
        return <AlertTriangle className="h-5 w-5 text-orange-500" />;
      case 'reused':
        return <RefreshCw className="h-5 w-5 text-red-500" />;
      case 'old':
        return <Clock className="h-5 w-5 text-yellow-500" />;
      case 'compromised':
        return <XCircle className="h-5 w-5 text-red-600" />;
      default:
        return <AlertTriangle className="h-5 w-5" />;
    }
  };

  const issuesByType = {
    weak: issues.filter((i) => i.type === 'weak'),
    reused: issues.filter((i) => i.type === 'reused'),
    old: issues.filter((i) => i.type === 'old'),
  };

  return (
    <div className="p-6 lg:p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Security Dashboard</h1>
        <p className="mt-1 text-gray-600 dark:text-gray-400">
          Analyze and improve your password security
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Security Score */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="card lg:col-span-1"
        >
          <div className="text-center">
            <div className="relative inline-flex items-center justify-center">
              <svg className="h-40 w-40 -rotate-90 transform">
                <circle
                  cx="80"
                  cy="80"
                  r="70"
                  stroke="currentColor"
                  strokeWidth="12"
                  fill="none"
                  className="text-gray-200 dark:text-gray-700"
                />
                <circle
                  cx="80"
                  cy="80"
                  r="70"
                  stroke="currentColor"
                  strokeWidth="12"
                  fill="none"
                  strokeDasharray={`${(stats.score / 100) * 440} 440`}
                  strokeLinecap="round"
                  className={getScoreColor(stats.score)}
                />
              </svg>
              <div className="absolute flex flex-col items-center">
                <span className={clsx('text-4xl font-bold', getScoreColor(stats.score))}>
                  {stats.score}
                </span>
                <span className="text-sm text-gray-500">/ 100</span>
              </div>
            </div>
            <h3 className="mt-4 text-lg font-semibold">{getScoreLabel(stats.score)}</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Based on {stats.total} passwords
            </p>
          </div>

          {/* Score Breakdown */}
          <div className="mt-6 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {stats.weak === 0 ? (
                  <CheckCircle className="h-4 w-4 text-green-500" />
                ) : (
                  <XCircle className="h-4 w-4 text-red-500" />
                )}
                <span className="text-sm">Weak passwords</span>
              </div>
              <span className="font-medium">{stats.weak}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {stats.reused === 0 ? (
                  <CheckCircle className="h-4 w-4 text-green-500" />
                ) : (
                  <XCircle className="h-4 w-4 text-red-500" />
                )}
                <span className="text-sm">Reused passwords</span>
              </div>
              <span className="font-medium">{stats.reused}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {stats.old === 0 ? (
                  <CheckCircle className="h-4 w-4 text-green-500" />
                ) : (
                  <XCircle className="h-4 w-4 text-yellow-500" />
                )}
                <span className="text-sm">Old passwords (90+ days)</span>
              </div>
              <span className="font-medium">{stats.old}</span>
            </div>
          </div>

          <button
            onClick={analyzePasswords}
            disabled={isAnalyzing}
            className="btn-primary w-full mt-6"
          >
            {isAnalyzing ? (
              <>
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                Analyzing...
              </>
            ) : (
              <>
                <TrendingUp className="h-4 w-4 mr-2" />
                Re-analyze
              </>
            )}
          </button>
        </motion.div>

        {/* Issues List */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="card lg:col-span-2"
        >
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-primary-500" />
              <h2 className="text-lg font-semibold">Security Issues</h2>
            </div>
            <span className="text-sm text-gray-500">
              {issues.length} {issues.length === 1 ? 'issue' : 'issues'} found
            </span>
          </div>

          {issues.length === 0 ? (
            <div className="text-center py-12">
              <CheckCircle className="mx-auto h-16 w-16 text-green-500" />
              <h3 className="mt-4 text-lg font-medium">All Clear!</h3>
              <p className="mt-1 text-gray-500 dark:text-gray-400">
                No security issues detected in your vault
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Weak Passwords */}
              {issuesByType.weak.length > 0 && (
                <div>
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">
                    <AlertTriangle className="h-4 w-4 text-orange-500" />
                    Weak Passwords ({issuesByType.weak.length})
                  </h3>
                  <div className="space-y-2">
                    {issuesByType.weak.map((issue) => (
                      <div
                        key={issue.id}
                        className="flex items-center justify-between p-3 rounded-lg border border-gray-200 dark:border-gray-700"
                      >
                        <div className="flex items-center gap-3">
                          <Key className="h-5 w-5 text-gray-400" />
                          <div>
                            <div className="font-medium">{issue.itemName}</div>
                            <div className="text-sm text-gray-500">{issue.description}</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={clsx('text-xs px-2 py-1 rounded-full', getSeverityColor(issue.severity))}>
                            {issue.severity}
                          </span>
                          <button className="btn-secondary text-sm py-1 px-3">
                            Fix
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Reused Passwords */}
              {issuesByType.reused.length > 0 && (
                <div>
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">
                    <RefreshCw className="h-4 w-4 text-red-500" />
                    Reused Passwords ({issuesByType.reused.length})
                  </h3>
                  <div className="space-y-2">
                    {issuesByType.reused.slice(0, 5).map((issue) => (
                      <div
                        key={issue.id}
                        className="flex items-center justify-between p-3 rounded-lg border border-gray-200 dark:border-gray-700"
                      >
                        <div className="flex items-center gap-3">
                          <Key className="h-5 w-5 text-gray-400" />
                          <div>
                            <div className="font-medium">{issue.itemName}</div>
                            <div className="text-sm text-gray-500">{issue.description}</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={clsx('text-xs px-2 py-1 rounded-full', getSeverityColor(issue.severity))}>
                            {issue.severity}
                          </span>
                          <button className="btn-secondary text-sm py-1 px-3">
                            Fix
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Old Passwords */}
              {issuesByType.old.length > 0 && (
                <div>
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">
                    <Clock className="h-4 w-4 text-yellow-500" />
                    Old Passwords ({issuesByType.old.length})
                  </h3>
                  <div className="space-y-2">
                    {issuesByType.old.slice(0, 5).map((issue) => (
                      <div
                        key={issue.id}
                        className="flex items-center justify-between p-3 rounded-lg border border-gray-200 dark:border-gray-700"
                      >
                        <div className="flex items-center gap-3">
                          <Key className="h-5 w-5 text-gray-400" />
                          <div>
                            <div className="font-medium">{issue.itemName}</div>
                            <div className="text-sm text-gray-500">{issue.description}</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={clsx('text-xs px-2 py-1 rounded-full', getSeverityColor(issue.severity))}>
                            {issue.severity}
                          </span>
                          <button className="btn-secondary text-sm py-1 px-3">
                            Update
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
