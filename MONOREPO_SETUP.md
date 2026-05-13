# Bagimdan - Farm-to-Table E-Commerce Platform

Monorepo with separated frontend and backend applications.

## Architecture

```
Bagimdan/
├── apps/
│   ├── frontend/    (Next.js - React frontend)
│   └── backend/     (NestJS - REST API)
├── prisma/          (Shared database schema)
└── package.json     (Root workspace)
```

## Quick Start

### 1. Install Dependencies

**Root level:**
```bash
npm install
```

**Backend:**
```bash
cd apps/backend
npm install
```

**Frontend:**
```bash
cd apps/frontend
npm install
```

### 2. Setup Environment Variables

**Backend** (`apps/backend/.env`):
```bash
cp apps/backend/.env.example apps/backend/.env
```

Edit with your:
- PostgreSQL connection string
- JWT secret
- Stripe API keys
- Frontend URL

**Frontend** (`apps/frontend/.env.local`):
```bash
NEXT_PUBLIC_API_URL=http://localhost:3001
```

### 3. Database Setup

From root or `apps/backend`:
```bash
npx prisma migrate deploy    # Apply migrations
npm run db:seed              # (if in frontend root)
```

### 4. Run Both Apps

**Terminal 1 - Backend:**
```bash
cd apps/backend
npm run start:dev
```
Runs on `http://localhost:3001`

**Terminal 2 - Frontend:**
```bash
cd apps/frontend
npm run dev
```
Runs on `http://localhost:3000`

## Development Workflow

### Frontend Changes
- React components stay in `apps/frontend/src/components`
- Pages in `apps/frontend/src/app`
- Fetch from `http://localhost:3001/api/*` (backend)

### Backend Changes
- Controllers in `apps/backend/src/modules/*/`
- Services handle business logic
- Auto-reload on save with `npm run start:dev`

### Database Changes
1. Update `prisma/schema.prisma`
2. Create migration: `npx prisma migrate dev --name migration_name`
3. Update types: `npx prisma generate`

## Project Structure Details

### Backend (`apps/backend/src`)
```
modules/
  ├── auth/       # Registration, login, JWT
  ├── products/   # Product list, details, reviews
  ├── orders/     # User orders
  ├── farmers/    # Farmer dashboard & operations
  ├── admin/      # Categories, farmer approvals
  └── checkout/   # Stripe integration
common/
  ├── auth/       # JWT strategy, role guards
  ├── decorators/ # @CurrentUser, @Roles
  └── prisma/     # Database service
```

### Frontend (`apps/frontend/src`)
```
app/
  ├── (auth)/     # Login, register
  ├── (buyer)/    # Marketplace, cart, orders
  ├── (farmer)/   # Dashboard, products, orders
  └── (admin)/    # Categories, farmers
components/
  ├── shared/     # Navbar, Footer, ProductCard
  ├── buyer/
  ├── farmer/
  └── ui/         # Base UI components
lib/
  ├── auth.ts     # NextAuth config
  ├── prisma.ts   # Database client
  └── utils.ts    # Helpers
```

## Running Tests

### Backend
```bash
cd apps/backend
npm run test         # Run tests
npm run test:watch   # Watch mode
npm run test:cov     # Coverage report
```

### Frontend
```bash
cd apps/frontend
npm run test
npm run test:e2e
```

## Building for Production

### Backend
```bash
cd apps/backend
npm run build
npm run start:prod   # Runs on configured PORT
```

### Frontend
```bash
cd apps/frontend
npm run build
npm run start        # Runs on port 3000
```

## API Documentation

See `apps/backend/README.md` for full API endpoint list.

Key routes:
- **Auth**: `/auth/register`, `/auth/login`
- **Products**: `/products`, `/products/:id`
- **Farmer**: `/farmer/*` (protected)
- **Admin**: `/admin/*` (protected)

## Tech Stack

| Layer | Technology |
|-------|------------|
| **Frontend** | Next.js 16, React 19, TailwindCSS, Zustand |
| **Backend** | NestJS, Passport, JWT |
| **Database** | PostgreSQL, Prisma ORM |
| **Auth** | NextAuth v5 (frontend), JWT (backend) |
| **Payments** | Stripe |
| **Validation** | Zod (frontend), Class-validator (backend) |

## Deployment

### Backend (NestJS)
- Vercel: `vercel --cwd=apps/backend`
- Heroku: `git push heroku main`
- Any Node.js host: `npm run build && npm run start:prod`

### Frontend (Next.js)
- Vercel: `vercel --cwd=apps/frontend` (or auto-deploy)
- Netlify: Configure build command as `npm run build`
- Any Node.js host: `npm run build && npm start`

## Troubleshooting

### Backend won't start
```bash
cd apps/backend
npm install
npx prisma generate
npm run start:dev
```

### Frontend can't reach backend
- Check backend is running on `:3001`
- Verify `NEXT_PUBLIC_API_URL` in `.env.local`
- CORS is enabled for `FRONTEND_URL`

### Database connection fails
- Verify `DATABASE_URL` in `.env`
- Ensure PostgreSQL is running
- Check credentials in connection string

## Contributing

1. Create a feature branch: `git checkout -b feature/my-feature`
2. Make changes to frontend, backend, or both
3. Test locally: `npm run start:dev` (backend) + `npm run dev` (frontend)
4. Commit: `git commit -m "feat: describe changes"`
5. Push and create PR

## License

MIT
