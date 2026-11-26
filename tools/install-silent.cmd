@echo off
rem Fuehrt die Installation ohne Rueckfrage aus (Log: tools\install.log)
powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "%~dp0..\Installieren.ps1" > "%~dp0install.log" 2>&1
