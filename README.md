# RingDesk — Laptop Finder

Ring your Windows laptop loudly from your Android phone with one tap. Your phone always stays silent.

### Quick Downloads
- **Android App (tap in Chrome to install):** **[Install RingDesk for Android](https://masterman20136.github.io/RingDesk/?mode=remote&install=1)**  
  *(RingDesk is an installable web app/PWA, not an `.apk`—opening this link in Chrome shows the **Install RingDesk** prompt directly.)*
- **Windows Laptop (Background / Task Manager):** **[Download RingDesk-Background-Tray.bat](https://masterman20136.github.io/RingDesk/RingDesk-Background-Tray.bat)**
- **Windows Turn OFF:** **[Download Turn-OFF-RingDesk.bat](https://masterman20136.github.io/RingDesk/Turn-OFF-RingDesk.bat)**
- **Live Web App:** https://masterman20136.github.io/RingDesk/

---

## How to Install on Android

1. Tap **[Install RingDesk for Android](https://masterman20136.github.io/RingDesk/?mode=remote&install=1)** on your phone.
   - If it opens inside the GitHub app or WhatsApp, tap **⋮ → Open in Chrome**.
2. Tap **Install RingDesk** at the top (or tap Chrome's **⋮** menu → **Install app** / **Add to Home screen**).
3. Sign in once with the **same Google account** used on the laptop.
4. Open **RingDesk** from your home screen and tap **Ring Laptop** anytime.

> Note: `.bat` files only work on Windows laptops, not Android phones.

---

## How to Run on Windows Laptop (Background / Task Manager)

1. Download **`RingDesk-Background-Tray.bat`** from this repository (click the file → **Download raw file**).
   - Direct link: https://masterman20136.github.io/RingDesk/RingDesk-Background-Tray.bat
2. Double-click **`RingDesk-Background-Tray.bat`**.
   - If Windows SmartScreen pops up, click **More info → Run anyway**.
3. Sign in once with your Google account inside the RingDesk window that opens.
4. You can close the RingDesk window anytime — it keeps running in **Task Manager** and the **Windows System Tray** (shield icon near the clock), prevents idle sleep, and unlocks loud alarm audio automatically.

### Easy ON / OFF Controls
- **System Tray:** Right-click the **shield icon** near your Windows clock to:
  - Open RingDesk Window
  - Turn **Stay Awake (Idle)** ON / OFF
  - Turn **Auto-Start with Windows** ON / OFF
  - **Turn OFF & Quit RingDesk**
- **One-click stop file:** Download and run **`Turn-OFF-RingDesk.bat`** to stop the background service immediately.
  - Direct link: https://masterman20136.github.io/RingDesk/Turn-OFF-RingDesk.bat
- **Inside the app:** Click the **System ON / OFF** button at the top to pause or resume ringing anytime.

---

## How to Keep Wi-Fi Active When Closing the Lid (Windows)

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
