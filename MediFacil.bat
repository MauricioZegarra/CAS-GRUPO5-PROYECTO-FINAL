@echo off
rem MediFacil: menu de calidad. Doble clic para abrirlo.
rem En otra PC basta con copiar este archivo: descarga el proyecto, instala lo que falte y abre el menu.
rem Sin menu:  MediFacil.bat unitarias      (MediFacil.bat lista muestra todas las opciones)
setlocal
chcp 65001 >nul
title MediFacil: calidad de software
set "CASA=%~dp0"
if exist "%CASA%scripts\menu.ps1" goto menu

set "CASA=%USERPROFILE%\MediFacil\"
if exist "%CASA%scripts\menu.ps1" goto menu
echo.
echo   Este archivo esta solo. Se descargara el proyecto en %CASA%
echo.
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$ErrorActionPreference='Stop'; $ProgressPreference='SilentlyContinue'; [Net.ServicePointManager]::SecurityProtocol=[Net.ServicePointManager]::SecurityProtocol -bor 3072;" ^
  "$repo='https://github.com/MauricioZegarra/CAS-GRUPO5-PROYECTO-FINAL/archive/refs/heads/'; $t=Join-Path $env:TEMP ('medifacil-'+[guid]::NewGuid().ToString('N')); New-Item -ItemType Directory $t | Out-Null;" ^
  "foreach ($rama in 'feat/medifacil-2.0','main') { try { Invoke-WebRequest ($repo+$rama+'.zip') -OutFile ($t+'\p.zip') -UseBasicParsing } catch { continue }; Expand-Archive ($t+'\p.zip') ($t+'\'+($rama -replace '/','-')) -Force; Remove-Item ($t+'\p.zip');" ^
  "  $d=Get-ChildItem ($t+'\'+($rama -replace '/','-')) -Directory | Select-Object -First 1; if (Test-Path ($d.FullName+'\scripts\menu.ps1')) { Move-Item $d.FullName $env:CASA.TrimEnd('\'); Write-Host '  Proyecto listo.'; exit 0 } };" ^
  "Write-Host '  No se pudo descargar el proyecto. Revisa la conexion a internet.' -ForegroundColor Red; exit 1"
if errorlevel 1 (
  pause
  exit /b 1
)

:menu
powershell -NoProfile -ExecutionPolicy Bypass -File "%CASA%scripts\menu.ps1" %1 %2
set "RESULTADO=%ERRORLEVEL%"
if not "%RESULTADO%"=="0" if "%~1"=="" pause
exit /b %RESULTADO%
