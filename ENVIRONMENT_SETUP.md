# 🔐 Environment Variables Setup Guide

This guide walks you through setting up all required environment variables for the Bagimdan platform.

---

## Quick Start

1. Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

2. Fill in each variable (see sections below for instructions)

3. Never commit `.env` to Git — it contains sensitive credentials

---

## Environment Variables Explained

### 📊 Database

**Variable:** `DATABASE_URL`

**Format:**
```env
DATABASE_URL="postgresql://[USER]:[PASSWORD]@[HOST]:[PORT]/[DATABASE]?schema=public"
```

**How to get it:**

**Option A: Supabase (Recommended)** ⭐
1. Go to [supabase.com](https://supabase.com) and create a project
2. Copy the PostgreSQL URI from **Settings → Database → Connection String**
3. It will look like: `postgresql://postgres.xxxxx:password@xxxxx.supabase.co:5432/postgres?schema=public`

**Option B: Local PostgreSQL**
```env
DATABASE_URL="postgresql://postgres:your_password@localhost:5432/bagimdan?schema=public"
```

**Option C: Railway/Other Providers**
- Follow their documentation to get the PostgreSQL connection string
- Paste it as-is

---

### 🔑 NextAuth Configuration

**NEXTAUTH_SECRET** — Random encryption key for session tokens

**How to generate:**
```bash
# On Mac/Linux:
openssl rand -base64 32

# On Windows (PowerShell):
[Convert]::ToBase64String((1..32 | ForEach-Object { [byte](Get-Random -Maximum 256) }))
```

**Add to `.env`:**
```env
NEXTAUTH_SECRET="your-generated-secret-here"
```

**NEXTAUTH_URL** — Your application's base URL

```env
# Development
NEXTAUTH_URL="http://localhost:3000"

# Production
NEXTAUTH_URL="https://your-domain.com"
```

---

### 🖼️ Cloudinary (Image Uploads)

Used for uploading and storing farm/product images.

**Step 1: Create Cloudinary Account**
1. Go to [cloudinary.com](https://cloudinary.com) and sign up
2. Go to **Dashboard** (top right)
3. Copy your **Cloud Name** and **API Key**

**Step 2: Generate API Secret**
1. In Dashboard, go to **Settings → API Keys**
2. Copy your **API Secret** (keep this private!)

**Step 3: Add to `.env`**
```env
CLOUDINARY_CLOUD_NAME="your_cloud_name"
CLOUDINARY_API_KEY="your_api_key"
CLOUDINARY_API_SECRET="your_api_secret"
```

---

### 💳 Stripe (Payment Processing)

Used for checkout and payment collection.

**Step 1: Create Stripe Account**
1. Go to [stripe.com](https://stripe.com) and sign up
2. Go to **Developers → API Keys** (left sidebar)

**Step 2: Get Keys**
- **Secret Key** (starts with `sk_test_`) — Keep private!
- **Publishable Key** (starts with `pk_test_`)
- **Webhook Signing Secret** (see Step 3)

**Step 3: Webhook Secret (for production webhooks)**
1. Go to **Developers → Webhooks**
2. Add endpoint: `https://your-domain.com/api/webhooks/stripe`
3. Copy the **Signing Secret** (starts with `whsec_`)

**Step 4: Add to `.env`**
```env
# Get from Developers → API Keys
STRIPE_SECRET_KEY="sk_test_your_secret_key"
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_test_your_publishable_key"

# Get from Developers → Webhooks (only needed in production)
STRIPE_WEBHOOK_SECRET="whsec_your_webhook_secret"
```

**Testing with Stripe:**
- Use test card: `4242 4242 4242 4242`
- Use any future expiry date (e.g., 12/25)
- Use any CVC (e.g., 123)

---

### 📧 Resend (Email Service)

Used for sending transactional emails (confirmations, password resets, etc.)

**Step 1: Create Resend Account**
1. Go to [resend.com](https://resend.com) and sign up
2. Verify your email

**Step 2: Create API Key**
1. Go to **API Keys**
2. Click **Create API Key**
3. Copy the key (starts with `re_`)

**Step 3: Add to `.env`**
```env
RESEND_API_KEY="re_your_api_key"
```

**Note:** Free tier includes sending from `*@resend.dev` — configure your domain later for production emails.

---

## 📋 Complete `.env` Template

```env
# ========== DATABASE ==========
DATABASE_URL="postgresql://user:password@host:5432/bagimdan?schema=public"

# ========== AUTHENTICATION ==========
NEXTAUTH_SECRET="generated-secret-here"
NEXTAUTH_URL="http://localhost:3000"

# ========== IMAGE UPLOADS (Cloudinary) ==========
CLOUDINARY_CLOUD_NAME="your_cloud_name"
CLOUDINARY_API_KEY="your_api_key"
CLOUDINARY_API_SECRET="your_api_secret"

# ========== PAYMENTS (Stripe) ==========
STRIPE_SECRET_KEY="sk_test_..."
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_test_..."
STRIPE_WEBHOOK_SECRET="whsec_..."

# ========== EMAIL (Resend) ==========
RESEND_API_KEY="re_..."

# ========== OPTIONAL ==========
NODE_ENV="development"  # development | production
```

---

## 🔄 Environment-Specific Setup

### Development
```env
NEXTAUTH_URL="http://localhost:3000"
NODE_ENV="development"

# Use Stripe test keys (starts with sk_test_, pk_test_)
# Use Resend free tier (will send from @resend.dev)
```

### Production
```env
NEXTAUTH_URL="https://your-domain.com"
NODE_ENV="production"

# Use Stripe live keys (starts with sk_live_, pk_live_)
# Update Resend to use your domain
# Enable webhooks for Stripe
```

---

## ✅ Verification Checklist

After setting up all variables:

```bash
# Test database connection
npm run db:migrate

# Test image upload
npm run dev
# Navigate to farmer profile and try uploading an image

# Test authentication
# Visit http://localhost:3000/register and sign up

# Test payments (if implementing checkout)
# Use Stripe test card: 4242 4242 4242 4242
```

---

## 🔒 Security Best Practices

1. **Never commit `.env` to Git**
   ```bash
   # .env is already in .gitignore
   ```

2. **Rotate secrets regularly**
   - Regenerate `NEXTAUTH_SECRET` every 3 months
   - Rotate API keys if compromised

3. **Use strong values**
   - `NEXTAUTH_SECRET` should be 32+ random characters
   - Store in secure password manager

4. **Restrict access**
   - Only share `.env` with team members who need it
   - Use environment variable management tools (GitHub Secrets, Vercel, etc.)

5. **Monitor usage**
   - Check Cloudinary bandwidth usage regularly
   - Monitor Stripe transaction limits
   - Check Resend email quota

---

## 🆘 Troubleshooting

### "Database connection failed"
- Check `DATABASE_URL` is correct (test with `psql` command)
- Verify PostgreSQL is running (for local setup)
- Check firewall/network connectivity to hosted database

### "Cloudinary upload fails"
- Verify `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` are correct
- Check API Secret hasn't expired (regenerate if needed)
- Ensure folder permissions allow uploads

### "Stripe payment fails"
- Use test keys in development (`sk_test_`, `pk_test_`)
- Use live keys in production (`sk_live_`, `pk_live_`)
- Webhook secret only needed if handling webhooks

### "Email not sending"
- Check `RESEND_API_KEY` is valid
- Ensure sender email matches Resend configuration
- Check email recipient is not in spam filter

---

## 📚 References

- [Supabase Docs](https://supabase.io/docs)
- [Cloudinary Docs](https://cloudinary.com/documentation)
- [Stripe Docs](https://stripe.com/docs)
- [Resend Docs](https://resend.com/docs)
- [NextAuth.js Docs](https://next-auth.js.org)
