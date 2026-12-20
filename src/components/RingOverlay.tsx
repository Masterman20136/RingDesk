import { useEffect } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { formatElapsed, getProfileMeta, type AlarmProfile, type RingSource } from '../types';

interface RingOverlayProps {
  deviceName: string;
  alarmProfile: AlarmProfile;
  source: RingSource;
  elapsedSec: number;
  autoplayBlocked: boolean;
  onUnlockSound: () => void;
  onStop: () => void;
}

export function RingOverlay({
  deviceName,
  alarmProfile,
  source,
  elapsedSec,
  autoplayBlocked,
  onUnlockSound,
  onStop,
}: RingOverlayProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Escape') {
        e.preventDefault();
        onStop();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onStop]);

  const profile = getProfileMeta(alarmProfile);

  return (
    <div
      role="alertdialog"
      aria-live="assertive"
      aria-label="Laptop locator alarm is ringing"
      className="fixed inset-0 z-50 animate-alert-strobe bg-[#2A0808] flex flex-col items-center justify-center p-6 text-center"
    >
      <div className="relative flex items-center justify-center mb-10">
        <div className="absolute w-64 h-64 rounded-full border-2 border-[#FF5A1F]/70 animate-beacon-ring" />
        <div className="absolute w-64 h-64 rounded-full border-2 border-[#EF4444]/70 animate-beacon-ring-delay" />
        <div className="relative w-28 h-28 rounded-full bg-[#EF4444] flex items-center justify-center border-2 border-white/30">
          <Volume2 className="w-12 h-12 text-white" />
        </div>
      </div>

      <p className="font-mono tabular-nums text-xs text-[#FCA5A5] tracking-wide">
        {source === 'android' ? 'Triggered from Android' : 'Local Test Ring'} · {profile.label}
      </p>
      <h1 className="mt-3 font-display text-4xl sm:text-6xl font-bold tracking-tight text-white text-balance">
        Here is {deviceName}
      </h1>
      <div className="mt-4 font-mono tabular-nums text-3xl sm:text-4xl font-semibold text-[#FECACA]">
        {formatElapsed(elapsedSec)}
      </div>

      <div className="mt-10 flex flex-col sm:flex-row items-center gap-4">
        {autoplayBlocked && (
          <button
            type="button"
            onClick={onUnlockSound}
            className="inline-flex items-center gap-2 rounded-xl bg-white px-7 py-4 text-base font-bold text-[#1A0505] hover:bg-[#F1F5F9] transition-colors cursor-pointer"
          >
            <Volume2 className="w-5 h-5" />
            Play Loud Siren Now
          </button>
        )}
        <button
          type="button"
          onClick={onStop}
          className="inline-flex items-center gap-2.5 rounded-xl bg-[#EF4444] border border-white/25 px-10 py-4 text-base font-bold text-white hover:bg-[#DC2626] transition-colors cursor-pointer"
        >
          <VolumeX className="w-5 h-5" />
          Stop Alarm
        </button>
      </div>

      <p className="mt-6 text-xs text-[#FECACA]/75">
        Press <span className="font-mono text-white">Space</span> or{' '}
        <span className="font-mono text-white">Esc</span> to silence immediately
      </p>
    </div>
  );
}
