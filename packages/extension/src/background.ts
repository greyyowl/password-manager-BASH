/**
 * VaultGuard Background Service Worker
 * Handles extension background tasks, context menus, and auto-lock
 */

// Constants
const AUTO_LOCK_ALARM = 'auto-lock';
const AUTO_LOCK_MINUTES = 15;

// Initialize extension
chrome.runtime.onInstalled.addListener(() => {
  console.log('VaultGuard extension installed');

  // Create context menus
  chrome.contextMenus.create({
    id: 'vaultguard-fill',
    title: 'Fill with VaultGuard',
    contexts: ['editable'],
  });

  chrome.contextMenus.create({
    id: 'vaultguard-generate',
    title: 'Generate Password',
    contexts: ['editable'],
  });

  chrome.contextMenus.create({
    id: 'vaultguard-save',
    title: 'Save to VaultGuard',
    contexts: ['page'],
  });

  // Set initial state
  chrome.storage.local.set({
    isLocked: true,
    autoLockMinutes: AUTO_LOCK_MINUTES,
  });
});

// Handle context menu clicks
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (!tab?.id) return;

  switch (info.menuItemId) {
    case 'vaultguard-fill':
      // Send message to content script to show fill dialog
      chrome.tabs.sendMessage(tab.id, { action: 'showFillDialog' });
      break;

    case 'vaultguard-generate':
      // Generate password and fill
      const password = generatePassword(16);
      chrome.tabs.sendMessage(tab.id, {
        action: 'fillPassword',
        password,
      });
      break;

    case 'vaultguard-save':
      // Open popup to save current page credentials
      chrome.action.openPopup();
      break;
  }
});

// Handle keyboard shortcuts
chrome.commands.onCommand.addListener((command, tab) => {
  if (!tab?.id) return;

  switch (command) {
    case 'fill-credentials':
      chrome.tabs.sendMessage(tab.id, { action: 'autoFill' });
      break;

    case 'generate-password':
      const password = generatePassword(16);
      chrome.tabs.sendMessage(tab.id, {
        action: 'fillPassword',
        password,
      });
      // Copy to clipboard
      chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: (pwd: string) => navigator.clipboard.writeText(pwd),
        args: [password],
      });
      break;
  }
});

// Handle messages from popup and content scripts
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  switch (message.action) {
    case 'unlock':
      handleUnlock(message.masterPassword);
      sendResponse({ success: true });
      break;

    case 'lock':
      handleLock();
      sendResponse({ success: true });
      break;

    case 'getCredentials':
      getCredentialsForUrl(message.url).then(sendResponse);
      return true; // Async response

    case 'saveCredentials':
      saveCredentials(message.credentials).then(sendResponse);
      return true;

    case 'generatePassword':
      const password = generatePassword(message.length || 16);
      sendResponse({ password });
      break;

    case 'resetAutoLock':
      resetAutoLockTimer();
      sendResponse({ success: true });
      break;
  }
});

// Auto-lock functionality
function resetAutoLockTimer() {
  chrome.alarms.clear(AUTO_LOCK_ALARM);
  chrome.storage.local.get(['autoLockMinutes', 'isLocked'], (result) => {
    if (!result.isLocked && result.autoLockMinutes > 0) {
      chrome.alarms.create(AUTO_LOCK_ALARM, {
        delayInMinutes: result.autoLockMinutes,
      });
    }
  });
}

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === AUTO_LOCK_ALARM) {
    handleLock();
    // Notify all tabs
    chrome.tabs.query({}, (tabs) => {
      tabs.forEach((tab) => {
        if (tab.id) {
          chrome.tabs.sendMessage(tab.id, { action: 'vaultLocked' }).catch(() => {});
        }
      });
    });
  }
});

// Handle unlock
async function handleUnlock(masterPassword: string) {
  // In a real implementation, this would:
  // 1. Derive encryption key from master password
  // 2. Decrypt the vault
  // 3. Store the key securely in memory

  chrome.storage.local.set({ isLocked: false });
  resetAutoLockTimer();
}

// Handle lock
function handleLock() {
  chrome.storage.local.set({ isLocked: true });
  chrome.alarms.clear(AUTO_LOCK_ALARM);
}

// Get credentials for a URL
async function getCredentialsForUrl(url: string): Promise<any[]> {
  return new Promise((resolve) => {
    chrome.storage.local.get(['vaultItems'], (result) => {
      const items = result.vaultItems || [];
      const hostname = new URL(url).hostname;

      const matching = items.filter((item: any) => {
        if (item.type !== 'password') return false;
        try {
          const itemHostname = new URL(item.url).hostname;
          return itemHostname === hostname || hostname.endsWith(itemHostname);
        } catch {
          return false;
        }
      });

      resolve(matching);
    });
  });
}

// Save credentials
async function saveCredentials(credentials: any): Promise<{ success: boolean }> {
  return new Promise((resolve) => {
    chrome.storage.local.get(['vaultItems'], (result) => {
      const items = result.vaultItems || [];
      const newItem = {
        id: crypto.randomUUID(),
        type: 'password',
        ...credentials,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        favorite: false,
      };

      items.push(newItem);
      chrome.storage.local.set({ vaultItems: items }, () => {
        resolve({ success: true });
      });
    });
  });
}

// Generate password
function generatePassword(length: number): string {
  const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+-=[]{}|;:,.<>?';
  const array = new Uint32Array(length);
  crypto.getRandomValues(array);

  let password = '';
  for (let i = 0; i < length; i++) {
    password += charset[array[i] % charset.length];
  }

  return password;
}

// Listen for tab updates to check for login forms
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url) {
    // Reset auto-lock timer on activity
    resetAutoLockTimer();
  }
});

export {};
