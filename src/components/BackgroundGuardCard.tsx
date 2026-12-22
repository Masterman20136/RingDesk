import { Bell, Download, Monitor, Power, ShieldCheck } from 'lucide-react';
import { downloadDesktopLauncher, getDefaultPublicUrl } from '../lib/appUrl';

interface BackgroundGuardCardProps {
  systemEnabled: boolean;
  isWakeLockActive: boolean;
  isKeepAliveActive: boolean;
  notificationPermission: NotificationPermission | 'unsupported';
  onToggleSystem: () => void;
  onToggleWakeLock: () => void;
  onToggleKeepAlive: () => void;
  onRequestNotifications: () => void;
  onCopyToast: (msg: string) => void;
}

export function BackgroundGuardCard({
  systemEnabled,
  isWakeLockActive,
  isKeepAliveActive,
  notificationPermission,
  onToggleSystem,
  onToggleWakeLock,
  onToggleKeepAlive,
  onRequestNotifications,
  onCopyToast,
}: BackgroundGuardCardProps) {
  const publicUrl = getDefaultPublicUrl();

  const handleDownload = (os: 'mac' | 'linux') => {
    const file = downloadDesktopLauncher(os, publicUrl);
    onCopyToast(`${file} downloaded`);
  };

  return (
    <div className="border border-[#222934] bg-[#11151B] rounded-2xl p-6 space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="font-display text-base font-semibold text-white">
            Background Service & Sleep
          </h3>
          <p className="mt-1 text-xs text-[#94A3B8] leading-relaxed">
            Keep RingDesk running in Windows Task Manager & System Tray even when you close the window, with one-click ON/OFF control.
          </p>
        </div>
        <ShieldCheck
          className={`w-4 h-4 shrink-0 mt-0.5 ${
            systemEnabled ? 'text-[#10B981]' : 'text-[#64748B]'
          }`}
        />
      </div>

      {/* Prominent Master ON/OFF switch */}
      <button
        type="button"
        onClick={onToggleSystem}
        className={`w-full min-h-[48px] rounded-xl px-4 py-3 flex items-center justify-between gap-3 border transition-colors cursor-pointer ${
          systemEnabled
            ? 'bg-[#10B981]/12 border-[#10B981]/50 text-white hover:bg-[#10B981]/20'
            : 'bg-[#171C24] border-[#2A3342] text-[#CBD5E1] hover:border-[#FF5A1F]/50'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <Power
            className={`w-4 h-4 ${systemEnabled ? 'text-[#10B981]' : 'text-[#94A3B8]'}`}
          />
          <div className="text-left">
            <div className="text-sm font-semibold">
              {systemEnabled ? 'RingDesk Receiver: ON' : 'RingDesk Receiver: OFF'}
            </div>
            <div className="text-[11px] text-[#94A3B8]">
              {systemEnabled
                ? 'Listening for Android rings. Tap to pause.'
                : 'Paused. Tap to turn on & arm speakers.'}
            </div>
          </div>
        </div>
        <span
          className={`text-xs font-mono font-semibold ${
            systemEnabled ? 'text-[#6EE7B7]' : 'text-[#94A3B8]'
          }`}
        >
          {systemEnabled ? 'ON' : 'OFF'}
        </span>
      </button>

      {/* Live browser guard toggles */}
      <div className="divide-y divide-[#1D2430]">
        <div className="py-3 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="text-sm font-medium text-[#F1F5F9]">Prevent Idle Sleep</div>
            <div className="text-xs text-[#94A3B8]">
              Stops auto-sleep while left idle (does not block manual Sleep).
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleWakeLock}
            className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
              isWakeLockActive
                ? 'bg-[#10B981]/15 border-[#10B981]/50 text-[#6EE7B7]'
                : 'bg-[#171C24] border-[#2A3342] text-[#CBD5E1] hover:text-white'
            }`}
          >
            {isWakeLockActive ? 'ON' : 'OFF'}
          </button>
        </div>

        <div className="py-3 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="text-sm font-medium text-[#F1F5F9]">Background Tab Guard</div>
            <div className="text-xs text-[#94A3B8]">
              Silent keep-alive audio stops browsers from freezing this tab.
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleKeepAlive}
            className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
              isKeepAliveActive
                ? 'bg-[#10B981]/15 border-[#10B981]/50 text-[#6EE7B7]'
                : 'bg-[#171C24] border-[#2A3342] text-[#CBD5E1] hover:text-white'
            }`}
          >
            {isKeepAliveActive ? 'ON' : 'OFF'}
          </button>
        </div>

        <div className="py-3 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="text-sm font-medium text-[#F1F5F9]">System Ring Alerts</div>
            <div className="text-xs text-[#94A3B8]">
              Pop up an OS alert when ringing behind other apps.
            </div>
          </div>
          <button
            type="button"
            onClick={onRequestNotifications}
            disabled={
              notificationPermission === 'granted' ||
              notificationPermission === 'unsupported'
            }
            className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 border inline-flex items-center gap-1.5 ${
              notificationPermission === 'granted'
                ? 'bg-[#10B981]/15 border-[#10B981]/50 text-[#6EE7B7] cursor-default'
                : notificationPermission === 'unsupported'
                  ? 'bg-[#171C24] border-[#222934] text-[#64748B] cursor-not-allowed'
                  : 'bg-[#171C24] border-[#2A3342] text-[#CBD5E1] hover:text-white cursor-pointer'
            }`}
          >
            <Bell className="w-3 h-3" />
            {notificationPermission === 'granted'
              ? 'ON'
              : notificationPermission === 'denied'
                ? 'Blocked'
                : notificationPermission === 'unsupported'
                  ? 'N/A'
                  : 'Allow'}
          </button>
        </div>
      </div>

      {/* Windows Desktop App (.exe) — WhatsApp/Edge style hidden tray */}
      <div className="pt-2 space-y-2.5">
        <div className="flex items-center gap-1.5 text-xs text-[#CBD5E1] font-medium">
          <Monitor className="w-3.5 h-3.5 text-[#FF5A1F]" />
          <span>Windows Desktop App (Hidden Tray, No Taskbar Icon)</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href="https://github.com/Masterman20136/RingDesk/releases/latest"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF5A1F] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#E04D18] transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Download Desktop App (.exe)
          </a>
          <button
            type="button"
            onClick={() => handleDownload('mac')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A3342] bg-[#171C24] px-3 py-2 text-xs font-semibold text-[#E2E8F0] hover:border-[#FF5A1F]/60 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            macOS
          </button>
          <button
            type="button"
            onClick={() => handleDownload('linux')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A3342] bg-[#171C24] px-3 py-2 text-xs font-semibold text-[#E2E8F0] hover:border-[#FF5A1F]/60 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Linux
          </button>
        </div>
        <p className="text-[11px] text-[#94A3B8] leading-relaxed">
          Tiny <strong className="text-[#CBD5E1]">~5 MB</strong> Windows app (uses built-in WebView2, not Electron) that works like <strong className="text-[#CBD5E1]">WhatsApp</strong> and <strong className="text-[#CBD5E1]">Edge</strong>: closing the window hides RingDesk straight into the <strong className="text-[#CBD5E1]">System Tray</strong> near your clock with <strong className="text-[#CBD5E1]">no taskbar icon</strong>.
        </p>
        <ol className="space-y-1 text-[11px] text-[#CBD5E1] leading-relaxed list-decimal list-inside rounded-xl border border-[#1E2530] bg-[#0D1015] p-3">
          <li>
            Click <strong className="text-white">Download Desktop App (.exe)</strong> → download{' '}
            <strong className="text-white">RingDesk-Setup.exe</strong> (under <em>Assets</em>).
          </li>
          <li>
            Open the file. If Windows shows <strong className="text-white">&ldquo;Windows protected your PC&rdquo;</strong>, click{' '}
            <strong className="text-white">More info → Run anyway</strong> (do not click <em>Don&apos;t run</em>).
          </li>
          <li>
            Finish the installer, open <strong className="text-white">RingDesk</strong>, and sign in once with your <strong className="text-white">Google account</strong>.
          </li>
          <li>
            Close the window (<strong className="text-white">×</strong>) anytime—it stays hidden in the <strong className="text-white">System Tray</strong> (no taskbar icon). Right-click the tray icon near your clock for{' '}
            <strong className="text-white">Stay Awake</strong>, <strong className="text-white">Start with Windows (Hidden)</strong>, or <strong className="text-white">Quit Completely</strong>.
          </li>
        </ol>
      </div>

      {/* Honest OS hardware limits + Windows lid-closed & Wi-Fi setup */}
      <div className="pt-4 border-t border-[#1D2430] space-y-3 text-xs">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-4">
            <span className="text-[#CBD5E1]">Window closed (Tray ON)</span>
            <span className="text-[#10B981] font-medium whitespace-nowrap">Works automatically</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-[#CBD5E1]">Screen locked / Screen off</span>
            <span className="text-[#10B981] font-medium whitespace-nowrap">Works with Tray ON</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-[#CBD5E1]">Lid closed (after setup below)</span>
            <span className="text-[#10B981] font-medium whitespace-nowrap">Works while plugged in</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-[#CBD5E1]">Manual &ldquo;Sleep&rdquo; mode</span>
            <span className="text-[#F59E0B] font-medium whitespace-nowrap">Windows pauses apps</span>
          </div>
        </div>

        <div className="space-y-3">
          {/* Option 1 — Preferred / Recommended */}
          <div className="rounded-xl border border-[#10B981]/50 bg-[#10B981]/8 p-3.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-white">
                Option 1: Keep Wi-Fi Active When Closing the Lid
              </div>
              <span className="text-[10px] font-semibold uppercase tracking-wide text-[#6EE7B7]">
                Recommended
              </span>
            </div>
            <p className="text-[11px] text-[#CBD5E1] leading-relaxed">
              Best for RingDesk, downloads &amp; background tasks—configures Windows to turn off only the display rather than sleeping:
            </p>
            <ol className="space-y-1 text-[11px] text-[#CBD5E1] leading-relaxed list-decimal list-inside">
              <li>
                Open the Start Menu, type <strong className="text-white">Control Panel</strong>, and press Enter.
              </li>
              <li>
                Go to <strong className="text-white">Hardware and Sound → Power Options → Choose what closing the lid does</strong> (on the left sidebar).
              </li>
              <li>
                Next to <strong className="text-white">When I close the lid</strong>, set the <strong className="text-white">Plugged in</strong> dropdown to <strong className="text-white">Do nothing</strong> (you can leave <em>On battery</em> set to <em>Sleep</em> to save battery).
              </li>
              <li>
                Click <strong className="text-white">Save changes</strong>.
              </li>
            </ol>
          </div>

          {/* Option 2 — Secondary */}
          <div className="rounded-xl border border-[#1E2530] bg-[#0D1015] p-3.5 space-y-2">
            <div className="text-xs font-semibold text-[#CBD5E1]">
              Option 2: Allow Wi-Fi During Modern Standby (Connected Sleep)
            </div>
            <p className="text-[11px] text-[#94A3B8] leading-relaxed">
              Modern Windows 10 and 11 laptops use Modern Standby (S0 Low Power Idle), which allows the Wi-Fi card to stay connected during sleep if enabled:
            </p>
            <ol className="space-y-1 text-[11px] text-[#94A3B8] leading-relaxed list-decimal list-inside">
              <li>
                Open <strong className="text-[#CBD5E1]">Settings (Win + I) → System → Power &amp; battery</strong>.
              </li>
              <li>
                Look for a setting under <strong className="text-[#CBD5E1]">Screen and sleep</strong> or <strong className="text-[#CBD5E1]">Power</strong> labeled <strong className="text-[#CBD5E1]">Network connection</strong> (or <em>When my PC is asleep and on battery power, disconnect from the network</em>) and set it to <strong className="text-[#CBD5E1]">Always</strong> or <strong className="text-[#CBD5E1]">Never</strong> (depending on the phrasing on your Windows build).
              </li>
            </ol>
            <p className="text-[11px] text-[#64748B] leading-relaxed">
              Note: If you do not see this option, your laptop uses traditional S3 sleep, which physically cuts power to the Wi-Fi card during sleep.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
