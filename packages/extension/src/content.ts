/**
 * VaultGuard Content Script
 * Handles form detection, auto-fill, and page interaction
 */

// Form field selectors
const USERNAME_SELECTORS = [
  'input[type="email"]',
  'input[type="text"][name*="user"]',
  'input[type="text"][name*="email"]',
  'input[type="text"][name*="login"]',
  'input[type="text"][id*="user"]',
  'input[type="text"][id*="email"]',
  'input[type="text"][id*="login"]',
  'input[autocomplete="username"]',
  'input[autocomplete="email"]',
];

const PASSWORD_SELECTORS = [
  'input[type="password"]',
  'input[autocomplete="current-password"]',
  'input[autocomplete="new-password"]',
];

// State
let isVaultLocked = true;

// Initialize
init();

function init() {
  // Check vault status
  chrome.storage.local.get(['isLocked'], (result) => {
    isVaultLocked = result.isLocked !== false;
  });

  // Detect login forms
  detectLoginForms();

  // Listen for messages from background
  chrome.runtime.onMessage.addListener(handleMessage);

  // Observe DOM changes for dynamic forms
  observeDOMChanges();
}

// Handle messages from background
function handleMessage(message: any, sender: any, sendResponse: any) {
  switch (message.action) {
    case 'autoFill':
      autoFillCredentials();
      break;

    case 'fillPassword':
      fillPasswordField(message.password);
      break;

    case 'showFillDialog':
      showFillDialog();
      break;

    case 'vaultLocked':
      isVaultLocked = true;
      removeAllOverlays();
      break;
  }
}

// Detect login forms on the page
function detectLoginForms() {
  const passwordFields = document.querySelectorAll(PASSWORD_SELECTORS.join(', '));

  passwordFields.forEach((field) => {
    if (field instanceof HTMLInputElement && !field.dataset.vaultguardProcessed) {
      field.dataset.vaultguardProcessed = 'true';
      addFieldIcon(field);
    }
  });
}

// Add VaultGuard icon to input field
function addFieldIcon(field: HTMLInputElement) {
  const wrapper = document.createElement('div');
  wrapper.style.cssText = 'position: relative; display: inline-block; width: 100%;';

  const icon = document.createElement('button');
  icon.innerHTML = `
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 2L3 7V12C3 17.55 7.16 22.74 12 24C16.84 22.74 21 17.55 21 12V7L12 2Z" fill="#4f46e5"/>
      <path d="M12 6C10.9 6 10 6.9 10 8V10H9C8.45 10 8 10.45 8 11V16C8 16.55 8.45 17 9 17H15C15.55 17 16 16.55 16 16V11C16 10.45 15.55 10 15 10H14V8C14 6.9 13.1 6 12 6ZM12 7.5C12.28 7.5 12.5 7.72 12.5 8V10H11.5V8C11.5 7.72 11.72 7.5 12 7.5Z" fill="white"/>
    </svg>
  `;
  icon.style.cssText = `
    position: absolute;
    right: 8px;
    top: 50%;
    transform: translateY(-50%);
    background: none;
    border: none;
    cursor: pointer;
    padding: 4px;
    border-radius: 4px;
    display: flex;
    align-items: center;
    justify-content: center;
    opacity: 0.7;
    transition: opacity 0.2s;
    z-index: 10000;
  `;
  icon.title = 'Fill with VaultGuard';

  icon.addEventListener('mouseenter', () => {
    icon.style.opacity = '1';
  });

  icon.addEventListener('mouseleave', () => {
    icon.style.opacity = '0.7';
  });

  icon.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    showFillDialog();
  });

  // Adjust field padding to make room for icon
  const computedStyle = window.getComputedStyle(field);
  const currentPadding = parseInt(computedStyle.paddingRight) || 0;
  field.style.paddingRight = `${Math.max(currentPadding, 36)}px`;

  // Insert icon
  if (field.parentElement) {
    field.parentElement.style.position = 'relative';
    field.parentElement.appendChild(icon);
  }
}

// Auto-fill credentials
async function autoFillCredentials() {
  if (isVaultLocked) {
    showNotification('Please unlock VaultGuard first', 'warning');
    return;
  }

  try {
    const credentials = await chrome.runtime.sendMessage({
      action: 'getCredentials',
      url: window.location.href,
    });

    if (credentials && credentials.length > 0) {
      const cred = credentials[0]; // Use first matching credential
      fillCredentials(cred.username, cred.password);
      showNotification('Credentials filled', 'success');
    } else {
      showNotification('No credentials found for this site', 'info');
    }
  } catch (error) {
    showNotification('Failed to fill credentials', 'error');
  }
}

// Fill credentials into form fields
function fillCredentials(username: string, password: string) {
  // Find and fill username field
  const usernameField = document.querySelector(USERNAME_SELECTORS.join(', ')) as HTMLInputElement;
  if (usernameField) {
    setNativeValue(usernameField, username);
  }

  // Find and fill password field
  const passwordField = document.querySelector(PASSWORD_SELECTORS.join(', ')) as HTMLInputElement;
  if (passwordField) {
    setNativeValue(passwordField, password);
  }
}

// Fill password field only
function fillPasswordField(password: string) {
  const activeElement = document.activeElement;

  if (activeElement instanceof HTMLInputElement && activeElement.type === 'password') {
    setNativeValue(activeElement, password);
    showNotification('Password filled', 'success');
  } else {
    const passwordField = document.querySelector(PASSWORD_SELECTORS.join(', ')) as HTMLInputElement;
    if (passwordField) {
      setNativeValue(passwordField, password);
      showNotification('Password filled', 'success');
    } else {
      showNotification('No password field found', 'warning');
    }
  }
}

// Set value using native setter (to trigger React/Vue/etc state updates)
function setNativeValue(element: HTMLInputElement, value: string) {
  const valueSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
  if (valueSetter) {
    valueSetter.call(element, value);
  }
  element.dispatchEvent(new Event('input', { bubbles: true }));
  element.dispatchEvent(new Event('change', { bubbles: true }));
}

// Show fill dialog
function showFillDialog() {
  // Remove existing dialog
  const existing = document.getElementById('vaultguard-dialog');
  if (existing) {
    existing.remove();
    return;
  }

  if (isVaultLocked) {
    showNotification('Please unlock VaultGuard first', 'warning');
    return;
  }

  // Create dialog
  const dialog = document.createElement('div');
  dialog.id = 'vaultguard-dialog';
  dialog.innerHTML = `
    <div style="
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: white;
      border-radius: 12px;
      box-shadow: 0 20px 40px rgba(0,0,0,0.3);
      padding: 20px;
      z-index: 2147483647;
      min-width: 300px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    ">
      <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 16px;">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
          <path d="M12 2L3 7V12C3 17.55 7.16 22.74 12 24C16.84 22.74 21 17.55 21 12V7L12 2Z" fill="#4f46e5"/>
        </svg>
        <span style="font-weight: 600; font-size: 16px;">VaultGuard</span>
        <button id="vaultguard-close" style="
          margin-left: auto;
          background: none;
          border: none;
          cursor: pointer;
          padding: 4px;
          color: #666;
        ">✕</button>
      </div>
      <div style="margin-bottom: 12px;">
        <input type="text" placeholder="Search credentials..." style="
          width: 100%;
          padding: 10px 12px;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          font-size: 14px;
          box-sizing: border-box;
        " id="vaultguard-search" />
      </div>
      <div id="vaultguard-items" style="max-height: 200px; overflow-y: auto;">
        <div style="padding: 20px; text-align: center; color: #666;">
          Loading...
        </div>
      </div>
    </div>
    <div style="
      position: fixed;
      inset: 0;
      background: rgba(0,0,0,0.3);
      z-index: 2147483646;
    " id="vaultguard-backdrop"></div>
  `;

  document.body.appendChild(dialog);

  // Close handlers
  document.getElementById('vaultguard-close')?.addEventListener('click', () => dialog.remove());
  document.getElementById('vaultguard-backdrop')?.addEventListener('click', () => dialog.remove());

  // Load credentials
  loadCredentialsForDialog();
}

// Load credentials into dialog
async function loadCredentialsForDialog() {
  const itemsContainer = document.getElementById('vaultguard-items');
  if (!itemsContainer) return;

  try {
    const credentials = await chrome.runtime.sendMessage({
      action: 'getCredentials',
      url: window.location.href,
    });

    if (credentials && credentials.length > 0) {
      itemsContainer.innerHTML = credentials.map((cred: any) => `
        <div class="vaultguard-item" data-username="${cred.username}" data-password="${cred.password}" style="
          padding: 12px;
          border-radius: 8px;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 4px;
        ">
          <div style="
            width: 36px;
            height: 36px;
            background: #eef2ff;
            border-radius: 8px;
            display: flex;
            align-items: center;
            justify-content: center;
          ">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path d="M21 10H13V8C13 6.9 13.9 6 15 6H17V4H15C12.79 4 11 5.79 11 8V10H3V12H11V22H13V12H21V10Z" fill="#4f46e5"/>
            </svg>
          </div>
          <div>
            <div style="font-weight: 500;">${cred.name}</div>
            <div style="font-size: 12px; color: #666;">${cred.username}</div>
          </div>
        </div>
      `).join('');

      // Add click handlers
      document.querySelectorAll('.vaultguard-item').forEach((item) => {
        item.addEventListener('mouseenter', () => {
          (item as HTMLElement).style.background = '#f3f4f6';
        });
        item.addEventListener('mouseleave', () => {
          (item as HTMLElement).style.background = 'transparent';
        });
        item.addEventListener('click', () => {
          const username = item.getAttribute('data-username') || '';
          const password = item.getAttribute('data-password') || '';
          fillCredentials(username, password);
          document.getElementById('vaultguard-dialog')?.remove();
          showNotification('Credentials filled', 'success');
        });
      });
    } else {
      itemsContainer.innerHTML = `
        <div style="padding: 20px; text-align: center; color: #666;">
          No saved credentials for this site
        </div>
      `;
    }
  } catch (error) {
    itemsContainer.innerHTML = `
      <div style="padding: 20px; text-align: center; color: #ef4444;">
        Failed to load credentials
      </div>
    `;
  }
}

// Show notification
function showNotification(message: string, type: 'success' | 'error' | 'warning' | 'info') {
  const existing = document.getElementById('vaultguard-notification');
  if (existing) existing.remove();

  const colors = {
    success: '#22c55e',
    error: '#ef4444',
    warning: '#f59e0b',
    info: '#3b82f6',
  };

  const notification = document.createElement('div');
  notification.id = 'vaultguard-notification';
  notification.innerHTML = `
    <div style="
      position: fixed;
      top: 20px;
      right: 20px;
      background: white;
      border-left: 4px solid ${colors[type]};
      padding: 12px 16px;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      z-index: 2147483647;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      font-size: 14px;
      display: flex;
      align-items: center;
      gap: 8px;
    ">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="${colors[type]}">
        <path d="M12 2L3 7V12C3 17.55 7.16 22.74 12 24C16.84 22.74 21 17.55 21 12V7L12 2Z"/>
      </svg>
      ${message}
    </div>
  `;

  document.body.appendChild(notification);

  setTimeout(() => {
    notification.remove();
  }, 3000);
}

// Remove all VaultGuard overlays
function removeAllOverlays() {
  document.getElementById('vaultguard-dialog')?.remove();
  document.getElementById('vaultguard-notification')?.remove();
}

// Observe DOM changes for dynamically added forms
function observeDOMChanges() {
  const observer = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      mutation.addedNodes.forEach((node) => {
        if (node instanceof HTMLElement) {
          if (node.matches && node.matches(PASSWORD_SELECTORS.join(', '))) {
            detectLoginForms();
          }
          const passwordFields = node.querySelectorAll?.(PASSWORD_SELECTORS.join(', '));
          if (passwordFields?.length) {
            detectLoginForms();
          }
        }
      });
    });
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });
}

export {};
