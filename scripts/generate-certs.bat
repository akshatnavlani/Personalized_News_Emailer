@echo off
REM Script to generate self-signed SSL certificates for local development (Windows)
REM Requires OpenSSL to be installed (comes with Git for Windows)

setlocal

set CERT_DIR=certs
set DAYS_VALID=365

echo Generating self-signed SSL certificates for local development...

REM Create certs directory if it doesn't exist
if not exist "%CERT_DIR%" mkdir "%CERT_DIR%"

REM Check if OpenSSL is available
where openssl >nul 2>nul
if %errorlevel% neq 0 (
    echo Error: OpenSSL not found in PATH
    echo Please install OpenSSL or use Git Bash to run generate-certs.sh
    exit /b 1
)

REM Generate private key and certificate
openssl req -x509 -newkey rsa:2048 -nodes ^
  -keyout "%CERT_DIR%/localhost-key.pem" ^
  -out "%CERT_DIR%/localhost-cert.pem" ^
  -days %DAYS_VALID% ^
  -subj "/C=IN/ST=Karnataka/L=Bangalore/O=PES University/OU=Development/CN=localhost" ^
  -addext "subjectAltName=DNS:localhost,DNS:127.0.0.1,IP:127.0.0.1"

if %errorlevel% equ 0 (
    echo.
    echo Certificates generated successfully!
    echo Location: %CERT_DIR%\
    echo Files created:
    echo    - localhost-key.pem (private key^)
    echo    - localhost-cert.pem (certificate^)
    echo.
    echo Valid for: %DAYS_VALID% days
    echo.
    echo Browser Warning:
    echo    Your browser will show a security warning because this is a self-signed certificate.
    echo    This is expected for local development. Click 'Advanced' and 'Proceed to localhost'.
    echo.
    echo Next steps:
    echo    1. Start backend: cd src\backend ^&^& npm run dev
    echo    2. Start frontend: cd src\frontend ^&^& npm run dev
    echo    3. Visit: https://localhost:5173
) else (
    echo Failed to generate certificates
    exit /b 1
)

endlocal
