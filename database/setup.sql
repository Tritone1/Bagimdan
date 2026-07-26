-- Bagimdan Database Setup Script
-- Run this in PostgreSQL to set up the database

-- Create user (if not exists)
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_user WHERE usename = 'postgres') THEN
    CREATE ROLE postgres WITH LOGIN PASSWORD 'postgres';
  END IF;
END
$$;

-- Grant privileges
ALTER ROLE postgres WITH CREATEDB SUPERUSER;

-- Create database
SELECT 'CREATE DATABASE bagimdan_db OWNER postgres'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'bagimdan_db')\gexec

-- Connect to database and set up schema
\c bagimdan_db

-- Create UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Run schema
\i database/schema.sql

-- Seed data
\i database/seed.sql

-- Verify setup
SELECT 'Database setup complete!' as status;
SELECT COUNT(*) as table_count FROM information_schema.tables WHERE table_schema = 'public';
