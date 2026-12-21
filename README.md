# RingDesk — Laptop Finder

Ring your Windows laptop loudly from your Android phone with one tap. Your phone always stays silent.

**Live App:** https://masterman20136.github.io/RingDesk/

---

## How to Install on Android

1. Open **https://masterman20136.github.io/RingDesk/** in **Google Chrome** on your Android phone.
   - If the link opens inside WhatsApp or another app, tap **⋮ → Open in Chrome**.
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

## Important Note About Sleep & Closing the Lid

No browser or app can ring a laptop during **manual Sleep** or after **closing the lid**, because Windows cuts power to Wi-Fi and speakers.

- **Window closed (Tray ON):** Works automatically.
- **Screen off / Idle laptop:** Works with Tray ON.
- **Lid closed while plugged in:** Open **Control Panel → Power Options → Choose what closing the lid does** and set **Plugged in** to **Do nothing**.
