@echo off
echo Stopping RingDesk background service and restoring normal sleep...
powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-CimInstance Win32_Process | Where-Object { $_.ProcessId -ne $PID -and ($_.CommandLine -like '*RingDeskBrowserProfile*' -or $_.CommandLine -like '*RingDesk\tray.ps1*') } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }"
echo RingDesk is now OFF.
timeout /t 2 >nul
