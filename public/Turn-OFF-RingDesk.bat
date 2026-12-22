@echo off
echo Stopping RingDesk background service and removing old tray auto-start...
powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-CimInstance Win32_Process | Where-Object { $_.ProcessId -ne $PID -and ($_.CommandLine -like '*RingDeskBrowserProfile*' -or $_.CommandLine -like '*RingDesk\tray.ps1*') } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }"
if exist "%LOCALAPPDATA%\RingDesk\tray.ps1" del /f /q "%LOCALAPPDATA%\RingDesk\tray.ps1"
if exist "%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\RingDesk.lnk" del /f /q "%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\RingDesk.lnk"
echo Done! Old RingDesk tray and taskbar popup have been completely stopped and removed.
pause
