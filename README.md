# 🌾 Bagimdan - Azerbaijan Farmers Marketplace

**Connect farmers directly with buyers. No middlemen, fair prices, fresh produce.**

![Status](https://img.shields.io/badge/status-production--ready-brightgreen)
![License](https://img.shields.io/badge/license-MIT-blue)
![Platform](https://img.shields.io/badge/platform-Docker-blue)

---

## 📋 Quick Links

- 🚀 **Quick Start**: [QUICKSTART.md](QUICKSTART.md) - Get running in 3 minutes
- 🔧 **Setup Guide**: [SETUP.md](SETUP.md) - Detailed setup for all options
- 🐳 **Docker Info**: [DOCKER.md](DOCKER.md) - Complete Docker documentation
- 📦 **Deployment**: [DEPLOYMENT.md](DEPLOYMENT.md) - Deploy to Railway

---

## ⚡ TL;DR - Start Now

```bash
# Install Docker first: https://www.docker.com/get-started

cd Bagimdan
docker-compose up -d

# Wait 1 minute, then open:
# Frontend:  http://localhost:3000
# Backend:   http://localhost:5000
# Database:  http://localhost:5050
```

Test account: `farmer@bagimdan.az` / `Farmer@bagimdan1`

See [QUICKSTART.md](QUICKSTART.md) for more details.

---

## 🎯 Features

### For Farmers
- 👤 Farm profile creation & management
- 📦 Product listings with pricing & inventory
- 📊 Analytics dashboard
- 💰 Direct payments (no commission)
- ⭐ Farmer ratings & reviews
- 📍 Farm location & pickup details

### For Buyers
- 🔍 Product discovery & search
- 🛒 Shopping cart & checkout
- 💳 Secure Stripe payments
- ❤️ Wishlist
- 📦 Order tracking
- 🔔 Notifications
- ⭐ Product reviews

### Platform Features
- 🌐 Bilingual: English & Azerbaijani
- 🤖 AI-powered chat assistant
- 📧 Email notifications
- 💾 Database backups
- 🔐 Secure authentication (JWT)
- 📊 Admin & farmer dashboards
- 🛡️ CORS & security headers
- ⚡ Rate limiting

---

## 💻 Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 19 / Next.js 14 + TypeScript + Tailwind CSS |
| **Backend** | Node.js + Express.js + PostgreSQL 17 |
| **Database** | PostgreSQL (Local or Cloud) |
| **Payment** | Stripe API |
| **AI** | Google Gemini |
| **Deployment** | Docker + Railway + Vercel |
| **CI/CD** | GitHub Actions |

---

## 📁 Project Structure

```
Bagimdan/
├── frontend-nextjs/              # React/Next.js web app
│   ├── app/                      # App router pages
│   ├── components/               # Reusable components
│   ├── context/                  # State management
│   └── lib/                      # Utilities
├── backend/                      # Express.js API
│   ├── routes/                   # API endpoints
│   ├── config/                   # Database connection
│   ├── middleware/               # Auth, file upload
│   └── public/uploads/           # Uploaded files
├── database/                     # PostgreSQL scripts
│   ├── schema.sql               # Table definitions
│   ├── seed.js                  # Sample data
│   └── migrate.js               # Migrations
├── .github/workflows/            # GitHub Actions CI/CD
├── docker-compose.yml            # Multi-service orchestration
├── QUICKSTART.md                 # 3-minute quick start
├── SETUP.md                      # Detailed setup guide
├── DEPLOYMENT.md                 # Production deployment
└── DOCKER.md                     # Docker documentation
```

---

## 🚀 Getting Started

### Option 1: Docker (Recommended)
Fastest way to run everything:

```bash
docker-compose up -d
```

See [QUICKSTART.md](QUICKSTART.md)

### Option 2: Local Node + PostgreSQL
Manual setup for development:

```bash
# Backend
cd backend
npm install
npm run dev

# Frontend (new terminal)
cd frontend-nextjs
npm install
npm run dev
```

See [SETUP.md](SETUP.md) for complete instructions

### Option 3: Production Deployment
Deploy to Railway cloud:

See [DEPLOYMENT.md](DEPLOYMENT.md)

---

## 🧪 Default Test Accounts

After running `docker-compose up -d`, login with:

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@bagimdan.az | Admin@bagimdan1 |
| Farmer | farmer@bagimdan.az | Farmer@bagimdan1 |
| Buyer | buyer@bagimdan.az | Buyer@bagimdan1 |

---

## 📊 Database Tables

- **users** - User accounts (farmers, buyers, admins)
- **farmer_profiles** - Extended farmer information
- **products** - Product listings
- **categories** - Product categories
- **product_reviews** - Ratings & reviews
- **orders** - Purchase orders
- **cart** - Shopping carts
- **wishlist** - Saved products
- **notifications** - User notifications
- **subscriptions** - Farm box subscriptions
- And more...

See `database/schema.sql` for full schema.

---

## 🔌 API Endpoints

Base URL: `http://localhost:5000`

### Health Check
```bash
GET /health
```

### Authentication
```bash
POST /api/auth/register
POST /api/auth/login
POST /api/auth/refresh
POST /api/auth/logout
```

### Products
```bash
GET /api/products
GET /api/products/:id
POST /api/products (farmer)
PUT /api/products/:id (farmer)
```

### Orders
```bash
POST /api/orders
GET /api/orders
GET /api/orders/:id
```

### Farmers
```bash
GET /api/farmer/profile
PUT /api/farmer/profile
GET /api/farmer/products
GET /api/farmer/orders
GET /api/farmer/analytics
```

See `backend/routes/` for all endpoints.

---

## 🐳 Docker Commands

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down

# Stop and remove all data
docker-compose down -v

# Rebuild images
docker-compose build --no-cache

# View running services
docker-compose ps
```

Full Docker guide: [DOCKER.md](DOCKER.md)

---

## 🔧 Development

### Backend Development
```bash
cd backend
npm install
npm run dev
```
- Hot reload with nodemon
- Runs on http://localhost:5000
- Database: PostgreSQL

### Frontend Development
```bash
cd frontend-nextjs
npm install
npm run dev
```
- Hot reload with Next.js
- Runs on http://localhost:3000
- API calls to http://localhost:5000

### Build Production
```bash
# Backend
cd backend
npm run build

# Frontend
cd frontend-nextjs
npm run build
```

---

## 🚀 Deployment

### Quick Deploy to Railway
```bash
npm install -g @railway/cli
railway login
railway init
railway deploy
```

Full deployment guide: [DEPLOYMENT.md](DEPLOYMENT.md)

### Environment Variables
Copy `.env.example` to `.env` and fill in:
- Database URL
- JWT secrets
- Stripe keys
- Email credentials
- Google Gemini API key

See [DEPLOYMENT.md](DEPLOYMENT.md) for production values.

---

## 🧪 Testing

### API Testing
```bash
# Health check
curl http://localhost:5000/health

# Get categories
curl http://localhost:5000/api/categories

# Get products
curl http://localhost:5000/api/products
```

### Frontend Testing
- Open http://localhost:3000
- Try language toggle (EN/AZ)
- Browse products
- Test search
- Check farmer profiles

---

## 📈 Performance

- **Frontend**: Next.js optimizations, ISR, Image optimization
- **Backend**: Connection pooling, rate limiting, compression
- **Database**: Indexes on foreign keys, pagination
- **Caching**: Browser caching, API response headers

---

## 🔐 Security

- ✅ JWT authentication
- ✅ Password hashing (bcrypt)
- ✅ CORS protection
- ✅ Rate limiting
- ✅ Helmet.js security headers
- ✅ Input validation & sanitization
- ✅ SQL injection prevention (parameterized queries)
- ✅ HTTPS in production

---

## 📞 Support

### Documentation
- [QUICKSTART.md](QUICKSTART.md) - Quick start guide
- [SETUP.md](SETUP.md) - Detailed setup instructions
- [DOCKER.md](DOCKER.md) - Docker documentation
- [DEPLOYMENT.md](DEPLOYMENT.md) - Production deployment

### Need Help?
1. Check relevant documentation file above
2. Check logs: `docker-compose logs -f`
3. Review error messages carefully
4. Check troubleshooting sections in docs

---

## 📝 License

This project is licensed under the MIT License.

---

## 🌾 About

Bagimdan ("From My Garden" in Azerbaijani) is a farmers marketplace connecting local farmers directly with buyers, eliminating middlemen and ensuring fair prices for fresh produce across Azerbaijan.

---

## 🎯 Roadmap

- ✅ Core marketplace features
- ✅ Payment processing
- ✅ Order management
- ✅ Admin dashboard
- 📅 Mobile app (React Native)
- 📅 Video calls (farmer-buyer)
- 📅 Supply chain tracking
- 📅 Organic certification verification

---

## 🤝 Contributing

Contributions welcome! Please:
1. Fork the repository
2. Create a feature branch
3. Commit changes
4. Push to branch
5. Open a Pull Request

---

**Status: Production Ready** ✅

Start building with Bagimdan today! 🚀

See [QUICKSTART.md](QUICKSTART.md) to get started in 3 minutes.

### Environment Variables

**Backend** — copy `backend/.env.example` to `backend/.env` and fill in values.

**Frontend** — copy `frontend-nextjs/.env.local.example` to `frontend-nextjs/.env.local` and fill in values.

### Database Setup

```bash
# Run schema migration
cd database
node migrate.js

# Seed sample data
node seed.js
```

### Running Locally

```bash
# Terminal 1 — Backend
cd backend
npm run dev

# Terminal 2 — Frontend
cd frontend-nextjs
npm run dev
```

- Backend: http://localhost:5000
- Frontend: http://localhost:3000

## Deployment

### Railway (Backend + Database)
1. Create a Railway project
2. Add PostgreSQL plugin
3. Deploy the `backend/` folder
4. Set environment variables in Railway dashboard
5. Run the schema migration

### Vercel (Frontend)
1. Connect GitHub repo to Vercel
2. Set root directory to `frontend-nextjs/`
3. Set environment variables in Vercel dashboard
4. Deploy

## Project Structure

```
Bagimdan/
├── backend/           # Express.js API
├── database/          # SQL schema, migrations, seeds
├── frontend-nextjs/   # Next.js application
└── docker-compose.yml # Local development
```

## License

MIT
