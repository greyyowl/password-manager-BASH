# VaultGuard - Password Manager

A fully-functional password manager application with zero-knowledge encryption, inspired by Dashlane. Built with modern technologies and enterprise-grade security.

## Features

### Core Features
- **Secure Password Vault** - Store unlimited passwords, cards, identities, and secure notes
- **Zero-Knowledge Encryption** - Your master password never leaves your device
- **Password Generator** - Generate strong, unique passwords with customizable options
- **Security Dashboard** - Analyze password health, detect weak/reused passwords
- **Auto-Fill** - Browser extension for seamless login experience
- **Multi-Device Sync** - Access your vault from anywhere
- **Two-Factor Authentication** - Extra security with TOTP support

### Security Architecture
- **AES-256-GCM** encryption for vault data
- **PBKDF2** with 100,000 iterations for key derivation
- **Zero-knowledge model** - Server never sees unencrypted data
- **TLS 1.3** for all communications
- **Session management** with auto-lock

## Project Structure

```
vaultguard/
├── packages/
│   ├── crypto/          # Zero-knowledge encryption library
│   ├── shared/          # Shared types, constants, validators
│   ├── backend/         # Express.js API server
│   ├── web/             # React web application
│   └── extension/       # Chrome browser extension
└── package.json         # Monorepo configuration
```

## Tech Stack

### Frontend
- React 18 with TypeScript
- Vite for build tooling
- TailwindCSS for styling
- Zustand for state management
- React Router for navigation
- Framer Motion for animations

### Backend
- Node.js with Express.js
- PostgreSQL with Prisma ORM
- JWT for authentication
- Winston for logging

### Browser Extension
- Chrome Extension Manifest V3
- React popup UI
- Content scripts for auto-fill

### Security
- AES-256-GCM encryption
- PBKDF2 key derivation
- HMAC for data integrity
- Secure random generation

## Getting Started

### Prerequisites
- Node.js 18+
- PostgreSQL 14+
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone https://github.com/your-org/vaultguard.git
cd vaultguard
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp packages/backend/.env.example packages/backend/.env
# Edit .env with your database URL and secrets
```

4. Set up the database:
```bash
cd packages/backend
npx prisma migrate dev
npx prisma generate
```

5. Start development servers:
```bash
# From root directory
npm run dev
```

This starts:
- Backend API on http://localhost:3001
- Web app on http://localhost:3000

### Building for Production

```bash
npm run build
```

### Building the Browser Extension

```bash
cd packages/extension
npm run build
```

Load the `dist` folder as an unpacked extension in Chrome.

## API Endpoints

### Authentication
- `POST /api/auth/register` - Create new account
- `POST /api/auth/login` - Login with master password
- `POST /api/auth/logout` - End session
- `POST /api/auth/refresh` - Refresh access token
- `POST /api/auth/2fa/setup` - Setup 2FA
- `POST /api/auth/2fa/verify` - Verify and enable 2FA

### Vault
- `GET /api/vault` - Get encrypted vault
- `PUT /api/vault` - Update vault
- `POST /api/vault/sync` - Sync vault data
- `GET /api/vault/export` - Export vault
- `POST /api/vault/import` - Import vault

### User
- `GET /api/user/profile` - Get user profile
- `PUT /api/user/settings` - Update settings
- `GET /api/user/sessions` - List active sessions
- `DELETE /api/user/sessions/:id` - Revoke session

### Security
- `POST /api/security/check-breach` - Check if password is compromised
- `GET /api/security/recommendations` - Get security recommendations

## Security Considerations

### Zero-Knowledge Architecture
1. Master password is never sent to the server
2. Encryption key is derived client-side using PBKDF2
3. All vault data is encrypted before leaving the device
4. Server stores only encrypted blobs
5. Decryption happens only on client devices

### Password Hashing
- Master password → PBKDF2 → Encryption Key
- Separate hash for authentication (double hashing)
- Server cannot derive encryption key from stored hash

### Encryption Flow
```
User enters Master Password
         ↓
PBKDF2 (100,000 iterations) → Encryption Key
         ↓
AES-256-GCM → Encrypted Vault
         ↓
Sync to Server (encrypted blob only)
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests: `npm test`
5. Submit a pull request

## License

MIT License - see LICENSE file for details.

## Acknowledgments

- Inspired by Dashlane's security architecture
- Built with modern open-source technologies
- Icons from Lucide React
