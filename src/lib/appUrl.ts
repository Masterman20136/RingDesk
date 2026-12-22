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
  os: 'windows' | 'windows-awake' | 'windows-tray' | 'windows-stop' | 'mac' | 'linux',
  appUrl: string
): string {
  const safeUrl = appUrl.replace(/["'`$;\r\n]/g, '');
  let filename = '';
  let content = '';

  if (os === 'windows-tray') {
    filename = 'RingDesk-Background-Tray.bat';
    content = [
      '@echo off',
      'set "PS1=%LOCALAPPDATA%\\RingDesk\\tray.ps1"',
      'if not exist "%LOCALAPPDATA%\\RingDesk" mkdir "%LOCALAPPDATA%\\RingDesk"',
      'more +6 "%~f0" > "%PS1%"',
      'start "" powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "%PS1%"',
      'exit /b',
      '# --- RingDesk Windows System Tray Controller ---',
      `$AppUrl = "${safeUrl}"`,
      '$ProfileDir = Join-Path $env:LOCALAPPDATA "RingDeskBrowserProfile"',
      'Add-Type -AssemblyName System.Windows.Forms',
      'Add-Type -AssemblyName System.Drawing',
      "$code = @'",
      'using System.Runtime.InteropServices;',
      'public class WinPower {',
      '  [DllImport("kernel32.dll")]',
      '  private static extern uint SetThreadExecutionState(uint esFlags);',
      '  public static void StayAwake() { SetThreadExecutionState(2147483649u); }',
      '  public static void AllowSleep() { SetThreadExecutionState(2147483648u); }',
      '}',
      "'@",
      'Add-Type -TypeDefinition $code -Language CSharp',
      'function Find-Browser {',
      '  $paths = @(',
      '    "$env:ProgramFiles\\Google\\Chrome\\Application\\chrome.exe",',
      '    "$env:LocalAppData\\Google\\Chrome\\Application\\chrome.exe",',
      '    "${env:ProgramFiles(x86)}\\Microsoft\\Edge\\Application\\msedge.exe",',
      '    "$env:ProgramFiles\\Microsoft\\Edge\\Application\\msedge.exe"',
      '  )',
      '  foreach ($p in $paths) { if (Test-Path $p) { return $p } }',
      '  return $null',
      '}',
      '$script:stayAwake = $true',
      'Get-CimInstance Win32_Process | Where-Object { $_.ProcessId -ne $PID -and $_.CommandLine -like "*RingDesk\\tray.ps1*" } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }',
      'function Get-RingDeskProcs {',
      '  return Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like "*RingDeskBrowserProfile*" }',
      '}',
      'function Stop-RingDeskBrowser {',
      '  Get-RingDeskProcs | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }',
      '}',
      'function Start-RingDeskWindow([bool]$minimized) {',
      '  $exe = Find-Browser',
      '  if (-not $exe) { Start-Process $AppUrl; return }',
      '  $argList = @(',
      '    "--user-data-dir=`"$ProfileDir`"",',
      '    "--app=`"$AppUrl`"",',
      '    "--disable-background-timer-throttling",',
      '    "--disable-renderer-backgrounding",',
      '    "--autoplay-policy=no-user-gesture-required"',
      '  )',
      '  $style = if ($minimized) { "Minimized" } else { "Normal" }',
      '  Start-Process -FilePath $exe -ArgumentList $argList -WindowStyle $style | Out-Null',
      '}',
      '$notify = New-Object System.Windows.Forms.NotifyIcon',
      '$notify.Icon = [System.Drawing.SystemIcons]::Shield',
      '$notify.Text = "RingDesk Background (ON)"',
      '$notify.Visible = $true',
      '$menu = New-Object System.Windows.Forms.ContextMenuStrip',
      '$itemShow = $menu.Items.Add("Open RingDesk Window")',
      '$itemAwake = $menu.Items.Add("Stay Awake (Idle): ON")',
      '$itemStartup = $menu.Items.Add("Auto-Start with Windows: OFF")',
      '$menu.Items.Add("-") | Out-Null',
      '$itemQuit = $menu.Items.Add("Turn OFF & Quit RingDesk")',
      '$notify.ContextMenuStrip = $menu',
      '$startupLink = Join-Path ([Environment]::GetFolderPath("Startup")) "RingDesk.lnk"',
      'if (Test-Path $startupLink) { $itemStartup.Text = "Auto-Start with Windows: ON" }',
      '$itemShow.Add_Click({ Stop-RingDeskBrowser; Start-Sleep -Milliseconds 400; Start-RingDeskWindow $false })',
      '$notify.Add_DoubleClick({ Stop-RingDeskBrowser; Start-Sleep -Milliseconds 400; Start-RingDeskWindow $false })',
      '$itemAwake.Add_Click({',
      '  $script:stayAwake = -not $script:stayAwake',
      '  if ($script:stayAwake) {',
      '    [WinPower]::StayAwake()',
      '    $itemAwake.Text = "Stay Awake (Idle): ON"',
      '    $notify.Text = "RingDesk Background (ON)"',
      '  } else {',
      '    [WinPower]::AllowSleep()',
      '    $itemAwake.Text = "Stay Awake (Idle): OFF"',
      '    $notify.Text = "RingDesk Background (Sleep Allowed)"',
      '  }',
      '})',
      '$itemStartup.Add_Click({',
      '  if (Test-Path $startupLink) {',
      '    Remove-Item $startupLink -Force -ErrorAction SilentlyContinue',
      '    $itemStartup.Text = "Auto-Start with Windows: OFF"',
      '  } else {',
      '    $ws = New-Object -ComObject WScript.Shell',
      '    $sc = $ws.CreateShortcut($startupLink)',
      '    $sc.TargetPath = "powershell.exe"',
      '    $sc.Arguments = "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$env:LOCALAPPDATA\\RingDesk\\tray.ps1`""',
      '    $sc.WindowStyle = 7',
      '    $sc.Save()',
      '    $itemStartup.Text = "Auto-Start with Windows: ON"',
      '  }',
      '})',
      '$timer = New-Object System.Windows.Forms.Timer',
      '$timer.Interval = 25000',
      '$timer.Add_Tick({',
      '  if ($script:stayAwake) { [WinPower]::StayAwake() }',
      '  if (-not (Get-RingDeskProcs)) { Start-RingDeskWindow $true }',
      '})',
      '$itemQuit.Add_Click({',
      '  $timer.Stop()',
      '  [WinPower]::AllowSleep()',
      '  Stop-RingDeskBrowser',
      '  $notify.Visible = $false',
      '  $notify.Dispose()',
      '  [System.Windows.Forms.Application]::Exit()',
      '})',
      '$timer.Start()',
      '[WinPower]::StayAwake()',
      'if (-not (Get-RingDeskProcs)) { Start-RingDeskWindow $false }',
      '[System.Windows.Forms.Application]::Run()',
      '',
    ].join('\r\n');
  } else if (os === 'windows-stop') {
    filename = 'Turn-OFF-RingDesk.bat';
    content = [
      '@echo off',
      'echo Stopping RingDesk background service and removing old tray auto-start...',
      'powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-CimInstance Win32_Process | Where-Object { $_.ProcessId -ne $PID -and ($_.CommandLine -like \'*RingDeskBrowserProfile*\' -or $_.CommandLine -like \'*RingDesk\\tray.ps1*\') } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }"',
      'if exist "%LOCALAPPDATA%\\RingDesk\\tray.ps1" del /f /q "%LOCALAPPDATA%\\RingDesk\\tray.ps1"',
      'if exist "%APPDATA%\\Microsoft\\Windows\\Start Menu\\Programs\\Startup\\RingDesk.lnk" del /f /q "%APPDATA%\\Microsoft\\Windows\\Start Menu\\Programs\\Startup\\RingDesk.lnk"',
      'echo Done! Old RingDesk tray and taskbar popup have been completely stopped and removed.',
      'pause',
      '',
    ].join('\r\n');
  } else if (os === 'windows') {
    filename = 'Install-RingDesk-Desktop.bat';
    content = [
      '@echo off',
      'setlocal',
      `set "APP_URL=${safeUrl}"`,
      'REM Try Chrome in standard install locations, then PATH, then Edge, then default browser.',
      'if exist "%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe" (',
      '  start "" "%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe" --app="%APP_URL%" --disable-background-timer-throttling --disable-renderer-backgrounding --autoplay-policy=no-user-gesture-required',
      '  exit /b 0',
      ')',
      'if exist "%LocalAppData%\\Google\\Chrome\\Application\\chrome.exe" (',
      '  start "" "%LocalAppData%\\Google\\Chrome\\Application\\chrome.exe" --app="%APP_URL%" --disable-background-timer-throttling --disable-renderer-backgrounding --autoplay-policy=no-user-gesture-required',
      '  exit /b 0',
      ')',
      'where chrome >nul 2>&1',
      'if %errorlevel%==0 (',
      '  start "" chrome --app="%APP_URL%" --disable-background-timer-throttling --disable-renderer-backgrounding --autoplay-policy=no-user-gesture-required',
      '  exit /b 0',
      ')',
      'if exist "%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe" (',
      '  start "" "%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe" --app="%APP_URL%" --disable-background-timer-throttling --disable-renderer-backgrounding --autoplay-policy=no-user-gesture-required',
      '  exit /b 0',
      ')',
      'if exist "%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe" (',
      '  start "" "%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe" --app="%APP_URL%" --disable-background-timer-throttling --disable-renderer-backgrounding --autoplay-policy=no-user-gesture-required',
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
      '  start "" "%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe" --app="%APP_URL%" --disable-background-timer-throttling --disable-renderer-backgrounding --autoplay-policy=no-user-gesture-required',
      ') else if exist "%LocalAppData%\\Google\\Chrome\\Application\\chrome.exe" (',
      '  start "" "%LocalAppData%\\Google\\Chrome\\Application\\chrome.exe" --app="%APP_URL%" --disable-background-timer-throttling --disable-renderer-backgrounding --autoplay-policy=no-user-gesture-required',
      ') else if exist "%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe" (',
      '  start "" "%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe" --app="%APP_URL%" --disable-background-timer-throttling --disable-renderer-backgrounding --autoplay-policy=no-user-gesture-required',
      ') else if exist "%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe" (',
      '  start "" "%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe" --app="%APP_URL%" --disable-background-timer-throttling --disable-renderer-backgrounding --autoplay-policy=no-user-gesture-required',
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
