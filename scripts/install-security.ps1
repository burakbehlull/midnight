# Midnight Security System Installation Script
# This script installs required dependencies for the security system

Write-Host "================================" -ForegroundColor Cyan
Write-Host "Midnight Security System Setup" -ForegroundColor Cyan
Write-Host "================================" -ForegroundColor Cyan
Write-Host ""

# Check if we're in the right directory
if (-not (Test-Path "package.json")) {
    Write-Host "Error: package.json not found. Please run this script from the project root." -ForegroundColor Red
    exit 1
}

Write-Host "[1/4] Installing backend security dependencies..." -ForegroundColor Yellow
npm install bcryptjs jsonwebtoken express-rate-limit

if ($LASTEXITCODE -ne 0) {
    Write-Host "Error: Failed to install backend dependencies." -ForegroundColor Red
    exit 1
}

Write-Host "[2/4] Checking dashboard dependencies..." -ForegroundColor Yellow
if (Test-Path "dashboard/package.json") {
    Set-Location dashboard
    Write-Host "Installing/updating dashboard dependencies..." -ForegroundColor Yellow
    npm install
    Set-Location ..
    
    if ($LASTEXITCODE -ne 0) {
        Write-Host "Error: Failed to install dashboard dependencies." -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host "Warning: dashboard/package.json not found, skipping dashboard dependencies." -ForegroundColor Yellow
}

Write-Host "[3/4] Checking environment configuration..." -ForegroundColor Yellow

# Check if .env exists
if (-not (Test-Path ".env")) {
    Write-Host "Warning: .env file not found!" -ForegroundColor Yellow
    Write-Host "Creating .env from .env-example..." -ForegroundColor Yellow
    
    if (Test-Path ".env-example") {
        Copy-Item ".env-example" ".env"
        Write-Host "Created .env file. Please update it with your configuration!" -ForegroundColor Green
    } else {
        Write-Host "Error: .env-example not found. Please create .env manually." -ForegroundColor Red
    }
} else {
    Write-Host ".env file exists." -ForegroundColor Green
}

# Check dashboard .env
if (-not (Test-Path "dashboard/.env")) {
    Write-Host "Warning: dashboard/.env file not found!" -ForegroundColor Yellow
    Write-Host "Creating dashboard/.env from dashboard/.env.example..." -ForegroundColor Yellow
    
    if (Test-Path "dashboard/.env.example") {
        Copy-Item "dashboard/.env.example" "dashboard/.env"
        Write-Host "Created dashboard/.env file. Please update it if needed!" -ForegroundColor Green
    } else {
        Write-Host "Error: dashboard/.env.example not found. Please create dashboard/.env manually." -ForegroundColor Red
    }
} else {
    Write-Host "dashboard/.env file exists." -ForegroundColor Green
}

Write-Host ""
Write-Host "[4/4] Installation complete!" -ForegroundColor Green
Write-Host ""
Write-Host "================================" -ForegroundColor Cyan
Write-Host "Next Steps:" -ForegroundColor Cyan
Write-Host "================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "1. Update .env file with your configuration:" -ForegroundColor Yellow
Write-Host "   - Set JWT_SECRET (use: node -e `"console.log(require('crypto').randomBytes(32).toString('hex'))`")" -ForegroundColor Gray
Write-Host "   - Set ALLOWED_ORIGINS" -ForegroundColor Gray
Write-Host "   - Set MONGODB_URI" -ForegroundColor Gray
Write-Host ""
Write-Host "2. Create superadmin account:" -ForegroundColor Yellow
Write-Host "   node scripts/create-superadmin.js" -ForegroundColor Gray
Write-Host ""
Write-Host "3. Start the services:" -ForegroundColor Yellow
Write-Host "   npm run all" -ForegroundColor Gray
Write-Host ""
Write-Host "4. Access the dashboard:" -ForegroundColor Yellow
Write-Host "   http://130.61.140.34:8000/login" -ForegroundColor Gray
Write-Host ""
Write-Host "For detailed instructions, see: SECURITY_SYSTEM_SETUP.md" -ForegroundColor Cyan
Write-Host ""
