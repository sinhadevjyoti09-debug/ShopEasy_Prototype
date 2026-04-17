@echo off
echo ============================================
echo   ShopEasy Java Order Service - Build
echo ============================================
echo.

REM Check if MySQL connector exists
if not exist "lib\mysql-connector-j.jar" (
    echo [INFO] MySQL Connector JAR not found in lib\ folder.
    echo [INFO] Downloading MySQL Connector/J...
    powershell -Command "Invoke-WebRequest -Uri 'https://repo1.maven.org/maven2/com/mysql/mysql-connector-j/8.3.0/mysql-connector-j-8.3.0.jar' -OutFile 'lib\mysql-connector-j.jar'"
    if errorlevel 1 (
        echo [ERROR] Failed to download MySQL Connector/J.
        echo [INFO] Please manually download it from: https://dev.mysql.com/downloads/connector/j/
        echo [INFO] Place the JAR file as: lib\mysql-connector-j.jar
        pause
        exit /b 1
    )
    echo [INFO] MySQL Connector/J downloaded successfully.
)

echo.
echo [STEP 1] Compiling Java source files...
javac -cp "lib\mysql-connector-j.jar" -d out src\com\shopeasy\*.java

if errorlevel 1 (
    echo [ERROR] Compilation failed!
    pause
    exit /b 1
)

echo [STEP 2] Compilation successful!
echo.
echo [STEP 3] Starting Order Service...
echo.
java -cp "out;lib\mysql-connector-j.jar" com.shopeasy.OrderService
