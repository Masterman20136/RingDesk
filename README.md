# RingDesk — Laptop Finder

Ring your Windows laptop loudly from your Android phone with one tap. Your phone always stays silent.

---

## Quick Downloads

| Platform | Download Link |
| --- | --- |
| **Windows Desktop App (`.exe`)** | **[Download RingDesk-Setup.exe / Portable](https://github.com/Masterman20136/RingDesk/releases/latest)** |
| **Android Phone (Install in Chrome)** | **[Install RingDesk for Android](https://masterman20136.github.io/RingDesk/?mode=remote&install=1)** |
| **Web App** | **https://masterman20136.github.io/RingDesk/** |

---

## 1. Windows Desktop App (~5 MB Tauri — Runs Like WhatsApp / Edge)

Built with **Tauri** (uses Windows' built-in WebView2 instead of bundling Chrome, so it's only **~5 MB** instead of ~150 MB). When you close the RingDesk window (**`×`**), it **hides completely from the taskbar** and keeps running silently in the **System Tray** (near your clock) and **Task Manager**—just like WhatsApp Desktop and Microsoft Edge.

1. Open **[Releases → Latest](https://github.com/Masterman20136/RingDesk/releases/latest)** (on the right sidebar of this GitHub repo).
2. Under **Assets**, download:
   - **`RingDesk-Setup.exe`** *(Recommended — ~5 MB)* — full installer with Desktop & Start Menu shortcuts.
   - Or **`RingDesk-Portable.exe`** — run directly without installing.
3. Open the downloaded `.exe`.
   - If Windows shows **"Windows protected your PC"**, click **More info → Run anyway** *(do NOT click **Don't run**)*.
4. Sign in once with your **Google account**.
5. Close the window (**`×`**) anytime — RingDesk stays hidden in the **System Tray** with **no taskbar icon**.

### Right-Click Tray Icon Controls
Click the **`^`** arrow near your Windows clock and right-click **RingDesk**:
- **Open RingDesk** — bring the window back.
- **Stay Awake (Idle): ON / OFF** — stops Windows from idle-sleeping.
- **Start with Windows (Hidden): ON / OFF** — starts silently in the System Tray on boot.
- **Quit RingDesk Completely** — closes RingDesk completely from Task Manager.

---

## 2. Install on Android Phone

1. Tap **[Install RingDesk for Android](https://masterman20136.github.io/RingDesk/?mode=remote&install=1)** on your phone.
   - If it opens inside the GitHub app or WhatsApp, tap **⋮ → Open in Chrome**.
2. Tap **Install RingDesk** at the top (or Chrome's **⋮** menu → **Install app** / **Add to Home screen**).
3. Sign in once with the **same Google account** used on the laptop.
4. Open **RingDesk** from your home screen and tap **Ring Laptop** anytime.

### Remove Older Tray Script (If It Still Pops Up on Your Taskbar)
Press **`Win + X` → Terminal (PowerShell)** and paste this one line:
```powershell
Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like '*RingDeskBrowserProfile*' -or $_.CommandLine -like '*RingDesk\tray.ps1*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }; Remove-Item "$env:LOCALAPPDATA\RingDesk\tray.ps1" -Force -ErrorAction SilentlyContinue; Remove-Item "$env:APPDATA\Microsoft\Windows\Start Menu\Programs\Startup\RingDesk.lnk" -Force -ErrorAction SilentlyContinue
```

---

## 3. Keep Wi-Fi Active When Closing the Lid (Windows)

### Option 1: Keep Wi-Fi Active When Closing the Lid *(Recommended — Best for RingDesk, Downloads & Background Tasks)*

If you want your laptop to stay online with the lid closed (for example, while downloading large files or running scripts), configure Windows to turn off only the display rather than sleeping:

1. Open the **Start Menu**, type **Control Panel**, and press **Enter**.
2. Go to **Hardware and Sound → Power Options → Choose what closing the lid does** (on the left sidebar).
3. Next to **When I close the lid**, set the **Plugged in** dropdown to **Do nothing** (you can leave **On battery** set to **Sleep** to save battery).
4. Click **Save changes**.

### Option 2: Allow Wi-Fi During Modern Standby (Connected Sleep)

Modern Windows 10 and 11 laptops use Modern Standby (S0 Low Power Idle), which allows the Wi-Fi card to stay connected during sleep if enabled:

1. Open **Settings (Win + I) → System → Power & battery**.
2. Look for a setting under **Screen and sleep** or **Power** labeled **Network connection** (or *When my PC is asleep and on battery power, disconnect from the network*) and set it to **Always** or **Never** (depending on the phrasing on your Windows build).

*(Note: If you do not see this option, your laptop uses traditional S3 sleep, which physically cuts power to the Wi-Fi card during sleep.)*
