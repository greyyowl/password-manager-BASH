import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  RefreshCw,
  Copy,
  Check,
  Sliders,
  History,
  Shield,
} from 'lucide-react';
import { cryptoService } from '../../lib/crypto';
import toast from 'react-hot-toast';
import clsx from 'clsx';

interface PasswordOptions {
  length: number;
  uppercase: boolean;
  lowercase: boolean;
  numbers: boolean;
  symbols: boolean;
}

interface GeneratedPassword {
  password: string;
  timestamp: Date;
  strength: ReturnType<typeof cryptoService.calculateStrength>;
}

export default function PasswordGenerator() {
  const [password, setPassword] = useState('');
  const [copied, setCopied] = useState(false);
  const [options, setOptions] = useState<PasswordOptions>({
    length: 16,
    uppercase: true,
    lowercase: true,
    numbers: true,
    symbols: true,
  });
  const [history, setHistory] = useState<GeneratedPassword[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  const strength = password ? cryptoService.calculateStrength(password) : null;

  const generatePassword = useCallback(() => {
    const newPassword = cryptoService.generatePassword(options);
    setPassword(newPassword);
    setCopied(false);

    // Add to history
    const entry: GeneratedPassword = {
      password: newPassword,
      timestamp: new Date(),
      strength: cryptoService.calculateStrength(newPassword),
    };
    setHistory((prev) => [entry, ...prev].slice(0, 10));
  }, [options]);

  useEffect(() => {
    generatePassword();
  }, []);

  const copyToClipboard = async () => {
    await navigator.clipboard.writeText(password);
    setCopied(true);
    toast.success('Password copied to clipboard');
    setTimeout(() => setCopied(false), 2000);
  };

  const getStrengthColor = (level: string) => {
    switch (level) {
      case 'very_weak':
        return 'bg-red-500';
      case 'weak':
        return 'bg-orange-500';
      case 'fair':
        return 'bg-yellow-500';
      case 'strong':
        return 'bg-green-500';
      case 'very_strong':
        return 'bg-emerald-500';
      default:
        return 'bg-gray-300';
    }
  };

  const getStrengthTextColor = (level: string) => {
    switch (level) {
      case 'very_weak':
        return 'text-red-500';
      case 'weak':
        return 'text-orange-500';
      case 'fair':
        return 'text-yellow-500';
      case 'strong':
        return 'text-green-500';
      case 'very_strong':
        return 'text-emerald-500';
      default:
        return 'text-gray-500';
    }
  };

  return (
    <div className="p-6 lg:p-8 max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Password Generator</h1>
        <p className="mt-1 text-gray-600 dark:text-gray-400">
          Generate strong, unique passwords for your accounts
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Generator */}
        <div className="lg:col-span-2">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="card"
          >
            {/* Password Display */}
            <div className="mb-6">
              <div className="relative">
                <div className="flex items-center gap-2 rounded-lg border-2 border-gray-200 bg-gray-50 p-4 font-mono text-lg dark:border-gray-700 dark:bg-gray-900">
                  <span className="flex-1 break-all select-all">{password}</span>
                  <button
                    onClick={generatePassword}
                    className="p-2 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                    title="Generate new password"
                  >
                    <RefreshCw className="h-5 w-5" />
                  </button>
                  <button
                    onClick={copyToClipboard}
                    className="p-2 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                    title="Copy to clipboard"
                  >
                    {copied ? (
                      <Check className="h-5 w-5 text-green-500" />
                    ) : (
                      <Copy className="h-5 w-5" />
                    )}
                  </button>
                </div>

                {/* Strength Meter */}
                {strength && (
                  <div className="mt-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-500">Strength</span>
                      <span className={clsx('font-medium capitalize', getStrengthTextColor(strength.level))}>
                        {strength.level.replace('_', ' ')}
                      </span>
                    </div>
                    <div className="mt-1 h-2 rounded-full bg-gray-200 dark:bg-gray-700">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${strength.score}%` }}
                        transition={{ duration: 0.3 }}
                        className={clsx('h-full rounded-full', getStrengthColor(strength.level))}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Options */}
            <div className="space-y-6">
              <div className="flex items-center gap-2 text-lg font-medium">
                <Sliders className="h-5 w-5" />
                Options
              </div>

              {/* Length Slider */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium">Password Length</label>
                  <span className="text-sm font-mono bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded">
                    {options.length}
                  </span>
                </div>
                <input
                  type="range"
                  min="8"
                  max="64"
                  value={options.length}
                  onChange={(e) => {
                    setOptions({ ...options, length: parseInt(e.target.value) });
                    generatePassword();
                  }}
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700 accent-primary-600"
                />
                <div className="flex justify-between text-xs text-gray-400 mt-1">
                  <span>8</span>
                  <span>64</span>
                </div>
              </div>

              {/* Character Options */}
              <div className="grid grid-cols-2 gap-4">
                <label className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 dark:border-gray-700 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800">
                  <input
                    type="checkbox"
                    checked={options.uppercase}
                    onChange={(e) => {
                      setOptions({ ...options, uppercase: e.target.checked });
                      setTimeout(generatePassword, 0);
                    }}
                    className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                  />
                  <div>
                    <div className="font-medium">Uppercase</div>
                    <div className="text-xs text-gray-500">A-Z</div>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 dark:border-gray-700 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800">
                  <input
                    type="checkbox"
                    checked={options.lowercase}
                    onChange={(e) => {
                      setOptions({ ...options, lowercase: e.target.checked });
                      setTimeout(generatePassword, 0);
                    }}
                    className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                  />
                  <div>
                    <div className="font-medium">Lowercase</div>
                    <div className="text-xs text-gray-500">a-z</div>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 dark:border-gray-700 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800">
                  <input
                    type="checkbox"
                    checked={options.numbers}
                    onChange={(e) => {
                      setOptions({ ...options, numbers: e.target.checked });
                      setTimeout(generatePassword, 0);
                    }}
                    className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                  />
                  <div>
                    <div className="font-medium">Numbers</div>
                    <div className="text-xs text-gray-500">0-9</div>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 dark:border-gray-700 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800">
                  <input
                    type="checkbox"
                    checked={options.symbols}
                    onChange={(e) => {
                      setOptions({ ...options, symbols: e.target.checked });
                      setTimeout(generatePassword, 0);
                    }}
                    className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                  />
                  <div>
                    <div className="font-medium">Symbols</div>
                    <div className="text-xs text-gray-500">!@#$%...</div>
                  </div>
                </label>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3">
                <button onClick={generatePassword} className="btn-primary flex-1">
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Generate New
                </button>
                <button onClick={copyToClipboard} className="btn-secondary flex-1">
                  <Copy className="h-4 w-4 mr-2" />
                  Copy
                </button>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Security Tips */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="card"
          >
            <div className="flex items-center gap-2 mb-4">
              <Shield className="h-5 w-5 text-primary-500" />
              <h3 className="font-semibold">Security Tips</h3>
            </div>
            <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
              <li className="flex items-start gap-2">
                <span className="text-green-500">✓</span>
                Use at least 12 characters
              </li>
              <li className="flex items-start gap-2">
                <span className="text-green-500">✓</span>
                Mix uppercase and lowercase
              </li>
              <li className="flex items-start gap-2">
                <span className="text-green-500">✓</span>
                Include numbers and symbols
              </li>
              <li className="flex items-start gap-2">
                <span className="text-green-500">✓</span>
                Never reuse passwords
              </li>
            </ul>
          </motion.div>

          {/* History */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="card"
          >
            <button
              onClick={() => setShowHistory(!showHistory)}
              className="flex items-center justify-between w-full"
            >
              <div className="flex items-center gap-2">
                <History className="h-5 w-5 text-gray-400" />
                <h3 className="font-semibold">Recent Passwords</h3>
              </div>
              <span className="text-xs bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded">
                {history.length}
              </span>
            </button>

            {showHistory && history.length > 0 && (
              <div className="mt-4 space-y-2">
                {history.slice(0, 5).map((entry, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-2 rounded-lg bg-gray-50 dark:bg-gray-700/50 text-sm"
                  >
                    <span className="font-mono truncate flex-1 mr-2">
                      {entry.password.substring(0, 12)}...
                    </span>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(entry.password);
                        toast.success('Copied!');
                      }}
                      className="p-1 hover:bg-gray-200 dark:hover:bg-gray-600 rounded"
                    >
                      <Copy className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
}
