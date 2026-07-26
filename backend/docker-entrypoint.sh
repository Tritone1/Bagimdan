#!/bin/bash
set -e

echo "⏳ Waiting for PostgreSQL to be ready..."
until pg_isready -h $DB_HOST -U $DB_USER -d $DB_NAME; do
  echo "  → Postgres is unavailable - sleeping"
  sleep 2
done

echo "✅ PostgreSQL is ready!"

echo "🔄 Running database migrations..."
node ../database/migrate.js || exit 1

echo "🌱 Seeding database..."
node ../database/seed.js || exit 1

echo "🚀 Starting server..."
exec node server.js
