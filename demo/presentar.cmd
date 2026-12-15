@echo off
chcp 65001 >nul
title MediFacil - presentacion
node "%~dp0presentar.mjs"
if errorlevel 1 pause
