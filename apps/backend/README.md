# Bagimdan Backend (NestJS)

Clean, scalable backend API built with NestJS, Prisma, and PostgreSQL.

## Project Structure

```
src/
  common/
    auth/           # JWT strategy & role guards
    decorators/     # Custom decorators
    prisma/         # Database service
  modules/
    auth/          # Authentication (register, login)
    products/      # Product queries & reviews
    orders/        # Order history
    farmers/       # Farmer operations
    admin/         # Admin operations
    checkout/      # Stripe checkout & webhooks
```

## Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Environment Variables

Copy `.env.example` to `.env` and configure:

```bash
cp .env.example .env
```

Set your database URL and Stripe keys.

### 3. Run Migrations

```bash
npx prisma migrate deploy
```

### 4. Start Development Server

```bash
npm run start:dev
```

Server runs on `http://localhost:3001`

## Key Features

- **Authentication**: JWT-based with role-based access control (ADMIN, FARMER, BUYER)
- **Validation**: Class-validator decorators on all DTOs
- **Modules**: Clean separation by feature
- **Database**: Prisma ORM with PostgreSQL
- **Stripe**: Payment processing & webhooks
- **Guards**: Custom auth guards and role-based guards

## API Endpoints

### Auth
- `POST /auth/register` - Register new user
- `POST /auth/login` - Login with credentials

### Products
- `GET /products` - List all products (paginated, searchable)
- `GET /products/:id` - Get product details with reviews
- `POST /products/:id/reviews` - Create product review (auth required)

### Orders
- `GET /orders` - Get user's orders (auth required)
- `GET /orders/:id` - Get order details (auth required)

### Farmer
- `GET /farmer/farm` - Get farm profile
- `PUT /farmer/farm` - Update farm profile
- `GET /farmer/products` - Get farmer's products
- `POST /farmer/products` - Create product
- `PUT /farmer/products/:id` - Update product
- `DELETE /farmer/products/:id` - Delete product
- `GET /farmer/orders` - Get farmer's orders
- `PUT /farmer/orders/:id` - Update order status
- `GET /farmer/stats` - Get farmer statistics

### Admin
- `GET /admin/categories` - List all categories
- `POST /admin/categories` - Create category
- `PUT /admin/categories/:id` - Update category
- `DELETE /admin/categories/:id` - Delete category
- `GET /admin/farmers` - List all farmers
- `PUT /admin/farmers/:id` - Approve/reject farmer

### Checkout
- `POST /checkout/session` - Create Stripe checkout session (auth required)
- `POST /checkout/webhook` - Stripe webhook handler

## Testing

```bash
npm run test           # Run tests
npm run test:watch    # Watch mode
npm run test:cov      # Coverage
```

## Building

```bash
npm run build          # Build for production
npm run start:prod     # Run production build
```

## Technologies

- **NestJS** - Progressive Node.js framework
- **TypeScript** - Type-safe development
- **Prisma** - ORM for database
- **PostgreSQL** - Database
- **Passport** - Authentication
- **JWT** - Token-based auth
- **Stripe** - Payment processing
- **Class Validator** - DTO validation

## Notes

- All endpoints except auth require JWT authentication
- Role-based access control on protected routes
- Prisma schema is shared with frontend
- Use `npm run start:dev` for development with hot reload
