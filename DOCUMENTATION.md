# VaultGuard Password Manager - Complete User Guide

## Table of Contents
1. [Quick Start](#quick-start)
2. [Installation](#installation)
3. [Setting Up the Backend](#setting-up-the-backend)
4. [Running the Web App](#running-the-web-app)
5. [Installing the Browser Extension](#installing-the-browser-extension)
6. [Using the Password Manager](#using-the-password-manager)
7. [Features Guide](#features-guide)
8. [Security Information](#security-information)
9. [Troubleshooting](#troubleshooting)

---

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Set up database (PostgreSQL required)
cd packages/backend
cp .env.example .env
# Edit .env with your database URL
npx prisma migrate dev
npx prisma generate

# 3. Start the application
cd ../..
npm run dev
```

The app will be available at:
- **Web App**: http://localhost:3000
- **API Server**: http://localhost:3001

---

## Installation

### Prerequisites

Before you begin, make sure you have:

| Software | Version | Download |
|----------|---------|----------|
| Node.js | 18 or higher | https://nodejs.org |
| PostgreSQL | 14 or higher | https://postgresql.org |
| npm | 9 or higher | Comes with Node.js |
| Git | Any recent | https://git-scm.com |

### Step 1: Clone the Repository

```bash
git clone <repository-url>
cd password-manager-BASH
```

### Step 2: Install Dependencies

```bash
npm install
```

This installs all dependencies for:
- Root workspace
- Backend API
- Web application
- Browser extension
- Crypto library
- Shared utilities

---

## Setting Up the Backend

### Step 1: Create the Database

Open your PostgreSQL client and create a new database:

```sql
CREATE DATABASE vaultguard;
```

### Step 2: Configure Environment Variables

```bash
cd packages/backend
cp .env.example .env
```

Edit the `.env` file with your settings:

```env
# Server
PORT=3001
NODE_ENV=development

# Database - UPDATE THIS!
DATABASE_URL="postgresql://username:password@localhost:5432/vaultguard"

# JWT Secrets - Generate secure random strings for production!
JWT_ACCESS_SECRET=your-super-secret-access-key-min-32-chars
JWT_REFRESH_SECRET=your-super-secret-refresh-key-min-32-chars

# Session
ACCESS_TOKEN_EXPIRY=15m
REFRESH_TOKEN_EXPIRY=7d

# CORS - Update for production
CORS_ORIGIN=http://localhost:3000
```

### Step 3: Run Database Migrations

```bash
# Still in packages/backend directory
npx prisma migrate dev --name init
npx prisma generate
```

This creates all the necessary database tables:
- `users` - User accounts
- `vaults` - Encrypted vault storage
- `sessions` - Active login sessions
- `audit_logs` - Activity tracking
- And more...

### Step 4: Start the Backend Server

```bash
npm run dev
```

You should see:
```
VaultGuard API server running on port 3001
Environment: development
```

---

## Running the Web App

### Step 1: Start the Development Server

Open a new terminal and run:

```bash
# From the root directory
npm run dev:web
```

Or:

```bash
cd packages/web
npm run dev
```

### Step 2: Access the Application

Open your browser and go to:
```
http://localhost:3000
```

You'll see the login page.

---

## Installing the Browser Extension

### Step 1: Build the Extension

```bash
cd packages/extension
npm run build
```

This creates a `dist` folder with the extension files.

### Step 2: Load in Chrome

1. Open Chrome and go to: `chrome://extensions`
2. Enable **Developer mode** (toggle in top-right)
3. Click **Load unpacked**
4. Select the `packages/extension/dist` folder
5. The VaultGuard icon appears in your toolbar

### Step 3: Pin the Extension (Optional)

1. Click the puzzle piece icon in Chrome toolbar
2. Find VaultGuard
3. Click the pin icon

---

## Using the Password Manager

### Creating an Account

1. Go to http://localhost:3000
2. Click **Sign up for free**
3. Enter your email address
4. Create a strong master password (minimum 12 characters)
   - Must include: uppercase, lowercase, numbers
   - Password strength meter shows your password quality
5. Confirm your password
6. Accept the terms and click **Create Account**

> ⚠️ **Important**: Your master password cannot be recovered. Store it safely!

### Logging In

1. Go to http://localhost:3000/login
2. Enter your email
3. Enter your master password
4. Click **Unlock Vault**

If you have 2FA enabled, you'll need to enter your 6-digit code.

### Adding a Password

1. Click the **+ Add Item** button (top-right)
2. Select **Password**
3. Fill in the details:
   - **Name**: Website or app name (e.g., "Gmail")
   - **Website URL**: The login page URL
   - **Username**: Your username or email
   - **Password**: Your password (or click Generate)
   - **Notes**: Optional additional info
4. Click **Save**

### Adding a Credit Card

1. Click **+ Add Item** → **Payment Card**
2. Fill in:
   - **Name**: Card nickname (e.g., "Personal Visa")
   - **Cardholder Name**: Name on card
   - **Card Number**: Full card number
   - **Expiration**: Month/Year
   - **CVV**: Security code
3. Click **Save**

### Adding an Identity

1. Click **+ Add Item** → **Identity**
2. Fill in personal information:
   - Name, address, phone, email
   - ID numbers (encrypted)
3. Click **Save**

### Adding a Secure Note

1. Click **+ Add Item** → **Secure Note**
2. Enter a title and content
3. Click **Save**

---

## Features Guide

### 1. Password Vault

**Navigation:**
- **All Items**: View everything
- **Favorites**: Quick access to starred items
- **Passwords**: Only password entries
- **Payment Cards**: Credit/debit cards
- **Identities**: Personal information
- **Secure Notes**: Text notes
- **Bank Accounts**: Banking details

**Actions:**
- **Search**: Type in the search bar to filter items
- **Copy Password**: Click the copy icon on any item
- **View Details**: Click an item to see full details
- **Edit**: Click Edit in the detail panel
- **Delete**: Click the trash icon
- **Favorite**: Click the star to mark as favorite

### 2. Password Generator

**Access:** Click "Generate" in the header or go to `/generator`

**Options:**
| Setting | Description | Default |
|---------|-------------|---------|
| Length | 8-64 characters | 16 |
| Uppercase | A-Z | ✓ |
| Lowercase | a-z | ✓ |
| Numbers | 0-9 | ✓ |
| Symbols | !@#$%... | ✓ |

**Steps:**
1. Adjust the length slider
2. Toggle character types on/off
3. Click **Generate New**
4. Click **Copy** to copy to clipboard

### 3. Security Dashboard

**Access:** Click "Security Dashboard" in the sidebar or go to `/security`

**What it shows:**
- **Security Score**: 0-100 rating of your vault security
- **Weak Passwords**: Passwords that are too simple
- **Reused Passwords**: Same password used on multiple sites
- **Old Passwords**: Not changed in 90+ days

**Improving your score:**
1. Review each issue listed
2. Click **Fix** next to an issue
3. Generate a new strong password
4. Update the account

### 4. Browser Extension

**Using the Popup:**
1. Click the VaultGuard icon in Chrome
2. Enter your master password to unlock
3. Search for passwords
4. Click an item to auto-fill

**Auto-Fill:**
1. Go to a login page
2. Click the VaultGuard icon in the password field
3. Select the credential to fill
4. Or use keyboard shortcut: `Ctrl+Shift+L` (Windows) / `Cmd+Shift+L` (Mac)

**Generate Password:**
1. On a registration page
2. Press `Ctrl+Shift+G` (Windows) / `Cmd+Shift+G` (Mac)
3. A strong password is generated and filled

**Context Menu:**
1. Right-click on any input field
2. Select "Fill with VaultGuard" or "Generate Password"

### 5. Settings

**Account Settings:**
- View profile information
- Check subscription tier
- Delete account

**Security Settings:**
- Change master password
- Enable/disable 2FA
- View active sessions
- Revoke other sessions

**Preferences:**
- Toggle dark mode
- Set auto-lock timeout (5-60 minutes)
- Set clipboard clear timeout
- Enable/disable notifications

**Import/Export:**
- Import from: CSV, Chrome, Firefox, 1Password, LastPass
- Export to: Encrypted JSON, CSV (unencrypted)

### 6. Two-Factor Authentication (2FA)

**Setting up 2FA:**
1. Go to Settings → Security
2. Click **Enable** next to "Authenticator App"
3. Scan the QR code with your authenticator app:
   - Google Authenticator
   - Authy
   - Microsoft Authenticator
4. Enter the 6-digit code to verify
5. Save your backup codes

**Logging in with 2FA:**
1. Enter email and master password
2. Enter the 6-digit code from your app
3. Click **Unlock Vault**

---

## Security Information

### How Your Data is Protected

```
┌─────────────────────────────────────────────────────────────┐
│                    YOUR DEVICE                               │
│  ┌─────────────┐    ┌──────────────┐    ┌───────────────┐  │
│  │   Master    │───▶│  Encryption  │───▶│   Encrypted   │  │
│  │  Password   │    │     Key      │    │     Vault     │  │
│  └─────────────┘    └──────────────┘    └───────┬───────┘  │
│         │                                        │          │
│         │ NEVER LEAVES                           │          │
│         ▼                                        ▼          │
└─────────────────────────────────────────────────────────────┘
                                                   │
                                          ENCRYPTED DATA ONLY
                                                   │
                                                   ▼
                              ┌─────────────────────────────┐
                              │         SERVER              │
                              │  (Cannot read your data)    │
                              └─────────────────────────────┘
```

### What We Store on the Server

| Data | Encrypted? | Can Server Read? |
|------|------------|------------------|
| Email | Yes | No (hashed) |
| Master Password | Never stored | Never |
| Vault Contents | Yes (AES-256) | No |
| Session Tokens | Yes | Metadata only |

### Encryption Details

- **Algorithm**: AES-256-GCM
- **Key Derivation**: PBKDF2 with 100,000 iterations
- **Salt**: Unique per user (32 bytes)
- **IV**: Random per encryption (16 bytes)

---

## Troubleshooting

### Common Issues

#### "Cannot connect to database"

**Solution:**
1. Make sure PostgreSQL is running
2. Check your `DATABASE_URL` in `.env`
3. Verify the database exists:
   ```sql
   \l  -- List databases in psql
   ```

#### "Port already in use"

**Solution:**
```bash
# Find process using port 3001
lsof -i :3001

# Kill it
kill -9 <PID>

# Or change the port in .env
PORT=3002
```

#### "Invalid master password"

**Solution:**
- Master passwords are case-sensitive
- Minimum 8 characters required
- Make sure no extra spaces

#### Extension not working

**Solution:**
1. Rebuild: `cd packages/extension && npm run build`
2. Go to `chrome://extensions`
3. Click the refresh icon on VaultGuard
4. Try reloading the page

#### "Vault sync failed"

**Solution:**
1. Check if backend is running
2. Check browser console for errors
3. Try logging out and back in

### Getting Help

1. Check the console for error messages
2. Review the API logs in the backend terminal
3. Open an issue on GitHub with:
   - Steps to reproduce
   - Error messages
   - Browser/OS version

---

## Development Commands

```bash
# Start everything
npm run dev

# Start only backend
npm run dev:backend

# Start only frontend
npm run dev:web

# Build all packages
npm run build

# Run tests
npm test

# Lint code
npm run lint

# Format code
npm run format

# Database commands
cd packages/backend
npx prisma studio      # Visual database browser
npx prisma migrate dev # Run migrations
npx prisma generate    # Generate client
```

---

## File Structure Reference

```
password-manager-BASH/
├── package.json              # Root workspace config
├── README.md                 # Project overview
├── DOCUMENTATION.md          # This file
│
├── packages/
│   ├── crypto/               # Encryption library
│   │   ├── src/
│   │   │   ├── encryption.ts # AES-256-GCM
│   │   │   ├── hashing.ts    # Password hashing
│   │   │   ├── keyDerivation.ts
│   │   │   └── passwordGenerator.ts
│   │   └── package.json
│   │
│   ├── shared/               # Shared code
│   │   ├── src/
│   │   │   ├── types.ts      # TypeScript types
│   │   │   ├── constants.ts  # App constants
│   │   │   └── validators.ts # Input validation
│   │   └── package.json
│   │
│   ├── backend/              # API server
│   │   ├── prisma/
│   │   │   └── schema.prisma # Database schema
│   │   ├── src/
│   │   │   ├── index.ts      # Entry point
│   │   │   ├── routes/       # API endpoints
│   │   │   ├── middleware/   # Auth, logging
│   │   │   └── utils/        # Helpers
│   │   ├── .env.example
│   │   └── package.json
│   │
│   ├── web/                  # React app
│   │   ├── src/
│   │   │   ├── App.tsx       # Main component
│   │   │   ├── pages/        # Page components
│   │   │   ├── layouts/      # Layout components
│   │   │   ├── stores/       # Zustand stores
│   │   │   └── lib/          # Utilities
│   │   ├── index.html
│   │   └── package.json
│   │
│   └── extension/            # Chrome extension
│       ├── src/
│       │   ├── popup.tsx     # Popup UI
│       │   ├── background.ts # Service worker
│       │   └── content.ts    # Page injection
│       ├── manifest.json
│       └── package.json
```

---

## Keyboard Shortcuts

### Web App
| Action | Windows/Linux | Mac |
|--------|---------------|-----|
| Search | `Ctrl+K` | `Cmd+K` |
| New Item | `Ctrl+N` | `Cmd+N` |
| Lock Vault | `Ctrl+L` | `Cmd+L` |

### Browser Extension
| Action | Windows/Linux | Mac |
|--------|---------------|-----|
| Open Popup | `Ctrl+Shift+Y` | `Cmd+Shift+Y` |
| Auto-fill | `Ctrl+Shift+L` | `Cmd+Shift+L` |
| Generate Password | `Ctrl+Shift+G` | `Cmd+Shift+G` |

---

## Next Steps

After setting up:

1. **Add your existing passwords** - Start with your most important accounts
2. **Enable 2FA** - Add extra security to your vault
3. **Install the extension** - For easy auto-fill
4. **Check Security Dashboard** - Fix any weak passwords
5. **Set up auto-lock** - Protect when you step away

---

*VaultGuard - Your passwords, protected by design.*
