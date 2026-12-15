@echo off
rem MediFacil: menu de calidad. Doble clic para abrirlo.
rem En otra PC basta con copiar este archivo: descarga el proyecto, instala lo que falte y abre el menu.
rem Sin menu:  MediFacil.bat unitarias      (MediFacil.bat lista muestra todas las opciones)
setlocal
chcp 65001 >nul
title MediFacil: calidad de software
set "CASA=%~dp0."
if exist "%CASA%\scripts\menu.ps1" goto menu

rem El archivo esta solo: se usa, o se descarga, la copia de la carpeta del usuario. curl y tar vienen con Windows 10 y 11.
set "CASA=%USERPROFILE%\MediFacil"
set "ZIP=%TEMP%\medifacil-%RANDOM%.zip"
set "ORIGEN=https://github.com/MauricioZegarra/CAS-GRUPO5-PROYECTO-FINAL/archive/refs/heads"
for %%R in (feat/medifacil-2.0 main) do if not exist "%CASA%\scripts\menu.ps1" (
  echo.
  echo   Descargando el proyecto en %CASA%
  if not exist "%CASA%" mkdir "%CASA%"
  "%SystemRoot%\System32\curl.exe" -fSL --progress-bar -o "%ZIP%" "%ORIGEN%/%%R.zip" && "%SystemRoot%\System32\tar.exe" -xf "%ZIP%" -C "%CASA%" --strip-components=1
  if exist "%ZIP%" del "%ZIP%"
)
if exist "%CASA%\scripts\menu.ps1" goto menu
echo.
echo   No se pudo descargar el proyecto. Revisa la conexion a internet.
if "%~1"=="" pause
exit /b 1

:menu
rem Abierto desde PowerShell 7, esta variable apunta a modulos que PowerShell 5.1 no puede cargar.
set "PSModulePath="
powershell -NoProfile -ExecutionPolicy Bypass -File "%CASA%\scripts\menu.ps1" %1 %2
set "RESULTADO=%ERRORLEVEL%"
if not "%RESULTADO%"=="0" if "%~1"=="" pause
exit /b %RESULTADO%
