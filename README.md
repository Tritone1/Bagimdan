# Bağımdan

Bağımdan is an Azerbaijan-focused agricultural advertising platform. Verified
sellers publish farm-product listings and public contact details. Buyers browse
without creating an account and contact sellers directly.

The current release intentionally does not provide checkout, card payments,
orders, or product comparison.

## Applications

- `frontend-nextjs/` — Next.js web application with English, Azerbaijani, and
  Russian routes.
- `backend/` — Express API, seller authentication, admin moderation, secure
  image uploads, and Gemini product validation.
- `database/` — PostgreSQL 17 schema and idempotent migrations.
- `mobile-expo/` — retained for possible future work; not part of the web
  deployment.

## Local development

Requirements: Node.js 20+, PostgreSQL 17, and npm.

```powershell
cd backend
npm ci
npm run migrate
npm run dev
```

In a second terminal:

```powershell
cd frontend-nextjs
npm ci
npm run dev
```

Copy `backend/.env.example` to `backend/.env` and
`frontend-nextjs/.env.local.example` to `frontend-nextjs/.env.local`, then
provide the required local values. Real `.env` files are ignored by Git.

## Administrator account

There are no committed or universal administrator credentials. Create the
initial administrator securely:

```powershell
$env:ADMIN_EMAIL='your-admin-email@example.com'
$env:ADMIN_PASSWORD='use-a-unique-strong-password'
$env:ADMIN_FIRST_NAME='Your name'
$env:ADMIN_LAST_NAME='Administrator'
npm --prefix backend run admin:bootstrap
```

The password must contain at least 12 characters, uppercase and lowercase
letters, a number, and a symbol. Sign in through `/en/login`, `/az/login`, or
`/ru/login`; administrators are redirected to the admin dashboard.

For local development only, the script can generate a temporary password:

```powershell
$env:ADMIN_EMAIL='your-admin-email@example.com'
npm --prefix backend run admin:bootstrap -- --generate-password
```

Change a generated password immediately from **My Profile**.

## Verification

```powershell
npm --prefix frontend-nextjs run lint
npm --prefix frontend-nextjs run build
npm --prefix backend run test:uploads
npm --prefix backend run test:session-cookie
npm --prefix backend run test:auth-moderation
npm --prefix backend run test:listings
```

## Railway deployment (recommended for the first release)

The repository contains separate Railway deployment configurations:

- `/backend/railway.json` for the Express API and database migrations;
- `/frontend-nextjs/railway.json` for the Next.js web service.

Create one Railway project containing four resources:

1. A PostgreSQL service named `Postgres`.
2. A Bucket named `bagimdan-images`.
3. A GitHub service named `bagimdan-api`.
4. A second service from the same repository named `bagimdan-web`.

Do not set a Root Directory for either GitHub service. Set **Config File Path**
instead:

- API: `/backend/railway.json`
- Web: `/frontend-nextjs/railway.json`

Set `PORT=5000` on `bagimdan-api`, generate a public domain only for
`bagimdan-web`, and set these API variables:

```dotenv
NODE_ENV=production
PORT=5000
COMMERCE_ENABLED=false
DATABASE_URL=${{Postgres.DATABASE_URL}}
DB_POOL_MAX=20
FRONTEND_URL=https://${{bagimdan-web.RAILWAY_PUBLIC_DOMAIN}}
JWT_SECRET=generate-a-unique-random-value-of-at-least-32-characters
JWT_REFRESH_SECRET=generate-a-different-random-value-of-at-least-32-characters
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=30d
REFRESH_COOKIE_SAME_SITE=lax
REFRESH_COOKIE_SECURE=true
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-gmail-app-password
EMAIL_FROM=Bağımdan <your-email@gmail.com>
GEMINI_API_KEY=your-gemini-api-key
GEMINI_MODERATION_MODEL=gemini-3.6-flash
ADMIN_EMAIL=your-admin-email@example.com
ADMIN_PASSWORD=your-unique-production-admin-password
ADMIN_FIRST_NAME=Your-name
ADMIN_LAST_NAME=Administrator
STORAGE_DRIVER=s3
MAX_FILE_SIZE=10485760
MAX_IMAGE_PIXELS=40000000
MAX_IMAGE_DIMENSION=2400
```

In the Bucket credentials panel, use **Add to service / Auto-inject** to add
the S3 credentials to `bagimdan-api`. The API expects `AWS_ENDPOINT_URL`,
`AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_S3_BUCKET_NAME`,
`AWS_DEFAULT_REGION`, and `AWS_S3_URL_STYLE`.

Set these variables on `bagimdan-web`:

```dotenv
NODE_ENV=production
PORT=3000
API_BACKEND_URL=http://${{bagimdan-api.RAILWAY_PRIVATE_DOMAIN}}:${{bagimdan-api.PORT}}
```

Leave `NEXT_PUBLIC_API_URL` unset. The browser uses same-origin `/api` and
`/uploads` URLs, while Next.js reaches the API over Railway's private network.

The API pre-deploy step applies all PostgreSQL migrations and idempotently
creates the administrator. It will refuse deployment if a required production
secret, SMTP setting, Gemini key, or Bucket credential is missing.

### Capacity note

Ten thousand registered sellers is not itself a sizing guarantee. Traffic,
listing count, images per listing, image size, search volume, and moderation
frequency determine capacity. Railway Hobby is suitable for a controlled
launch, not an assumed 10,000 simultaneously active sellers. Use the Bucket
instead of a 5 GB volume, enable database and Bucket backups, set usage alerts,
load-test realistic traffic, and move to Railway Pro before a large public
launch. At that stage, add connection pooling, monitoring, caching, and
multiple stateless API replicas.

## Render deployment (alternative)

The root `render.yaml` provisions:

- a Next.js web service;
- an Express API service;
- PostgreSQL 17;
- a persistent disk for uploaded seller and product images;
- automatic database migrations;
- one-time secure administrator creation;
- generated access-token and refresh-token secrets.

In Render, create a **Blueprint** from this GitHub repository. During the first
sync, supply:

- `FRONTEND_URL` — the final HTTPS URL of the `bagimdan-web` service;
- `EMAIL_USER`, `EMAIL_PASS`, and `EMAIL_FROM`;
- `GEMINI_API_KEY`;
- `ADMIN_EMAIL` and a unique `ADMIN_PASSWORD`.

Do not seed the production database. The migration already creates the
controlled agricultural categories.

The Blueprint uses paid services because uploaded images require a persistent
disk and a production database should not expire. Render's free filesystem is
ephemeral, and free Render PostgreSQL expires after 30 days.

## Production behavior

- Production startup fails safely if database, SMTP, Gemini, HTTPS frontend,
  or secure authentication settings are missing.
- Refresh tokens use secure HTTP-only cookies and are stored hashed in
  PostgreSQL.
- Uploaded images are signature-checked, decoded, resized, stripped of
  metadata, and re-encoded to WebP.
- New listings remain hidden until AI or administrator moderation approves
  them.
- Seller profiles appear publicly only after administrator approval.

## Buy requests

Bagimdan supports two parallel listing modes: seller-owned `SELL` advertisements and buyer-owned `BUY` requests. Migration `006_buy_requests.sql` adds buyer ownership, listing-type indexes, and seller responses while keeping commerce routes restricted to sell listings.

| Method | Route | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/products/buy-request` | Authenticated user | Publish a buy request |
| `GET` | `/api/products?type=buy` | Public | Browse buy requests |
| `POST` | `/api/products/:id/respond` | Verified seller | Create or update a quote |
| `GET` | `/api/products/:id` | Public / owner | Public detail; private responses only for the request owner |
| `GET` | `/api/products/buy-requests/my-responses` | Verified seller | Track sent responses |

The Next.js and Expo clients support request creation, filtering, details, and seller responses. Run `npm run migrate` and `npm run test:buy-requests` from `backend` to apply and audit the feature. A Postman collection is available at `backend/postman/Bagimdan-Buy-Requests.postman_collection.json`.
