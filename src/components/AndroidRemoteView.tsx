import { useState } from 'react';
import { Download, Laptop, Volume2, VolumeX, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { isLikelyInAppBrowser } from '../lib/appUrl';
import {
  ALARM_PROFILES,
  formatElapsed,
  getProfileMeta,
  isDeviceOnline,
  type AlarmProfile,
  type DeviceDoc,
} from '../types';

interface AndroidRemoteViewProps {
  devices: DeviceDoc[];
  selectedDevice: DeviceDoc | null;
  onSelectDevice: (id: string) => void;
  onRing: (profile: AlarmProfile) => void;
  onStop: () => void;
  elapsedSec: number;
  selectedProfile: AlarmProfile;
  onSelectProfile: (profile: AlarmProfile) => void;
  onSignIn: () => void;
  isSignedIn: boolean;
  isBusy: boolean;
  highlightInstall?: boolean;
}

export function AndroidRemoteView({
  devices,
  selectedDevice,
  onSelectDevice,
  onRing,
  onStop,
  elapsedSec,
  selectedProfile,
  onSelectProfile,
  onSignIn,
  isSignedIn,
  isBusy,
  highlightInstall = false,
}: AndroidRemoteViewProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showManualSteps, setShowManualSteps] = useState(highlightInstall);
  const [installDismissed, setInstallDismissed] = useState<boolean>(() => {
    if (highlightInstall) return false;
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem('ringdesk_install_banner_dismissed') === '1';
  });
  const inAppBrowser = isLikelyInAppBrowser();

  const dismissInstallBanner = () => {
    setInstallDismissed(true);
    try {
      window.localStorage.setItem('ringdesk_install_banner_dismissed', '1');
    } catch {
      // Ignore storage failures
    }
  };

  const isRinging = selectedDevice ? selectedDevice.isRinging : false;
  const online = selectedDevice ? isDeviceOnline(selectedDevice.lastSeenAt) : false;
  const activeProfile = getProfileMeta(selectedProfile);

  const triggerHaptic = (pattern: number | number[]) => {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(pattern);
      }
    } catch {
      // Ignore vibration unsupported
    }
  };

  const handlePrimaryTap = () => {
    if (isRinging) {
      triggerHaptic(60);
      onStop();
    } else {
      triggerHaptic([120, 60, 120]);
      onRing(selectedProfile);
    }
  };

  const handleInstallClick = async () => {
    if (isInstallable) {
      const ok = await install();
      if (!ok) setShowManualSteps(true);
    } else {
      setShowManualSteps((prev) => !prev);
    }
  };

  return (
    <div className="w-full flex flex-col items-center justify-center">
      <div className="w-full max-w-md min-h-[calc(100dvh-110px)] md:min-h-0 md:border md:border-[#222934] md:bg-[#0D1015] md:rounded-[2rem] md:p-7 flex flex-col justify-between py-4 px-2">
        {/* Top device readout + prominent Android install prompt */}
        <div className="w-full space-y-3.5">
          {!isInstalled && !installDismissed && (
            <div
              onClick={() => {
                if (isInstallable) void handleInstallClick();
              }}
              className={`rounded-xl border p-3.5 space-y-2.5 ${
                isInstallable ? 'cursor-pointer' : ''
              } ${
                highlightInstall
                  ? 'border-[#FF5A1F]/70 bg-[#FF5A1F]/10'
                  : 'border-[#222934] bg-[#11151B]'
              }`}
            >
              <div className="flex items-center justify-between gap-2.5">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white">
                    {isInstallable
                      ? 'Install RingDesk on Android'
                      : 'Add RingDesk to Home Screen'}
                  </div>
                  <div className="text-[11px] text-[#94A3B8] truncate">
                    {inAppBrowser
                      ? 'Open this page in Chrome to install the app.'
                      : 'Tap Install to put RingDesk on your phone.'}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      void handleInstallClick();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF5A1F] px-3 py-2 text-xs font-semibold text-white hover:bg-[#E04D18] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    {isInstallable ? 'Install Now' : 'How'}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      dismissInstallBanner();
                    }}
                    aria-label="Hide install banner"
                    className="p-2 rounded-lg text-[#94A3B8] hover:text-white transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {showManualSteps && !isInstallable && (
                <ol className="pt-2 border-t border-[#222934] space-y-1 text-[11px] text-[#CBD5E1] leading-relaxed list-decimal list-inside">
                  {isIOS ? (
                    <>
                      <li>Tap the <strong className="text-white">Share</strong> button in Safari.</li>
                      <li>Choose <strong className="text-white">Add to Home Screen</strong>.</li>
                    </>
                  ) : (
                    <>
                      {inAppBrowser && (
                        <li>
                          Tap <strong className="text-white">⋮</strong> and choose{' '}
                          <strong className="text-white">Open in Chrome</strong> first.
                        </li>
                      )}
                      <li>
                        Tap Chrome's <strong className="text-white">⋮</strong> menu (top right).
                      </li>
                      <li>
                        Tap <strong className="text-white">Install app</strong> (or{' '}
                        <strong className="text-white">Add to Home screen</strong>).
                      </li>
                    </>
                  )}
                </ol>
              )}
            </div>
          )}

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
              <Laptop className="w-3.5 h-3.5 text-[#CBD5E1]" />
              <span className="truncate font-medium text-[#E2E8F0]">
                {selectedDevice ? selectedDevice.name : 'No laptop paired yet'}
              </span>
            </div>
            <span
              className={`text-xs font-medium shrink-0 ${
                !selectedDevice
                  ? 'text-[#94A3B8]'
                  : isRinging
                    ? 'text-[#EF4444]'
                    : online
                      ? 'text-[#10B981]'
                      : 'text-[#F59E0B]'
              }`}
            >
              {!selectedDevice
                ? 'Not linked'
                : isRinging
                  ? '● Ringing'
                  : online
                    ? '● Ready'
                    : '● Standby'}
            </span>
          </div>

          {devices.length > 1 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {devices.map((dev) => (
                <button
                  key={dev.id}
                  type="button"
                  onClick={() => onSelectDevice(dev.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedDevice?.id === dev.id
                      ? 'bg-[#1E2530] text-white'
                      : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  {dev.name}
                </button>
              ))}
            </div>
          )}

          {!isSignedIn ? (
            <div className="border border-[#222934] bg-[#11151B] rounded-xl p-4 text-center space-y-3">
              <p className="text-xs text-[#CBD5E1] leading-relaxed">
                Sign in with the same <strong className="text-white">Gmail account</strong> used on your laptop. Tapping <strong className="text-white">Ring Laptop</strong> will sound the alarm on your laptop only—never on this phone. Your account is strictly private.
              </p>
              <button
                type="button"
                onClick={onSignIn}
                className="w-full min-h-[44px] rounded-lg bg-[#FF5A1F] text-sm font-semibold text-white hover:bg-[#E04D18] transition-colors cursor-pointer"
              >
                Sign in with Gmail
              </button>
            </div>
          ) : (
            !selectedDevice && (
              <div className="border border-[#222934] bg-[#11151B] rounded-xl p-4 text-center space-y-2.5">
                <p className="text-xs font-semibold text-white">Almost ready — add your laptop</p>
                <p className="text-xs text-[#94A3B8] leading-relaxed">
                  Open <strong className="text-[#CBD5E1]">RingDesk</strong> on your Windows laptop and sign in with this same Google account. It pairs automatically.
                </p>
                <a
                  href="https://github.com/Masterman20136/RingDesk/releases/latest"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 w-full min-h-[40px] rounded-lg border border-[#2A3342] bg-[#171C24] text-xs font-semibold text-white hover:border-[#FF5A1F]/60 transition-colors"
                >
                  <Download className="w-3.5 h-3.5 text-[#FF5A1F]" />
                  Windows Desktop App (.exe)
                </a>
              </div>
            )
          )}
        </div>

        {/* Center / Lower thumb zone giant siren button */}
        <div className="my-9 flex flex-col items-center justify-center">
          <div className="relative flex items-center justify-center">
            {isRinging && (
              <>
                <div className="absolute w-60 h-60 rounded-full border-2 border-[#EF4444]/80 animate-beacon-ring pointer-events-none" />
                <div className="absolute w-60 h-60 rounded-full border-2 border-[#FF5A1F]/60 animate-beacon-ring-delay pointer-events-none" />
              </>
            )}

            <button
              type="button"
              onClick={handlePrimaryTap}
              disabled={isBusy || (isSignedIn && !selectedDevice)}
              className={`relative z-10 w-56 h-56 sm:w-60 sm:h-60 rounded-full flex flex-col items-center justify-center gap-2.5 transition-transform duration-150 active:scale-[0.96] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer border-2 ${
                isRinging
                  ? 'bg-[#EF4444] border-[#FCA5A5]/50 text-white'
                  : 'bg-[#FF5A1F] border-[#FF9066]/45 text-white hover:bg-[#EA4F17]'
              }`}
            >
              {isRinging ? (
                <>
                  <VolumeX className="w-12 h-12" />
                  <span className="font-display text-xl font-bold tracking-tight">
                    Stop Alarm
                  </span>
                  <span className="font-mono tabular-nums text-xs text-white/90">
                    {formatElapsed(elapsedSec)}
                  </span>
                </>
              ) : (
                <>
                  <Volume2 className="w-12 h-12" />
                  <span className="font-display text-xl font-bold tracking-tight">
                    Ring Laptop
                  </span>
                  <span className="text-xs text-white/85">
                    Tap for loud siren
                  </span>
                </>
              )}
            </button>
          </div>

          <p className="mt-7 text-xs text-[#94A3B8] text-center max-w-xs leading-relaxed">
            {isRinging
              ? online
                ? `Playing ${activeProfile.label} loudly on ${selectedDevice?.name ?? 'your laptop'}. Tap above to silence.`
                : `Ring queued for ${selectedDevice?.name ?? 'your laptop'} — it will ring loudly the instant the laptop wakes up or reconnects.`
              : isSignedIn && selectedDevice && !online
                ? 'Laptop appears offline or asleep. Tap anyway to queue an instant loud ring for when it wakes up.'
                : `Plays ${activeProfile.label} (${activeProfile.freqLabel}) at maximum speaker volume.`}
          </p>
        </div>

        {/* Bottom compact alarm profile selector */}
        <div className="w-full pt-4 border-t border-[#1D2430]">
          <div className="text-xs text-[#94A3B8] mb-2.5">Alarm sound</div>
          <div className="grid grid-cols-2 gap-1.5">
            {ALARM_PROFILES.map((item) => {
              const active = selectedProfile === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectProfile(item.id)}
                  className={`min-h-[44px] px-3 py-2 rounded-lg text-left transition-colors cursor-pointer border ${
                    active
                      ? 'bg-[#171C24] border-[#FF5A1F]/70 text-white'
                      : 'bg-transparent border-[#1F2632] text-[#94A3B8] hover:text-white hover:border-[#2E3848]'
                  }`}
                >
                  <div className="text-xs font-semibold truncate">{item.label}</div>
                  <div className="font-mono text-[10px] text-[#64748B] truncate mt-0.5">
                    {item.freqLabel}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
