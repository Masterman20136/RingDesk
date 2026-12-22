# Download RingDesk for Windows (~5 MB)

**[Tap here to Download RingDesk-Setup.exe & Portable](https://github.com/Masterman20136/RingDesk/releases/latest)**

Built with **Tauri** (tiny **~5 MB** instead of ~150 MB) and works just like **WhatsApp** and **Edge**: closing the window (**`×`**) hides RingDesk in the **System Tray** near your clock with **no taskbar icon**, while staying ready to ring loudly anytime.

### Every Step to Install
1. Click the link above and scroll to **Assets**.
2. Download **`RingDesk-Setup.exe`** *(Recommended)* or **`RingDesk-Portable.exe`**.
3. Open the downloaded `.exe` file.
4. If Windows shows **"Windows protected your PC"**, click **More info → Run anyway** *(do NOT click **Don't run**)*.
5. Finish the installer, open **RingDesk**, and sign in once with your **Google account**.
6. Close the window (**`×`**) anytime — it stays hidden in the **System Tray** (no taskbar icon).
7. To turn it OFF or change settings, click **`^`** near your Windows clock, right-click the **RingDesk** icon, and choose:
   - **Open RingDesk**
   - **Stay Awake (Idle): ON / OFF**
   - **Start with Windows (Hidden): ON / OFF**
   - **Quit RingDesk Completely**

### Need to Remove an Older Tray Script?
Press **`Win + R`**, type `shell:startup`, press **Enter**, and delete **`RingDesk.lnk`**. Then open **PowerShell** (`Win + X` → **Terminal**) and run:
```powershell
Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like '*RingDeskBrowserProfile*' -or $_.CommandLine -like '*RingDesk\tray.ps1*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }; Remove-Item "$env:LOCALAPPDATA\RingDesk\tray.ps1" -Force -ErrorAction SilentlyContinue; Remove-Item "$env:APPDATA\Microsoft\Windows\Start Menu\Programs\Startup\RingDesk.lnk" -Force -ErrorAction SilentlyContinue
```

*(Direct download page: https://masterman20136.github.io/RingDesk/Download-RingDesk-Windows.html)*
