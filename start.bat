@echo off
echo ============================================
echo   ShopEasy - Starting All Services
echo ============================================
echo.

echo [1/2] Starting Django Backend (port 8000)...
start "Django Backend" cmd /k "cd /d %~dp0backend && python manage.py runserver 0.0.0.0:8000"

echo [2/2] Starting Java Order Service (port 8081)...
start "Java Order Service" cmd /k "cd /d %~dp0java-service && build.bat"

echo.
echo ============================================
echo   Services starting...
echo   Django Backend:  http://localhost:8000
echo   Java Service:    http://localhost:8081
echo   Frontend:        Open frontend/index.html
echo                    OR use Live Server on port 5500
echo ============================================
echo.
echo TIP: Open frontend/index.html in your browser
echo      or use VS Code Live Server extension.
echo.
pause
