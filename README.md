# 🌾 Bagimdan - Farm to Table E-Commerce Platform

A modern farmer-to-buyer e-commerce platform built with Next.js, TypeScript, PostgreSQL, and Stripe payments.

## 📋 Table of Contents
- [Project Setup](#project-setup)
- [Folder Structure](#folder-structure)
- [Environment Variables](#environment-variables)
- [Development](#development)
- [Database](#database)

---

## 🚀 Project Setup

### Prerequisites
- Node.js 18+ and npm
- PostgreSQL database (Supabase recommended)
- Git

### Installation

1. **Clone the repository:**
```bash
git clone https://github.com/Tritone1/Bagimdan.git
cd Bagimdan
```

2. **Install dependencies:**
```bash
npm install
```

3. **Setup environment variables:**
```bash
# Copy example to .env
cp .env.example .env

# Edit .env with your credentials
nano .env
```

4. **Setup database:**
```bash
# Create tables and run migrations
npm run db:migrate

# (Optional) Seed sample data
npm run db:seed
```

5. **Start development server:**
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 📁 Folder Structure

```
src/
├── app/
│   ├── (auth)/              # Authentication routes
│   │   ├── login/           # Login page
│   │   └── register/        # Registration (choose role)
│   │
│   ├── (buyer)/             # Buyer features
│   │   ├── marketplace/     # Browse products
│   │   ├── product/[id]/    # Product details
│   │   ├── cart/            # Shopping cart
│   │   ├── checkout/        # Payment checkout
│   │   └── orders/          # Order history
│   │
│   ├── (farmer)/            # Farmer features
│   │   ├── dashboard/       # Analytics & overview
│   │   ├── products/        # Manage products
│   │   ├── orders/          # Manage orders
│   │   └── profile/         # Farm profile
│   │
│   ├── (admin)/             # Admin features
│   │   ├── dashboard/       # Admin dashboard
│   │   ├── categories/      # Manage categories
│   │   └── farmers/         # Manage farmers
│   │
│   ├── api/                 # API routes
│   │   ├── auth/            # NextAuth routes
│   │   ├── admin/           # Admin endpoints
│   │   ├── farmer/          # Farmer endpoints
│   │   ├── products/        # Product endpoints
│   │   ├── checkout/        # Checkout flow
│   │   └── webhooks/        # Stripe webhooks
│   │
│   ├── layout.tsx           # Root layout
│   ├── page.tsx             # Home page
│   └── globals.css          # Global styles
│
├── components/
│   ├── ui/                  # shadcn/ui components
│   │   └── button.tsx
│   ├── shared/              # Shared components
│   │   ├── Navbar.tsx
│   │   ├── Footer.tsx
│   │   ├── ProductCard.tsx
│   │   └── ImageUpload.tsx
│   ├── farmer/              # Farmer-specific components
│   │   ├── FarmerDashboard.tsx
│   │   ├── ProductForm.tsx
│   │   └── StatsCard.tsx
│   └── buyer/               # Buyer-specific components
│       ├── CartDrawer.tsx
│       ├── CheckoutForm.tsx
│       └── ReviewForm.tsx
│
├── lib/                     # Utility functions & configs
│   ├── prisma.ts           # Prisma client singleton
│   ├── auth.ts             # NextAuth configuration
│   ├── cloudinary.ts       # Image upload helper
│   ├── stripe.ts           # Stripe client
│   ├── email.ts            # Email service (Resend)
│   └── utils.ts            # General utilities
│
├── types/
│   └── index.ts            # Shared TypeScript types
│
├── hooks/                  # Custom React hooks
├── middleware.ts           # Next.js middleware
└── generated/
    └── prisma/            # Auto-generated Prisma types

prisma/
├── schema.prisma          # Database schema
├── seed.ts               # Seed script
└── migrations/           # Database migrations
```

---

## 🔐 Environment Variables

Create a `.env` file in the root directory with the following variables:

### Database
```env
DATABASE_URL="postgresql://user:password@host:5432/bagimdan?schema=public"
```

### Authentication (NextAuth)
```env
NEXTAUTH_SECRET="your-secret-here"  # Generate with: openssl rand -base64 32
NEXTAUTH_URL="http://localhost:3000"  # Change to your production URL
```

### Image Storage (Cloudinary)
```env
CLOUDINARY_CLOUD_NAME="your-cloud-name"
CLOUDINARY_API_KEY="your-api-key"
CLOUDINARY_API_SECRET="your-api-secret"
```

### Payments (Stripe)
```env
STRIPE_SECRET_KEY="sk_test_..."
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_test_..."
STRIPE_WEBHOOK_SECRET="whsec_..."
```

### Email (Resend)
```env
RESEND_API_KEY="re_..."
```

**⚠️ Security Note:** Never commit `.env` to version control. Use `.env.example` to document required variables.

---

## 🛠️ Development

### Available Scripts

```bash
# Start development server
npm run dev

# Build for production
npm build
npm start

# Lint code
npm run lint

# Database management
npm run db:migrate      # Create migration
npm run db:push        # Sync schema to DB
npm run db:seed        # Populate with sample data
npm run db:studio      # Open Prisma Studio GUI
```

### Tech Stack

- **Frontend:** React 19, Next.js 16, TypeScript, TailwindCSS
- **Backend:** Next.js API Routes, NextAuth.js
- **Database:** PostgreSQL, Prisma ORM
- **Payments:** Stripe
- **Images:** Cloudinary
- **Email:** Resend
- **UI Components:** shadcn/ui

---

## 🗄️ Database

### Setup Instructions
See [DATABASE_SETUP.md](./DATABASE_SETUP.md) for detailed database setup guide.

### Test Credentials (after seeding)
| Role   | Email              | Password    |
|--------|-------------------|-------------|
| Admin  | admin@bagimdan.com | admin123    |
| Farmer | john@farm.com      | farmer123   |
| Buyer  | jane@buyer.com     | buyer123    |

---

## 📚 Learn More

- [Next.js Documentation](https://nextjs.org/docs)
- [Prisma Documentation](https://www.prisma.io/docs)
- [NextAuth.js](https://next-auth.js.org)
- [Stripe Documentation](https://stripe.com/docs)
- [TailwindCSS](https://tailwindcss.com)

---

## 📝 License

This project is private and proprietary to Bagimdan.
