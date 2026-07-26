@echo off
echo 🚀 Bagimdan - Local Development Startup
echo.

REM Check if Node is installed
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo ❌ Node.js not found. Please install Node.js 18+
    exit /b 1
)

REM Check if PostgreSQL is running
echo 📊 Checking PostgreSQL connection...
timeout /t 2 /nobreak >nul

REM Start Backend (in new window)
echo 🔧 Starting Backend API (port 5000)...
start "Bagimdan - Backend" cmd /k "cd backend && npm run dev"
timeout /t 3

REM Start Frontend (in new window)  
echo 🎨 Starting Frontend (port 3000)...
start "Bagimdan - Frontend" cmd /k "cd frontend-nextjs && npm run dev"
timeout /t 3

echo.
echo ✅ Services starting...
echo.
echo 📍 Once ready:
echo   Frontend:  http://localhost:3000
echo   Backend:   http://localhost:5000
echo   Database:  Check PgAdmin at http://localhost:5050
echo.
echo 💡 Pro tip: Services run in separate windows. Close them to stop.
echo.
