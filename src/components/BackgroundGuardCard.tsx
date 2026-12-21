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

  const handleDownload = (
    os: 'windows' | 'windows-awake' | 'windows-tray' | 'windows-stop' | 'mac' | 'linux'
  ) => {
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

      {/* Windows Task Manager / System Tray Service downloads */}
      <div className="pt-2 space-y-2.5">
        <div className="flex items-center gap-1.5 text-xs text-[#CBD5E1] font-medium">
          <Monitor className="w-3.5 h-3.5 text-[#FF5A1F]" />
          <span>Run in Background (Task Manager & System Tray)</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleDownload('windows-tray')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF5A1F] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#E04D18] transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Windows Tray Service (.bat)
          </button>
          <button
            type="button"
            onClick={() => handleDownload('windows-stop')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/10 px-3 py-2 text-xs font-semibold text-[#FCA5A5] hover:bg-[#EF4444]/20 transition-colors cursor-pointer"
          >
            <Power className="w-3.5 h-3.5" />
            Turn OFF (.bat)
          </button>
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
          <strong className="text-[#CBD5E1]">Windows Tray Service</strong> keeps RingDesk alive in Task Manager (and unlocks loud audio automatically)—even if you close the window. Right-click the shield icon near your clock to toggle <strong className="text-[#CBD5E1]">Stay Awake</strong>, <strong className="text-[#CBD5E1]">Auto-Start</strong>, or <strong className="text-[#CBD5E1]">Quit</strong>.
        </p>
      </div>

      {/* Honest OS hardware limits */}
      <div className="pt-4 border-t border-[#1D2430] space-y-2 text-xs">
        <div className="flex items-center justify-between gap-4">
          <span className="text-[#CBD5E1]">Window closed (Tray ON)</span>
          <span className="text-[#10B981] font-medium whitespace-nowrap">Works automatically</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-[#CBD5E1]">Screen off / Idle laptop</span>
          <span className="text-[#10B981] font-medium whitespace-nowrap">Works with Tray ON</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-[#CBD5E1]">Manual Sleep / Lid closed</span>
          <span className="text-[#F59E0B] font-medium whitespace-nowrap">Windows hardware limit</span>
        </div>
        <p className="pt-1 text-[11px] text-[#64748B] leading-relaxed">
          Clicking <strong>Sleep</strong> or closing your lid cuts power to Wi-Fi and speakers—no app can ring while suspended. To leave the lid shut safely while plugged in, set <em>Control Panel → Power Options → Choose what closing the lid does → Plugged in: Do nothing</em>.
        </p>
      </div>
    </div>
  );
}
