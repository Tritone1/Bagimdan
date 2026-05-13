# 📁 Project Structure Guide

A comprehensive guide to the Bagimdan project's folder organization and file structure.

---

## Directory Overview

```
Bagimdan/
├── src/                           # Main application source code
├── prisma/                        # Database schema & migrations
├── public/                        # Static assets
├── .env.example                   # Environment variables template
├── .env                          # Environment variables (git ignored)
├── package.json                  # Dependencies & scripts
├── tsconfig.json                 # TypeScript configuration
├── next.config.ts               # Next.js configuration
├── tailwind.config.ts           # Tailwind CSS configuration
├── eslint.config.mjs            # ESLint configuration
├── postcss.config.mjs           # PostCSS configuration
├── README.md                    # Project overview
├── DATABASE_SETUP.md            # Database setup guide
├── ENVIRONMENT_SETUP.md         # Environment variables guide
└── prisma.config.ts            # Prisma configuration
```

---

## 🔵 `/src` Directory

The main application source code, using Next.js App Router structure.

### `/src/app` — Pages & API Routes

Next.js App Router directory containing all pages and API routes.

```
app/
├── (auth)/                      # Authentication pages (group route)
│   ├── login/
│   │   ├── page.tsx            # Login page
│   │   └── layout.tsx
│   └── register/
│       ├── page.tsx            # Registration page (role selection)
│       └── layout.tsx
│
├── (buyer)/                     # Buyer features (group route)
│   ├── marketplace/
│   │   ├── page.tsx            # Product browsing/listing
│   │   └── layout.tsx
│   ├── product/
│   │   └── [id]/               # Dynamic product detail page
│   │       └── page.tsx
│   ├── cart/
│   │   └── page.tsx            # Shopping cart
│   ├── checkout/
│   │   └── page.tsx            # Checkout/payment flow
│   └── orders/
│       ├── page.tsx            # Order history
│       └── [id]/
│           └── page.tsx        # Order detail
│
├── (farmer)/                    # Farmer features (group route)
│   ├── dashboard/
│   │   └── page.tsx            # Analytics & overview
│   ├── products/
│   │   ├── page.tsx            # Product list
│   │   └── [id]/
│   │       └── page.tsx        # Edit product
│   ├── orders/
│   │   ├── page.tsx            # Incoming orders
│   │   └── [id]/
│   │       └── page.tsx        # Order detail/fulfillment
│   └── profile/
│       └── page.tsx            # Farm profile settings
│
├── (admin)/                     # Admin features (group route)
│   ├── dashboard/
│   │   └── page.tsx            # Admin dashboard
│   ├── categories/
│   │   ├── page.tsx            # Manage categories
│   │   └── [id]/edit/
│   │       └── page.tsx
│   └── farmers/
│       ├── page.tsx            # Manage farmers
│       └── [id]/
│           └── page.tsx        # Farmer details/actions
│
├── api/                         # API route handlers
│   ├── auth/
│   │   ├── [...nextauth]/
│   │   │   └── route.ts        # NextAuth routes
│   │   └── register/
│   │       └── route.ts        # User registration endpoint
│   ├── admin/
│   │   ├── categories/
│   │   │   ├── route.ts        # GET/POST categories
│   │   │   └── [id]/route.ts   # PUT/DELETE category
│   │   └── farmers/
│   │       ├── route.ts        # GET farmers
│   │       └── [id]/route.ts   # GET/PUT farmer (approve/reject)
│   ├── farmer/
│   │   ├── farm/
│   │   │   └── route.ts        # GET/PUT farm profile
│   │   ├── products/
│   │   │   ├── route.ts        # POST product
│   │   │   └── [id]/route.ts   # PUT/DELETE product
│   │   ├── orders/
│   │   │   ├── route.ts        # GET farmer's orders
│   │   │   └── [id]/route.ts   # PUT order status
│   │   └── stats/
│   │       └── route.ts        # GET farm stats
│   ├── products/
│   │   ├── route.ts            # GET products (with filters)
│   │   └── [id]/route.ts       # GET product detail
│   ├── checkout/
│   │   └── route.ts            # POST create checkout session
│   └── webhooks/
│       └── stripe/
│           └── route.ts        # Stripe webhook handler
│
├── layout.tsx                   # Root layout (applies to all pages)
├── page.tsx                     # Home page (/)
├── globals.css                  # Global styles
└── middleware.ts               # Next.js middleware (auth checks, redirects)
```

**Key Concepts:**
- **(group) routes** — Parentheses like `(auth)` group pages without affecting URL
  - `/register` routes to `(auth)/register/page.tsx`
  - `/marketplace` routes to `(buyer)/marketplace/page.tsx`
- **[id]** — Dynamic segments
  - `/product/123` routes to `(buyer)/product/[id]/page.tsx`
- **api/** — All backend endpoints

---

### `/src/components` — React Components

Reusable React components, organized by feature/scope.

```
components/
├── ui/                          # Base UI components (shadcn/ui)
│   ├── button.tsx              # Button component
│   ├── card.tsx                # Card component
│   ├── input.tsx               # Input field
│   └── ... (other shadcn components)
│
├── shared/                      # Shared across all pages
│   ├── Navbar.tsx              # Top navigation bar
│   ├── Footer.tsx              # Footer
│   ├── ProductCard.tsx         # Reusable product card
│   ├── ImageUpload.tsx         # Image upload component
│   ├── LoadingSpinner.tsx      # Loading indicator
│   └── ErrorBoundary.tsx       # Error handling
│
├── farmer/                      # Farmer-specific components
│   ├── FarmerDashboard.tsx     # Main dashboard layout
│   ├── ProductForm.tsx         # Add/edit product form
│   ├── ProductList.tsx         # Products table/list
│   ├── OrderCard.tsx           # Order in list
│   ├── StatsCard.tsx           # Stat box (revenue, orders, etc)
│   └── ChartComponent.tsx      # Revenue/order charts
│
├── buyer/                       # Buyer-specific components
│   ├── ProductGrid.tsx         # Marketplace product grid
│   ├── FilterSidebar.tsx       # Product filters
│   ├── CartDrawer.tsx          # Shopping cart sidebar
│   ├── CartItem.tsx            # Item in cart
│   ├── CheckoutForm.tsx        # Checkout payment form
│   ├── ReviewForm.tsx          # Product review form
│   └── ReviewList.tsx          # Display reviews
│
└── admin/                       # Admin-specific components
    ├── AdminDashboard.tsx      # Main dashboard
    ├── CategoryManager.tsx     # Category CRUD
    ├── FarmerApproval.tsx      # Approve/reject farmers
    ├── StatsOverview.tsx       # Platform stats
    └── UserManagement.tsx      # User management
```

**Component Guidelines:**
- Keep components focused and single-responsibility
- Use TypeScript for type safety
- Export as named exports unless it's the main export
- Use `use client` directive at the top for client components
- Reuse shadcn/ui components instead of creating duplicates

---

### `/src/lib` — Utilities & Configuration

Helpers, utility functions, and external service configuration.

```
lib/
├── prisma.ts                    # Prisma Client singleton
│   └── Exports: prisma (PrismaClient instance)
│
├── auth.ts                      # NextAuth configuration
│   └── Exports: { auth, signIn, signOut, handlers }
│
├── cloudinary.ts               # Cloudinary image upload helper
│   └── Exports: uploadImage(), deleteImage()
│
├── stripe.ts                   # Stripe payment client
│   └── Exports: stripe (Stripe instance)
│
├── email.ts                    # Email service (Resend)
│   └── Exports: sendEmail()
│
└── utils.ts                    # General utility functions
    └── Exports: cn(), formatPrice(), formatDate(), etc.
```

**Purpose:**
- **Singleton pattern** — Database and API clients are created once and reused
- **Centralized config** — All external service setup in one place
- **Helper functions** — Reusable logic (formatting, validation, etc.)

---

### `/src/types` — TypeScript Types

Shared TypeScript type definitions.

```
types/
└── index.ts
    ├── User, Farm, Product, Order types
    ├── API request/response types
    ├── Form input types
    └── Custom extends (NextAuth types)
```

---

### `/src/hooks` — Custom React Hooks

Custom React hooks for reusable logic.

```
hooks/
├── useAuth.ts                  # Get current user session
├── useCart.ts                  # Shopping cart state management
├── useFetch.ts                 # Data fetching with loading/error states
├── useForm.ts                  # Form handling (if not using react-hook-form globally)
└── useLocalStorage.ts          # Browser localStorage management
```

---

### `/src/generated` — Auto-Generated Code

Automatically generated by Prisma (do NOT edit manually).

```
generated/
└── prisma/
    ├── client.ts               # Prisma Client
    ├── browser.ts              # Browser version
    ├── enums.ts               # Enums (Role, OrderStatus)
    ├── models.ts              # Model types
    └── models/
        ├── User.ts            # User type
        ├── Product.ts         # Product type
        └── ... (other models)
```

---

### `/src/middleware.ts` — Middleware

Next.js middleware for auth checks and redirects.

```typescript
// Examples:
// - Redirect unauthenticated users to /login
// - Redirect farmers to /farmer/dashboard
// - Check user role and enforce route access
```

---

## 🟡 `/prisma` Directory

Database schema, migrations, and seeding.

```
prisma/
├── schema.prisma               # Database schema definition
│   └── Models: User, Product, Order, Review, etc.
│
├── seed.ts                     # Seeding script
│   └── Creates: Admin user, sample categories, test data
│
├── migrations/
│   ├── 20260513195133_initial_schema/
│   │   └── migration.sql      # SQL migration file
│   └── ... (more migrations)
│
└── generated/                  # Auto-generated (same as src/generated)
    └── (Do NOT edit)
```

**Key Files:**
- **schema.prisma** — Define all database tables and relationships
- **seed.ts** — Run with `npm run db:seed`
- **migrations/** — Version history of schema changes

---

## 🟢 `/public` Directory

Static assets (images, icons, fonts).

```
public/
├── favicon.ico                 # Browser tab icon
├── images/
│   ├── hero.png               # Hero section image
│   ├── logo.png               # Logo
│   └── ... (other static images)
├── icons/
│   ├── facebook.svg           # Social icons
│   └── ... (other SVG icons)
└── ... (other static files)
```

---

## 📦 Configuration Files

| File | Purpose |
|------|---------|
| `package.json` | Dependencies, scripts, project metadata |
| `tsconfig.json` | TypeScript compiler options |
| `next.config.ts` | Next.js settings (images, domains, redirects) |
| `tailwind.config.ts` | Tailwind CSS theme customization |
| `eslint.config.mjs` | Code linting rules |
| `postcss.config.mjs` | CSS post-processing |
| `prisma.config.ts` | Prisma settings |
| `.env.example` | Template for `.env` (commit to Git) |
| `.env` | Actual secrets (do NOT commit) |
| `.gitignore` | Files to ignore in Git |

---

## 🔄 Data Flow Example

**When user browses products:**

1. **Page Renders** → `src/app/(buyer)/marketplace/page.tsx`
2. **Fetch Data** → `src/app/api/products/route.ts` (GET request)
3. **Database Query** → `src/lib/prisma.ts` → PostgreSQL
4. **Return Data** → API returns JSON
5. **Display** → `src/components/buyer/ProductGrid.tsx` renders products

---

## 📋 Adding New Features

### Add a new page:
1. Create folder in `src/app/(group)/feature/`
2. Add `page.tsx` and `layout.tsx`

### Add an API endpoint:
1. Create `src/app/api/feature/route.ts`
2. Export `GET()`, `POST()`, etc. functions

### Add a component:
1. Create `src/components/group/ComponentName.tsx`
2. Use TypeScript and shadcn/ui patterns

### Add database model:
1. Add model to `prisma/schema.prisma`
2. Run `npm run db:migrate -- --name add_new_model`
3. Regenerated types in `src/generated/`

---

## 🎯 Best Practices

1. **Keep it organized** — Follow the folder structure
2. **Use TypeScript** — Full type safety across the app
3. **Component reusability** — Extract common patterns to components
4. **API route organization** — Group by feature/domain
5. **Environment variables** — Never hardcode secrets
6. **Error handling** — Use try-catch and error boundaries
7. **Naming conventions** — PascalCase for components, camelCase for functions

---

## 🔗 Related Guides

- [ENVIRONMENT_SETUP.md](./ENVIRONMENT_SETUP.md) — Configure environment variables
- [DATABASE_SETUP.md](./DATABASE_SETUP.md) — Setup database
- [README.md](./README.md) — Quick start guide
