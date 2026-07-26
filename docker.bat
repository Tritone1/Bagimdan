@echo off
REM Bagimdan Docker Helper Script for Windows

if "%1"=="start" (
    echo 🚀 Starting Bagimdan services...
    docker-compose up -d
    echo ✅ Services started!
    echo.
    echo 📍 Access:
    echo   Frontend:  http://localhost:3000
    echo   Backend:   http://localhost:5000
    echo   PgAdmin:   http://localhost:5050
    goto end
)

if "%1"=="stop" (
    echo 🛑 Stopping Bagimdan services...
    docker-compose down
    echo ✅ Services stopped!
    goto end
)

if "%1"=="logs" (
    echo 📋 Showing logs...
    docker-compose logs -f
    goto end
)

if "%1"=="clean" (
    echo 🧹 Cleaning everything (REMOVES DATABASE!)...
    docker-compose down -v
    echo ✅ Cleaned!
    goto end
)

if "%1"=="rebuild" (
    echo 🔨 Rebuilding images...
    docker-compose build --no-cache
    echo ✅ Rebuilt!
    goto end
)

if "%1"=="status" (
    echo 📊 Container Status:
    docker-compose ps
    goto end
)

if "%1"=="db" (
    echo 🗄️  Connecting to PostgreSQL...
    docker-compose exec postgres psql -U bagimdan -d bagimdan_db
    goto end
)

echo.
echo 📦 Bagimdan Docker Helper
echo.
echo Usage:
echo   docker.bat start     - Start all services
echo   docker.bat stop      - Stop all services
echo   docker.bat logs      - View logs
echo   docker.bat status    - Show container status
echo   docker.bat db        - Connect to database
echo   docker.bat rebuild   - Rebuild images
echo   docker.bat clean     - Remove everything (CAUTION!)
echo.

:end
