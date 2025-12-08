import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import {
  Shield,
  Key,
  CreditCard,
  User,
  Search,
  Plus,
  Copy,
  ExternalLink,
  Settings,
  Lock,
  Unlock,
  RefreshCw,
  Eye,
  EyeOff,
  Star,
  Wand2,
} from 'lucide-react';
import './popup.css';

interface VaultItem {
  id: string;
  type: 'password' | 'card' | 'identity' | 'note';
  name: string;
  username?: string;
  password?: string;
  url?: string;
  favorite: boolean;
}

type View = 'locked' | 'vault' | 'generator';

function App() {
  const [view, setView] = useState<View>('locked');
  const [isLocked, setIsLocked] = useState(true);
  const [masterPassword, setMasterPassword] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [items, setItems] = useState<VaultItem[]>([]);
  const [showPassword, setShowPassword] = useState<string | null>(null);
  const [generatedPassword, setGeneratedPassword] = useState('');
  const [passwordLength, setPasswordLength] = useState(16);
  const [copied, setCopied] = useState(false);

  // Simulated vault items for demo
  const demoItems: VaultItem[] = [
    { id: '1', type: 'password', name: 'Google', username: 'user@gmail.com', password: 'SecurePass123!', url: 'https://google.com', favorite: true },
    { id: '2', type: 'password', name: 'GitHub', username: 'developer', password: 'GitHubSecure456!', url: 'https://github.com', favorite: false },
    { id: '3', type: 'password', name: 'Netflix', username: 'viewer@email.com', password: 'NetflixPwd789!', url: 'https://netflix.com', favorite: true },
    { id: '4', type: 'card', name: 'Visa Credit Card', username: '•••• 4242', favorite: false },
  ];

  useEffect(() => {
    // Check if vault is locked
    chrome.storage.local.get(['isLocked', 'vaultItems'], (result) => {
      if (result.isLocked === false) {
        setIsLocked(false);
        setView('vault');
        setItems(result.vaultItems || demoItems);
      }
    });
  }, []);

  const handleUnlock = () => {
    if (masterPassword.length >= 8) {
      setIsLocked(false);
      setView('vault');
      setItems(demoItems);
      chrome.storage.local.set({ isLocked: false, vaultItems: demoItems });
    }
  };

  const handleLock = () => {
    setIsLocked(true);
    setView('locked');
    setMasterPassword('');
    chrome.storage.local.set({ isLocked: true });
  };

  const copyToClipboard = async (text: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const generatePassword = () => {
    const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+-=[]{}|;:,.<>?';
    let password = '';
    const array = new Uint32Array(passwordLength);
    crypto.getRandomValues(array);
    for (let i = 0; i < passwordLength; i++) {
      password += charset[array[i] % charset.length];
    }
    setGeneratedPassword(password);
  };

  const filteredItems = items.filter(item =>
    item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.username?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'password': return <Key className="h-4 w-4 text-blue-500" />;
      case 'card': return <CreditCard className="h-4 w-4 text-green-500" />;
      case 'identity': return <User className="h-4 w-4 text-purple-500" />;
      default: return <Key className="h-4 w-4" />;
    }
  };

  // Locked View
  if (view === 'locked') {
    return (
      <div className="flex flex-col h-[480px] bg-gradient-to-b from-primary-600 to-primary-800 text-white">
        <div className="flex-1 flex flex-col items-center justify-center p-6">
          <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center mb-4">
            <Shield className="h-8 w-8" />
          </div>
          <h1 className="text-xl font-bold mb-1">VaultGuard</h1>
          <p className="text-sm text-primary-200 mb-6">Enter your master password</p>

          <div className="w-full max-w-xs">
            <div className="relative mb-4">
              <input
                type="password"
                value={masterPassword}
                onChange={(e) => setMasterPassword(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleUnlock()}
                placeholder="Master password"
                className="w-full px-4 py-3 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/50 focus:outline-none focus:border-white/40"
              />
              <Lock className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-white/50" />
            </div>

            <button
              onClick={handleUnlock}
              disabled={masterPassword.length < 8}
              className="w-full py-3 rounded-lg bg-white text-primary-700 font-medium hover:bg-white/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <Unlock className="h-4 w-4 inline mr-2" />
              Unlock Vault
            </button>
          </div>
        </div>

        <div className="p-4 text-center text-xs text-primary-200">
          <a href="#" className="hover:text-white">Open Web App</a>
          <span className="mx-2">•</span>
          <a href="#" className="hover:text-white">Help</a>
        </div>
      </div>
    );
  }

  // Generator View
  if (view === 'generator') {
    return (
      <div className="flex flex-col h-[480px] bg-white">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b">
          <button
            onClick={() => setView('vault')}
            className="text-sm text-primary-600 hover:text-primary-700"
          >
            ← Back
          </button>
          <h2 className="font-semibold">Password Generator</h2>
          <div className="w-12" />
        </div>

        {/* Generator */}
        <div className="flex-1 p-4">
          <div className="mb-6">
            <div className="flex items-center gap-2 p-4 bg-gray-50 rounded-lg font-mono text-sm break-all">
              <span className="flex-1">{generatedPassword || 'Click generate'}</span>
              {generatedPassword && (
                <button
                  onClick={() => copyToClipboard(generatedPassword)}
                  className="p-2 hover:bg-gray-200 rounded"
                >
                  <Copy className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          <div className="mb-6">
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium">Length</label>
              <span className="text-sm text-gray-500">{passwordLength}</span>
            </div>
            <input
              type="range"
              min="8"
              max="32"
              value={passwordLength}
              onChange={(e) => setPasswordLength(parseInt(e.target.value))}
              className="w-full accent-primary-600"
            />
          </div>

          <button
            onClick={generatePassword}
            className="w-full py-3 rounded-lg bg-primary-600 text-white font-medium hover:bg-primary-700 transition-colors"
          >
            <RefreshCw className="h-4 w-4 inline mr-2" />
            Generate Password
          </button>

          {generatedPassword && (
            <button
              onClick={() => copyToClipboard(generatedPassword)}
              className="w-full mt-3 py-3 rounded-lg border border-gray-200 font-medium hover:bg-gray-50 transition-colors"
            >
              <Copy className="h-4 w-4 inline mr-2" />
              {copied ? 'Copied!' : 'Copy to Clipboard'}
            </button>
          )}
        </div>
      </div>
    );
  }

  // Vault View
  return (
    <div className="flex flex-col h-[480px] bg-white">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-primary-600 text-white">
        <div className="flex items-center gap-2">
          <Shield className="h-5 w-5" />
          <span className="font-semibold">VaultGuard</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setView('generator')}
            className="p-2 hover:bg-white/10 rounded-lg"
            title="Generate password"
          >
            <Wand2 className="h-4 w-4" />
          </button>
          <button
            onClick={handleLock}
            className="p-2 hover:bg-white/10 rounded-lg"
            title="Lock vault"
          >
            <Lock className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="px-4 py-3 border-b">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search vault..."
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:border-primary-500"
          />
        </div>
      </div>

      {/* Items List */}
      <div className="flex-1 overflow-auto scrollbar-thin">
        {filteredItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-400">
            <Key className="h-12 w-12 mb-2" />
            <p>No items found</p>
          </div>
        ) : (
          <div className="divide-y">
            {filteredItems.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 cursor-pointer group"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gray-100">
                  {getTypeIcon(item.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium truncate">{item.name}</span>
                    {item.favorite && <Star className="h-3 w-3 fill-amber-400 text-amber-400" />}
                  </div>
                  <div className="text-sm text-gray-500 truncate">{item.username}</div>
                </div>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100">
                  {item.password && (
                    <>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setShowPassword(showPassword === item.id ? null : item.id);
                        }}
                        className="p-2 hover:bg-gray-200 rounded"
                        title="Show password"
                      >
                        {showPassword === item.id ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          copyToClipboard(item.password!);
                        }}
                        className="p-2 hover:bg-gray-200 rounded"
                        title="Copy password"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                    </>
                  )}
                  {item.url && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        chrome.tabs.create({ url: item.url });
                      }}
                      className="p-2 hover:bg-gray-200 rounded"
                      title="Open website"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between px-4 py-3 border-t bg-gray-50">
        <button className="flex items-center gap-2 text-sm text-primary-600 hover:text-primary-700">
          <Plus className="h-4 w-4" />
          Add Item
        </button>
        <button
          onClick={() => chrome.tabs.create({ url: chrome.runtime.getURL('index.html') })}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700"
        >
          <Settings className="h-4 w-4" />
          Open Full App
        </button>
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
