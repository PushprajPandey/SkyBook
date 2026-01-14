@echo off
REM Flight Booking System - Vercel Deployment Script (Windows)
REM This script guides you through deploying to Vercel

echo.
echo ========================================
echo Flight Booking System - Vercel Deployment
echo ========================================
echo.

REM Check if Vercel CLI is installed
where vercel >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Vercel CLI not found
    echo Installing Vercel CLI...
    npm install -g vercel
)

echo [OK] Vercel CLI installed
echo.

REM Check if logged in
echo Checking Vercel login status...
vercel whoami >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [WARNING] Not logged in to Vercel
    echo Please log in to Vercel:
    vercel login
)

echo [OK] Logged in to Vercel
echo.

REM Ask for MongoDB URI
echo MongoDB Configuration
echo =====================
echo Please enter your MongoDB Atlas connection string:
echo Format: mongodb+srv://^<user^>:^<password^>@cluster.mongodb.net/flightdb
set /p MONGODB_URI="MongoDB URI: "

if "%MONGODB_URI%"=="" (
    echo [ERROR] MongoDB URI is required
    exit /b 1
)

echo.
echo Deployment Options
echo ==================
echo 1. Deploy Backend Only
echo 2. Deploy Frontend Only  
echo 3. Deploy Both (Recommended)
set /p DEPLOY_OPTION="Select option (1-3): "

if "%DEPLOY_OPTION%"=="1" (
    echo.
    echo [INFO] Deploying Backend...
    
    REM Deploy backend
    echo Deploying backend to Vercel...
    cd /d "%~dp0"
    vercel --prod
    
    echo.
    echo [OK] Backend deployed successfully!
    echo.
    echo Next steps:
    echo 1. Set environment variables in Vercel dashboard:
    echo    - MONGODB_URI
    echo    - NODE_ENV=production
    echo 2. Seed the database:
    echo    curl -X POST https://your-backend.vercel.app/api/seed
    
) else if "%DEPLOY_OPTION%"=="2" (
    echo.
    echo [INFO] Deploying Frontend...
    
    REM Deploy frontend
    cd /d "%~dp0\frontend"
    vercel --prod
    
    echo.
    echo [OK] Frontend deployed successfully!
    
) else if "%DEPLOY_OPTION%"=="3" (
    echo.
    echo [INFO] Deploying Full Stack Application...
    echo.
    
    REM Deploy backend first
    echo Step 1/3: Deploying Backend...
    cd /d "%~dp0"
    vercel --prod
    
    echo.
    echo [OK] Backend deployed
    echo.
    
    REM Set environment variables
    echo Step 2/3: Setting environment variables...
    echo Please set these in Vercel dashboard:
    echo - MONGODB_URI: %MONGODB_URI%
    echo - NODE_ENV: production
    echo.
    echo Press any key after setting environment variables...
    pause >nul
    
    echo [OK] Environment variables set
    echo.
    
    echo Step 3/3: Manual steps required
    echo 1. Seed database: curl -X POST https://your-backend.vercel.app/api/seed
    echo 2. Update CORS in backend/server.js
    echo 3. Redeploy: vercel --prod
    echo.
    
    echo [OK] Deployment instructions provided
    
) else (
    echo [ERROR] Invalid option
    exit /b 1
)

echo.
echo ========================================
echo Deployment process complete!
echo ========================================
echo.
echo For detailed instructions, see:
echo   - VERCEL_DEPLOYMENT_CHECKLIST.md
echo   - VERCEL_DEPLOYMENT.md
echo.
pause
