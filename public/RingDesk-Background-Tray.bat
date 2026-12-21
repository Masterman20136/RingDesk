@echo off
set "PS1=%LOCALAPPDATA%\RingDesk\tray.ps1"
if not exist "%LOCALAPPDATA%\RingDesk" mkdir "%LOCALAPPDATA%\RingDesk"
more +6 "%~f0" > "%PS1%"
start "" powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "%PS1%"
exit /b
# --- RingDesk Windows System Tray Controller ---
$AppUrl = "https://masterman20136.github.io/RingDesk"
$ProfileDir = Join-Path $env:LOCALAPPDATA "RingDeskBrowserProfile"
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
$code = @'
using System.Runtime.InteropServices;
public class WinPower {
  [DllImport("kernel32.dll")]
  private static extern uint SetThreadExecutionState(uint esFlags);
  public static void StayAwake() { SetThreadExecutionState(2147483649u); }
  public static void AllowSleep() { SetThreadExecutionState(2147483648u); }
}
'@
Add-Type -TypeDefinition $code -Language CSharp
function Find-Browser {
  $paths = @(
    "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
    "$env:LocalAppData\Google\Chrome\Application\chrome.exe",
    "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
    "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe"
  )
  foreach ($p in $paths) { if (Test-Path $p) { return $p } }
  return $null
}
$script:stayAwake = $true
Get-CimInstance Win32_Process | Where-Object { $_.ProcessId -ne $PID -and $_.CommandLine -like "*RingDesk\tray.ps1*" } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
function Get-RingDeskProcs {
  return Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like "*RingDeskBrowserProfile*" }
}
function Stop-RingDeskBrowser {
  Get-RingDeskProcs | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
}
function Start-RingDeskWindow([bool]$minimized) {
  $exe = Find-Browser
  if (-not $exe) { Start-Process $AppUrl; return }
  $argList = @(
    "--user-data-dir=`"$ProfileDir`"",
    "--app=`"$AppUrl`"",
    "--disable-background-timer-throttling",
    "--disable-renderer-backgrounding",
    "--autoplay-policy=no-user-gesture-required"
  )
  $style = if ($minimized) { "Minimized" } else { "Normal" }
  Start-Process -FilePath $exe -ArgumentList $argList -WindowStyle $style | Out-Null
}
$notify = New-Object System.Windows.Forms.NotifyIcon
$notify.Icon = [System.Drawing.SystemIcons]::Shield
$notify.Text = "RingDesk Background (ON)"
$notify.Visible = $true
$menu = New-Object System.Windows.Forms.ContextMenuStrip
$itemShow = $menu.Items.Add("Open RingDesk Window")
$itemAwake = $menu.Items.Add("Stay Awake (Idle): ON")
$itemStartup = $menu.Items.Add("Auto-Start with Windows: OFF")
$menu.Items.Add("-") | Out-Null
$itemQuit = $menu.Items.Add("Turn OFF & Quit RingDesk")
$notify.ContextMenuStrip = $menu
$startupLink = Join-Path ([Environment]::GetFolderPath("Startup")) "RingDesk.lnk"
if (Test-Path $startupLink) { $itemStartup.Text = "Auto-Start with Windows: ON" }
$itemShow.Add_Click({ Stop-RingDeskBrowser; Start-Sleep -Milliseconds 400; Start-RingDeskWindow $false })
$notify.Add_DoubleClick({ Stop-RingDeskBrowser; Start-Sleep -Milliseconds 400; Start-RingDeskWindow $false })
$itemAwake.Add_Click({
  $script:stayAwake = -not $script:stayAwake
  if ($script:stayAwake) {
    [WinPower]::StayAwake()
    $itemAwake.Text = "Stay Awake (Idle): ON"
    $notify.Text = "RingDesk Background (ON)"
  } else {
    [WinPower]::AllowSleep()
    $itemAwake.Text = "Stay Awake (Idle): OFF"
    $notify.Text = "RingDesk Background (Sleep Allowed)"
  }
})
$itemStartup.Add_Click({
  if (Test-Path $startupLink) {
    Remove-Item $startupLink -Force -ErrorAction SilentlyContinue
    $itemStartup.Text = "Auto-Start with Windows: OFF"
  } else {
    $ws = New-Object -ComObject WScript.Shell
    $sc = $ws.CreateShortcut($startupLink)
    $sc.TargetPath = "powershell.exe"
    $sc.Arguments = "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$env:LOCALAPPDATA\RingDesk\tray.ps1`""
    $sc.WindowStyle = 7
    $sc.Save()
    $itemStartup.Text = "Auto-Start with Windows: ON"
  }
})
$timer = New-Object System.Windows.Forms.Timer
$timer.Interval = 25000
$timer.Add_Tick({
  if ($script:stayAwake) { [WinPower]::StayAwake() }
  if (-not (Get-RingDeskProcs)) { Start-RingDeskWindow $true }
})
$itemQuit.Add_Click({
  $timer.Stop()
  [WinPower]::AllowSleep()
  Stop-RingDeskBrowser
  $notify.Visible = $false
  $notify.Dispose()
  [System.Windows.Forms.Application]::Exit()
})
$timer.Start()
[WinPower]::StayAwake()
if (-not (Get-RingDeskProcs)) { Start-RingDeskWindow $false }
[System.Windows.Forms.Application]::Run()
