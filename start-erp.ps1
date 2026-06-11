# ERP Portal Startup Script
Write-Host "Checking system dependencies..." -ForegroundColor Cyan

# Check for MongoDB
Write-Host "Checking MongoDB service..."
$mongoService = Get-Service -Name MongoDB -ErrorAction SilentlyContinue
if ($null -eq $mongoService -or $mongoService.Status -ne 'Running') {
    Write-Host "WARNING: MongoDB service is not detected as running." -ForegroundColor Yellow
    Write-Host "Please ensure MongoDB is installed and running."
} else {
    Write-Host "OK: MongoDB is running." -ForegroundColor Green
}

# Start Backend
Write-Host "Starting Backend Server on port 5001..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd server; npm run dev" -WindowStyle Normal

# Start Frontend
Write-Host "Starting Frontend Server..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd client; npm run dev" -WindowStyle Normal

Write-Host "`nSystem startup initiated!" -ForegroundColor Green
Write-Host "Check the new terminal windows for logs."
Write-Host "Login page will be available at http://localhost:3000"
