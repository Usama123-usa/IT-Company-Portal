@echo off
echo Starting ERP Portal...
start cmd /k "cd server && npm run dev"
start cmd /k "cd client && npm run dev"
echo Both servers initiated in separate windows.
pause
