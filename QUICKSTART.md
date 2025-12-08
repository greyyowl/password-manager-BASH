# VaultGuard - Quick Start Guide

Get VaultGuard running in 5 minutes!

---

## Prerequisites Checklist

- [ ] Node.js 18+ installed (`node --version`)
- [ ] PostgreSQL 14+ installed and running
- [ ] npm 9+ installed (`npm --version`)

---

## Step 1: Install Dependencies

```bash
npm install
```

---

## Step 2: Set Up Database

### Create the database:
```bash
# Connect to PostgreSQL
psql -U postgres

# Create database
CREATE DATABASE vaultguard;

# Exit
\q
```

### Configure connection:
```bash
cd packages/backend
cp .env.example .env
```

Edit `.env` and update `DATABASE_URL`:
```
DATABASE_URL="postgresql://postgres:yourpassword@localhost:5432/vaultguard"
```

### Run migrations:
```bash
npx prisma migrate dev
npx prisma generate
```

---

## Step 3: Start the App

```bash
# Go back to root
cd ../..

# Start both backend and frontend
npm run dev
```

---

## Step 4: Open in Browser

Go to: **http://localhost:3000**

---

## Step 5: Create Your Account

1. Click "Sign up for free"
2. Enter email: `test@example.com`
3. Create password: `MySecure123!Pass`
4. Click "Create Account"

---

## Done! 🎉

You now have a working password manager!

### Quick Links:
- **Web App**: http://localhost:3000
- **API**: http://localhost:3001
- **API Health**: http://localhost:3001/health

### Next Steps:
- Add your first password
- Try the password generator
- Check the security dashboard
- Install the browser extension

---

## Common Commands

| Command | Description |
|---------|-------------|
| `npm run dev` | Start everything |
| `npm run dev:web` | Start web app only |
| `npm run dev:backend` | Start API only |
| `npm run build` | Build for production |
| `npm test` | Run tests |

---

## Need Help?

See [DOCUMENTATION.md](./DOCUMENTATION.md) for the complete guide.
