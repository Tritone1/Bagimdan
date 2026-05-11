# 🗄️ Database Setup Guide - Bagimdan

This guide walks you through setting up your Supabase PostgreSQL database for the Bagimdan farmer e-commerce platform.

## Option 1: Supabase (Recommended) ⭐

### Step 1: Create a Supabase Account
1. Go to [supabase.com](https://supabase.com)
2. Sign up with GitHub or email
3. Create a new project (free tier available)

### Step 2: Get Your Connection String
1. In Supabase dashboard, go to **Settings** → **Database**
2. Scroll to **Connection String**
3. Copy the **PostgreSQL** connection string (URI format)
4. It looks like: `postgresql://postgres.xxxxx:password@xxxxx.supabase.co:5432/postgres?schema=public`

### Step 3: Update `.env` File
Replace `DATABASE_URL` in `.env`:

```bash
DATABASE_URL="postgresql://postgres.xxxxx:password@xxxxx.supabase.co:5432/postgres?schema=public"
```

⚠️ **Important:** Keep your password secure — never commit `.env` to Git.

### Step 4: Create Tables & Seed Data

```bash
# Create all tables based on Prisma schema
npm run db:push

# (Optional) Seed initial data (admin, sample farmer, products)
npm run db:seed
```

### Step 5: View Your Database

```bash
# Open Prisma Studio to browse/edit data
npm run db:studio
```

---

## Option 2: Local Development (Docker)

If you prefer to develop locally first:

```bash
# Install Docker Desktop first

# Start PostgreSQL in Docker
docker run --name bagimdan-postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=bagimdan \
  -p 5432:5432 \
  -d postgres:latest

# Update .env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/bagimdan?schema=public"

# Create tables
npm run db:push

# Seed data
npm run db:seed
```

---

## Prisma Commands Cheatsheet

| Command | What it does |
|---------|---|
| `npm run db:push` | Create/update tables (sync schema with DB) |
| `npm run db:migrate` | Create a migration file with changes |
| `npm run db:seed` | Populate DB with initial data |
| `npm run db:studio` | Open Prisma Studio GUI |

---

## Test Credentials (After Seeding)

After running `npm run db:seed`, use these to test:

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@bagimdan.com | admin123 |
| Farmer | john@farm.com | farmer123 |
| Buyer | jane@buyer.com | buyer123 |

---

## Schema Overview

### Core Models
- **User**: Farmers, Buyers, Admins
- **Farm**: Farmer profiles with location
- **Category**: Product categories (Vegetables, Fruits, etc.)
- **Product**: Farm products with images, pricing, stock
- **Order**: Customer orders with status tracking
- **OrderItem**: Individual items in orders
- **Review**: Product ratings and comments

### Features
✅ Role-based access (FARMER, BUYER, ADMIN)  
✅ Verified purchase reviews  
✅ Order status tracking  
✅ Farm location with coordinates  
✅ Product stock management  
✅ NextAuth integration (User/Account/Session tables)  

---

## Troubleshooting

### "Cannot find module 'dotenv'"
```bash
npm install dotenv
```

### "connection string error"
- Check you've pasted the correct Supabase connection string
- Make sure password is not double-encoded
- Verify `.env` is not in `.gitignore` (it should be!)

### "Seed fails with 'farm is undefined'"
- Run `npm run db:push` first to create tables
- Then run `npm run db:seed`

---

## Next Steps

After database is set up:
1. ✅ Issue #5 — Configure PostgreSQL (THIS TASK)
2. → Issue #6 — Design and create full database schema (already done ✓)
3. → Issue #7 — Setup project folder structure (already done ✓)
4. → Issue #8 — Implement NextAuth.js
