import { Bell, Download, Monitor, ShieldCheck } from 'lucide-react';
import { downloadDesktopLauncher, getDefaultPublicUrl } from '../lib/appUrl';

interface BackgroundGuardCardProps {
  isWakeLockActive: boolean;
  isKeepAliveActive: boolean;
  notificationPermission: NotificationPermission | 'unsupported';
  onToggleWakeLock: () => void;
  onToggleKeepAlive: () => void;
  onRequestNotifications: () => void;
  onCopyToast: (msg: string) => void;
}

export function BackgroundGuardCard({
  isWakeLockActive,
  isKeepAliveActive,
  notificationPermission,
  onToggleWakeLock,
  onToggleKeepAlive,
  onRequestNotifications,
  onCopyToast,
}: BackgroundGuardCardProps) {
  const publicUrl = getDefaultPublicUrl();

  const handleDownloadWindowsLauncher = () => {
    const file = downloadDesktopLauncher('windows', publicUrl);
    onCopyToast(`${file} downloaded`);
  };

  const handleDownloadAwakeLauncher = () => {
    const file = downloadDesktopLauncher('windows-awake', publicUrl);
    onCopyToast(`${file} downloaded`);
  };

  const handleDownloadMacLauncher = () => {
    const file = downloadDesktopLauncher('mac', publicUrl);
    onCopyToast(`${file} downloaded`);
  };

  const handleDownloadLinuxDesktop = () => {
    const file = downloadDesktopLauncher('linux', publicUrl);
    onCopyToast(`${file} downloaded`);
  };

  return (
    <div className="border border-[#222934] bg-[#11151B] rounded-2xl p-6 space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="font-display text-base font-semibold text-white">
            Background & Sleep Protection
          </h3>
          <p className="mt-1 text-xs text-[#94A3B8] leading-relaxed">
            Keep RingDesk listening when minimized, prevent idle sleep while plugged in, and auto-launch on login.
          </p>
        </div>
        <ShieldCheck className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
      </div>

      {/* Live protection toggles */}
      <div className="divide-y divide-[#1D2430]">
        <div className="py-3 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="text-sm font-medium text-[#F1F5F9]">Prevent Idle Sleep</div>
            <div className="text-xs text-[#94A3B8]">
              Uses Screen Wake Lock so your laptop stays awake while armed.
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
            {isWakeLockActive ? 'Active' : 'Enable'}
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
            {isKeepAliveActive ? 'Active' : 'Enable'}
          </button>
        </div>

        <div className="py-3 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="text-sm font-medium text-[#F1F5F9]">System Ring Alerts</div>
            <div className="text-xs text-[#94A3B8]">
              Pop up a persistent OS alert if RingDesk is minimized behind other apps.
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
              ? 'Enabled'
              : notificationPermission === 'denied'
                ? 'Blocked'
                : notificationPermission === 'unsupported'
                  ? 'Unavailable'
                  : 'Allow'}
          </button>
        </div>
      </div>

      {/* Auto-start desktop background launcher downloads */}
      <div className="pt-2 space-y-2.5">
        <div className="flex items-center gap-1.5 text-xs text-[#94A3B8]">
          <Monitor className="w-3.5 h-3.5" />
          <span>Auto-launch at login (keeps RingDesk running in background)</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleDownloadWindowsLauncher}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A3342] bg-[#171C24] px-3 py-2 text-xs font-semibold text-[#E2E8F0] hover:border-[#FF5A1F]/60 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#FF5A1F]" />
            Windows (.bat)
          </button>
          <button
            type="button"
            onClick={handleDownloadAwakeLauncher}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#10B981]/50 bg-[#10B981]/10 px-3 py-2 text-xs font-semibold text-[#6EE7B7] hover:bg-[#10B981]/20 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Windows Always-Awake (.bat)
          </button>
          <button
            type="button"
            onClick={handleDownloadMacLauncher}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A3342] bg-[#171C24] px-3 py-2 text-xs font-semibold text-[#E2E8F0] hover:border-[#FF5A1F]/60 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#FF5A1F]" />
            macOS (.command)
          </button>
          <button
            type="button"
            onClick={handleDownloadLinuxDesktop}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A3342] bg-[#171C24] px-3 py-2 text-xs font-semibold text-[#E2E8F0] hover:border-[#FF5A1F]/60 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#FF5A1F]" />
            Linux (.desktop)
          </button>
        </div>
      </div>

      {/* Honest OS power state compatibility table */}
      <div className="pt-4 border-t border-[#1D2430] space-y-2 text-xs">
        <div className="flex items-center justify-between gap-4">
          <span className="text-[#CBD5E1]">Minimized / Background tab</span>
          <span className="text-[#10B981] font-medium whitespace-nowrap">Works automatically</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-[#CBD5E1]">Idle laptop (lid open)</span>
          <span className="text-[#10B981] font-medium whitespace-nowrap">Works with Stay Awake</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-[#CBD5E1]">Deep sleep / Lid closed / Off</span>
          <span className="text-[#F59E0B] font-medium whitespace-nowrap">OS hardware limit</span>
        </div>
        <p className="pt-1.5 text-[11px] text-[#64748B] leading-relaxed">
          Browsers cannot wake a computer from full OS sleep or shutdown because hardware suspends Wi-Fi and speakers. For round-the-clock reachability, keep your laptop plugged in with Sleep set to Never and Stay Awake enabled.
        </p>
      </div>
    </div>
  );
}
