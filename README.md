# RingDesk — Laptop Finder

Ring your Windows laptop loudly from your Android phone with one tap. Your phone always stays silent.

---

## Quick Downloads

| Platform | Download Link |
| --- | --- |
| **Windows Desktop App (`.exe`)** | **[Download RingDesk-Setup.exe / Portable](https://github.com/Masterman20136/RingDesk/releases/latest)** |
| **Android Phone (Install in Chrome)** | **[Install RingDesk for Android](https://masterman20136.github.io/RingDesk/?mode=remote&install=1)** |
| **Web App** | **https://masterman20136.github.io/RingDesk/** |
| **Remove Old `.bat` Tray** | **[Download Turn-OFF-RingDesk.bat](https://masterman20136.github.io/RingDesk/Turn-OFF-RingDesk.bat)** |

---

## 1. How to Download & Install the Windows Desktop App (Like WhatsApp / Edge)

When you close the RingDesk desktop app window (**`×`**), it **disappears completely from the taskbar** and keeps running silently in the **System Tray** (near your Windows clock) and **Task Manager**—just like WhatsApp Desktop and Microsoft Edge.

1. Go to **[Releases → Latest](https://github.com/Masterman20136/RingDesk/releases/latest)**.
2. Under **Assets**, download:
   - **`RingDesk-Setup.exe`** *(Recommended)* — full installer with Start Menu & Desktop shortcuts.
   - Or **`RingDesk-Portable.exe`** — run without installing.
3. Open the downloaded `.exe` file.
   - If Windows SmartScreen warns *"Unknown publisher"*, click **More info → Run anyway**.
4. Sign in once with your **Google account**.
5. Close the window (**`×`**) anytime — RingDesk hides completely into the **System Tray** (no taskbar icon) and stays ready to ring loudly!

### Easy ON / OFF Controls (Windows System Tray)
Right-click the **RingDesk icon** near your Windows clock (click the `^` arrow if hidden):
- **Open RingDesk** — bring the window back.
- **Stay Awake (Idle): ON / OFF** — stops Windows from idle-sleeping while RingDesk is running.
- **Start with Windows (Hidden): ON / OFF** — launches silently straight into the System Tray when you turn on your laptop.
- **Quit RingDesk Completely** — turns RingDesk completely OFF and closes it from Task Manager.

---

## 2. How to Install on Android Phone (No QR Code Needed)

1. Tap **[Install RingDesk for Android](https://masterman20136.github.io/RingDesk/?mode=remote&install=1)** on your phone.
   - If the link opens inside the GitHub app or WhatsApp, tap **⋮ → Open in Chrome**.
2. Tap **Install RingDesk** at the top (or tap Chrome's **⋮** menu → **Install app** / **Add to Home screen**).
3. Sign in once with the **same Google account** used on the laptop.
4. Open **RingDesk** from your home screen and tap **Ring Laptop** anytime.

*(Note: RingDesk on Android is an installable web app/PWA, not an `.apk`. Opening the link in Chrome gives you the one-tap Install prompt.)*

---

## 3. Used the Old `.bat` Tray Before? Stop It From Popping Up on Taskbar

Deleting the `.bat` file alone does not stop the background script it copied to your PC. To remove it completely:

1. Download and run **[Turn-OFF-RingDesk.bat](https://masterman20136.github.io/RingDesk/Turn-OFF-RingDesk.bat)**.
   - This stops the old background browser & PowerShell process, deletes `%LOCALAPPDATA%\RingDesk\tray.ps1`, and removes the `RingDesk.lnk` auto-start shortcut.
2. *(Optional manual check)* Press **`Win + R`**, type `shell:startup`, press Enter, and delete `RingDesk.lnk` if you still see it.

---

## 4. How to Keep Wi-Fi Active When Closing the Lid (Windows)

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
