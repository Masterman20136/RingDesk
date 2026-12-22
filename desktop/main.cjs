const {
  app,
  BrowserWindow,
  Menu,
  nativeImage,
  powerSaveBlocker,
  session,
  shell,
  Tray,
} = require('electron');
const fs = require('fs');
const path = require('path');

const APP_URL = 'https://masterman20136.github.io/RingDesk/?mode=station';
const ALLOWED_POPUP_HOSTS = [
  'masterman20136.github.io',
  'accounts.google.com',
  'apis.google.com',
  'firebaseapp.com',
  'web.app',
  'google.com',
  'googleapis.com',
  'gstatic.com',
];

// Keep loud alarm audio and real-time Firestore listeners running while hidden in tray
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.commandLine.appendSwitch('disable-background-timer-throttling');
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');

let mainWindow = null;
let tray = null;
let isQuitting = false;
let blockerId = null;
let settings = { stayAwake: true, shownHideHint: false };

function getSettingsPath() {
  return path.join(app.getPath('userData'), 'ringdesk-settings.json');
}

function loadSettings() {
  try {
    const raw = fs.readFileSync(getSettingsPath(), 'utf8');
    const parsed = JSON.parse(raw);
    settings = {
      stayAwake: typeof parsed.stayAwake === 'boolean' ? parsed.stayAwake : true,
      shownHideHint: Boolean(parsed.shownHideHint),
    };
  } catch {
    settings = { stayAwake: true, shownHideHint: false };
  }
}

function saveSettings() {
  try {
    fs.writeFileSync(getSettingsPath(), JSON.stringify(settings, null, 2), 'utf8');
  } catch {
    // Ignore settings write failures
  }
}

function isAllowedPopupHost(rawUrl) {
  try {
    const host = new URL(rawUrl).hostname.toLowerCase();
    return ALLOWED_POPUP_HOSTS.some((d) => host === d || host.endsWith(`.${d}`));
  } catch {
    return false;
  }
}

function safeOpenExternal(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      shell.openExternal(rawUrl);
    }
  } catch {
    // Ignore malformed URLs
  }
}

function applyStayAwake(enabled) {
  settings.stayAwake = enabled;
  saveSettings();

  if (enabled) {
    if (blockerId === null || !powerSaveBlocker.isStarted(blockerId)) {
      blockerId = powerSaveBlocker.start('prevent-app-suspension');
    }
  } else if (blockerId !== null && powerSaveBlocker.isStarted(blockerId)) {
    powerSaveBlocker.stop(blockerId);
    blockerId = null;
  }
  updateTrayMenu();
}

function isAutoStartEnabled() {
  try {
    return app.getLoginItemSettings().openAtLogin;
  } catch {
    return false;
  }
}

function toggleAutoStart() {
  const next = !isAutoStartEnabled();
  try {
    app.setLoginItemSettings({
      openAtLogin: next,
      args: ['--hidden'],
    });
  } catch {
    // Ignore OS startup toggle error
  }
  updateTrayMenu();
}

function showWindow() {
  if (!mainWindow) {
    createWindow(false);
    return;
  }
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
}

function updateTrayMenu() {
  if (!tray) return;
  const menu = Menu.buildFromTemplate([
    {
      label: 'Open RingDesk',
      click: () => showWindow(),
    },
    { type: 'separator' },
    {
      label: `Stay Awake (Idle): ${settings.stayAwake ? 'ON' : 'OFF'}`,
      type: 'checkbox',
      checked: settings.stayAwake,
      click: () => applyStayAwake(!settings.stayAwake),
    },
    {
      label: `Start with Windows (Hidden): ${isAutoStartEnabled() ? 'ON' : 'OFF'}`,
      type: 'checkbox',
      checked: isAutoStartEnabled(),
      click: () => toggleAutoStart(),
    },
    { type: 'separator' },
    {
      label: 'Quit RingDesk Completely',
      click: () => {
        isQuitting = true;
        if (blockerId !== null && powerSaveBlocker.isStarted(blockerId)) {
          powerSaveBlocker.stop(blockerId);
          blockerId = null;
        }
        app.quit();
      },
    },
  ]);

  tray.setToolTip(
    `RingDesk — Running in Background${settings.stayAwake ? ' (Stay Awake ON)' : ''}`
  );
  tray.setContextMenu(menu);
}

function createTray() {
  const iconPath = path.join(__dirname, 'icon.png');
  const rawIcon = nativeImage.createFromPath(iconPath);
  const trayIcon = rawIcon.isEmpty()
    ? rawIcon
    : rawIcon.resize({ width: 16, height: 16 });

  tray = new Tray(trayIcon);
  tray.on('click', () => {
    if (mainWindow && mainWindow.isVisible()) {
      mainWindow.hide();
    } else {
      showWindow();
    }
  });
  tray.on('double-click', () => showWindow());
  updateTrayMenu();
}

function createWindow(startHidden) {
  const iconPath = path.join(__dirname, 'icon.png');
  mainWindow = new BrowserWindow({
    width: 1180,
    height: 820,
    minWidth: 420,
    minHeight: 600,
    show: !startHidden,
    autoHideMenuBar: true,
    backgroundColor: '#090B0E',
    title: 'RingDesk',
    icon: iconPath,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  });

  // Allow Google Sign-In popups cleanly while sending all other external links to default browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isAllowedPopupHost(url)) {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          width: 520,
          height: 660,
          autoHideMenuBar: true,
          backgroundColor: '#090B0E',
          webPreferences: {
            contextIsolation: true,
            nodeIntegration: false,
          },
        },
      };
    }
    safeOpenExternal(url);
    return { action: 'deny' };
  });

  // True WhatsApp/Edge background behavior: closing hides the window completely (no taskbar icon)
  mainWindow.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault();
      mainWindow.hide();
      if (!settings.shownHideHint && tray && process.platform === 'win32') {
        settings.shownHideHint = true;
        saveSettings();
        tray.displayBalloon({
          iconType: 'info',
          title: 'RingDesk is still running',
          content:
            'Hidden in the System Tray (no taskbar icon). Right-click the RingDesk icon near your clock to Quit.',
        });
      }
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Auto-retry if the laptop starts before Wi-Fi finishes reconnecting
  let retryTimer = null;
  mainWindow.webContents.on('did-fail-load', (_event, errorCode, _desc, _url, isMainFrame) => {
    if (!isMainFrame || errorCode === -3 || isQuitting) return;
    if (retryTimer) clearTimeout(retryTimer);
    retryTimer = setTimeout(() => {
      if (mainWindow && !isQuitting) {
        mainWindow.loadURL(APP_URL);
      }
    }, 5000);
  });

  mainWindow.loadURL(APP_URL);
}

// Ensure only one RingDesk desktop instance runs at a time
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    showWindow();
  });

  app.whenReady().then(() => {
    app.setAppUserModelId('io.github.masterman20136.ringdesk');
    loadSettings();

    // Remove Electron token from User-Agent so Google Sign-In works cleanly inside the popup
    const defaultUA = session.defaultSession.getUserAgent();
    const cleanUA = defaultUA.replace(/Electron\/[^\s]+\s?/i, '');
    session.defaultSession.setUserAgent(cleanUA);

    const startHidden = process.argv.includes('--hidden');
    createTray();
    createWindow(startHidden);
    applyStayAwake(settings.stayAwake);
  });

  app.on('before-quit', () => {
    isQuitting = true;
  });

  // Keep running in the tray even when all windows are closed/hidden
  app.on('window-all-closed', () => {
    // Intentionally left empty — quit only via Tray -> "Quit RingDesk Completely"
  });
}
