@echo off
echo Starting Audio Dashboard...
echo.

echo Starting Backend...
start "Backend" cmd /k "cd backend && python main.py"

echo Starting Frontend...
start "Frontend" cmd /k "cd frontend && npm start"

echo.
echo Both services are starting...
echo Backend: http://localhost:8000
echo Frontend: http://localhost:3000
echo.
pause
