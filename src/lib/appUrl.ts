const LS_PUBLIC_URL = 'ringdesk_public_app_url';

function getCurrentAppBaseUrl(): string {
  if (typeof window === 'undefined') return 'https://localhost';
  const cleanPath = window.location.pathname
    .replace(/\/index\.html$/i, '')
    .replace(/\/+$/, '');
  return `${window.location.origin}${cleanPath}`;
}

export function getDefaultPublicUrl(): string {
  if (typeof window === 'undefined') return 'https://localhost';
  const saved = window.localStorage.getItem(LS_PUBLIC_URL);
  if (saved && /^https?:\/\//i.test(saved)) {
    return saved.replace(/\/+$/, '');
  }
  // Always default to the current live app URL (preserving GitHub Pages subpaths).
  return getCurrentAppBaseUrl();
}

export function isDevPreviewOrigin(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.origin.includes('://ais-dev-');
}

export function hasCustomPublicUrl(): boolean {
  if (typeof window === 'undefined') return false;
  const saved = window.localStorage.getItem(LS_PUBLIC_URL);
  return Boolean(saved && /^https?:\/\//i.test(saved));
}

export function saveCustomPublicUrl(url: string): string {
  const trimmed = url.trim().replace(/\/+$/, '');
  if (!trimmed) {
    window.localStorage.removeItem(LS_PUBLIC_URL);
    return getDefaultPublicUrl();
  }
  const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  window.localStorage.setItem(LS_PUBLIC_URL, normalized);
  return normalized;
}

export function resetCustomPublicUrl(): string {
  if (typeof window === 'undefined') return 'https://localhost';
  window.localStorage.removeItem(LS_PUBLIC_URL);
  return getCurrentAppBaseUrl();
}

export function isGithubRepoUrl(url: string): boolean {
  return /^https?:\/\/(www\.)?github\.com\/[^/]+\/[^/]+/i.test(url.trim());
}

export function downloadDesktopLauncher(
  os: 'windows' | 'windows-awake' | 'mac' | 'linux',
  appUrl: string
): string {
  const safeUrl = appUrl.replace(/["'`$;\r\n]/g, '');
  let filename = '';
  let content = '';

  if (os === 'windows') {
    filename = 'Install-RingDesk-Desktop.bat';
    content = [
      '@echo off',
      'setlocal',
      `set "APP_URL=${safeUrl}"`,
      'REM Try Chrome in standard install locations, then PATH, then Edge, then default browser.',
      'if exist "%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe" (',
      '  start "" "%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe" --app="%APP_URL%" --disable-background-timer-throttling --disable-renderer-backgrounding',
      '  exit /b 0',
      ')',
      'if exist "%LocalAppData%\\Google\\Chrome\\Application\\chrome.exe" (',
      '  start "" "%LocalAppData%\\Google\\Chrome\\Application\\chrome.exe" --app="%APP_URL%" --disable-background-timer-throttling --disable-renderer-backgrounding',
      '  exit /b 0',
      ')',
      'where chrome >nul 2>&1',
      'if %errorlevel%==0 (',
      '  start "" chrome --app="%APP_URL%" --disable-background-timer-throttling --disable-renderer-backgrounding',
      '  exit /b 0',
      ')',
      'if exist "%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe" (',
      '  start "" "%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe" --app="%APP_URL%" --disable-background-timer-throttling --disable-renderer-backgrounding',
      '  exit /b 0',
      ')',
      'if exist "%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe" (',
      '  start "" "%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe" --app="%APP_URL%" --disable-background-timer-throttling --disable-renderer-backgrounding',
      '  exit /b 0',
      ')',
      'start "" "%APP_URL%"',
      '',
    ].join('\r\n');
  } else if (os === 'windows-awake') {
    filename = 'RingDesk-Always-Awake.bat';
    content = [
      '@echo off',
      'setlocal',
      `set "APP_URL=${safeUrl}"`,
      'title RingDesk Always-Awake Guard',
      'echo RingDesk Always-Awake Guard is starting...',
      'echo Your screen can turn off to save battery, while Windows stays awake so Android can ring this laptop.',
      'echo Close this window anytime to restore normal sleep behavior.',
      'echo.',
      'if exist "%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe" (',
      '  start "" "%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe" --app="%APP_URL%" --disable-background-timer-throttling --disable-renderer-backgrounding',
      ') else if exist "%LocalAppData%\\Google\\Chrome\\Application\\chrome.exe" (',
      '  start "" "%LocalAppData%\\Google\\Chrome\\Application\\chrome.exe" --app="%APP_URL%" --disable-background-timer-throttling --disable-renderer-backgrounding',
      ') else if exist "%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe" (',
      '  start "" "%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe" --app="%APP_URL%" --disable-background-timer-throttling --disable-renderer-backgrounding',
      ') else if exist "%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe" (',
      '  start "" "%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe" --app="%APP_URL%" --disable-background-timer-throttling --disable-renderer-backgrounding',
      ') else (',
      '  start "" "%APP_URL%"',
      ')',
      'powershell -NoProfile -ExecutionPolicy Bypass -Command "$code = \'[DllImport(\\"kernel32.dll\\")] static extern uint SetThreadExecutionState(uint esFlags); public static uint KeepAwake() { return SetThreadExecutionState(2147483649u); }\'; $t = Add-Type -MemberDefinition $code -Name WinSleep -Namespace RingDesk -PassThru; Write-Host \'Always-Awake Guard is ACTIVE. Leave this window open.\' -ForegroundColor Green; while ($true) { [void]$t::KeepAwake(); Start-Sleep -Seconds 30 }"',
      '',
    ].join('\r\n');
  } else if (os === 'mac') {
    filename = 'Start-RingDesk.command';
    content = [
      '#!/bin/bash',
      '# RingDesk Standalone Desktop Window Launcher (macOS)',
      '# Run "chmod +x Start-RingDesk.command" once, then double-click to launch.',
      `open -na "Google Chrome" --args --app="${safeUrl}" --disable-background-timer-throttling`,
      '# Keeps macOS system awake while allowing the display to sleep (Ctrl+C to stop).',
      'caffeinate -i',
      '',
    ].join('\n');
  } else {
    filename = 'ringdesk.desktop';
    content = [
      '[Desktop Entry]',
      'Type=Application',
      'Name=RingDesk',
      `Exec=google-chrome --app="${safeUrl}" --disable-background-timer-throttling`,
      'Terminal=false',
      'X-GNOME-Autostart-enabled=true',
      '',
    ].join('\n');
  }

  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(blobUrl);
  return filename;
}

export function downloadAndroidHtmlLauncher(appUrl: string): string {
  const separator = appUrl.includes('?') ? '&' : '?';
  const target = `${appUrl}${separator}mode=remote&install=1`;
  const escapedHref = target
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  const jsUrl = JSON.stringify(target);
  const filename = 'Open-RingDesk-Android.html';
  const html = [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '  <meta charset="UTF-8" />',
    '  <meta name="viewport" content="width=device-width, initial-scale=1.0" />',
    '  <title>Open RingDesk</title>',
    '  <style>',
    '    body { margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center; background: #090B0E; color: #F1F5F9; font-family: system-ui, -apple-system, sans-serif; padding: 24px; text-align: center; }',
    '    .card { max-width: 360px; width: 100%; border: 1px solid #222934; background: #11151B; border-radius: 20px; padding: 32px 24px; }',
    '    h1 { margin: 0 0 8px; font-size: 24px; }',
    '    p { margin: 0 0 24px; color: #94A3B8; font-size: 14px; line-height: 1.5; }',
    '    a { display: inline-block; width: 100%; box-sizing: border-box; background: #FF5A1F; color: #fff; text-decoration: none; font-weight: 600; font-size: 16px; padding: 14px 20px; border-radius: 12px; }',
    '  </style>',
    '</head>',
    '<body>',
    '  <div class="card">',
    '    <h1>RingDesk</h1>',
    '    <p>Tap below to open RingDesk in Chrome on Android and add it to your home screen.</p>',
    `    <a href="${escapedHref}">Open &amp; Install RingDesk</a>`,
    '  </div>',
    `  <script>setTimeout(function(){window.location.href=${jsUrl};},300);</script>`,
    '</body>',
    '</html>',
    '',
  ].join('\n');

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(blobUrl);
  return filename;
}

export function isLikelyInAppBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent.toLowerCase();
  return /wv|webview|fban|fbav|instagram|line|micromessenger|snapchat|gsa\//.test(ua);
}
