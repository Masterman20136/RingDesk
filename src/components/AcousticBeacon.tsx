import { Volume2, VolumeX } from 'lucide-react';
import { formatElapsed, getProfileMeta, type AlarmProfile } from '../types';

interface AcousticBeaconProps {
  deviceName: string;
  systemEnabled?: boolean;
  isArmed: boolean;
  isRinging: boolean;
  elapsedSec: number;
  alarmProfile: AlarmProfile;
  volume: number;
  isOnline: boolean;
  isWakeLockActive: boolean;
  isKeepAliveActive: boolean;
  onArm: () => void;
  onStop: () => void;
  onTestRing: () => void;
}

export function AcousticBeacon({
  deviceName,
  systemEnabled = true,
  isArmed,
  isRinging,
  elapsedSec,
  alarmProfile,
  volume,
  isOnline,
  isWakeLockActive,
  isKeepAliveActive,
  onArm,
  onStop,
  onTestRing,
}: AcousticBeaconProps) {
  const profile = getProfileMeta(alarmProfile);
  const volumePct = Math.round(volume * 100);

  return (
    <div className="relative border border-[#222934] bg-[#11151B] rounded-2xl p-6 lg:p-8 flex flex-col justify-between overflow-hidden min-h-[380px]">
      {/* Top quiet metadata bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 z-10">
        <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
          <span
            className={`font-medium ${
              !systemEnabled
                ? 'text-[#64748B]'
                : isRinging
                  ? 'text-[#EF4444]'
                  : isArmed
                    ? 'text-[#10B981]'
                    : 'text-[#F59E0B]'
            }`}
          >
            {!systemEnabled
              ? '● System OFF (Paused)'
              : isRinging
                ? '● Alarm Active'
                : isArmed
                  ? '● Speaker Armed'
                  : '● Click Arm to Unlock Sound'}
          </span>
          <span aria-hidden="true">·</span>
          <span>{isOnline ? 'Connected' : 'Offline'}</span>
        </div>

        <div className="font-mono tabular-nums text-xs text-[#94A3B8]">
          {profile.freqLabel} · {volumePct}%
        </div>
      </div>

      {/* Central Radar / Acoustic Beacon */}
      <div className="relative flex flex-col items-center justify-center py-12 my-auto">
        <div className="relative w-52 h-52 sm:w-60 sm:h-60 flex items-center justify-center">
          {/* Concentric static measurement rings */}
          <div className="absolute inset-0 rounded-full border border-[#222934]" />
          <div className="absolute inset-6 rounded-full border border-[#1E2530]" />
          <div className="absolute inset-12 rounded-full border border-[#222934]" />

          {/* Expanding acoustic waves when ringing or armed */}
          {isRinging && (
            <>
              <div className="absolute inset-4 rounded-full border-2 border-[#EF4444] animate-beacon-ring" />
              <div className="absolute inset-4 rounded-full border-2 border-[#FF5A1F] animate-beacon-ring-delay" />
              <div className="absolute inset-4 rounded-full border-2 border-[#EF4444] animate-beacon-ring-delay-2" />
            </>
          )}

          {/* Core interactive button */}
          <button
            type="button"
            onClick={isRinging ? onStop : systemEnabled && isArmed ? onTestRing : onArm}
            className={`relative z-10 w-32 h-32 rounded-full flex flex-col items-center justify-center gap-1.5 transition-transform duration-150 active:scale-95 cursor-pointer border ${
              !systemEnabled
                ? 'bg-[#171C24] border-[#334155] text-[#CBD5E1] hover:border-[#10B981]/60 hover:text-white'
                : isRinging
                  ? 'bg-[#EF4444] border-[#FCA5A5]/40 text-white'
                  : isArmed
                    ? 'bg-[#171C24] border-[#FF5A1F]/70 text-white hover:bg-[#1E2430]'
                    : 'bg-[#FF5A1F] border-[#FF855A]/50 text-white hover:bg-[#E04D18]'
            }`}
          >
            {!systemEnabled ? (
              <>
                <VolumeX className="w-7 h-7 text-[#64748B]" />
                <span className="font-display text-xs font-semibold tracking-wide">
                  Turn ON
                </span>
              </>
            ) : isRinging ? (
              <>
                <VolumeX className="w-7 h-7" />
                <span className="font-display text-xs font-semibold tracking-wide">
                  Stop Ring
                </span>
              </>
            ) : isArmed ? (
              <>
                <Volume2 className="w-7 h-7 text-[#FF5A1F]" />
                <span className="font-display text-xs font-semibold tracking-wide">
                  Test Ring
                </span>
              </>
            ) : (
              <>
                <Volume2 className="w-7 h-7" />
                <span className="font-display text-xs font-semibold tracking-wide">
                  Arm Speaker
                </span>
              </>
            )}
          </button>
        </div>

        <h2 className="mt-6 font-display text-2xl font-semibold tracking-tight text-white text-center text-balance">
          {!systemEnabled
            ? `${deviceName} is paused`
            : isRinging
              ? `${deviceName} is ringing`
              : deviceName}
        </h2>
        <p className="mt-1.5 text-sm text-[#94A3B8] text-center max-w-md">
          {!systemEnabled
            ? 'Receiver is turned OFF. Normal sleep is allowed and remote rings are paused until you turn it back ON.'
            : isRinging
              ? `Active for ${formatElapsed(elapsedSec)} using ${profile.label}. Press Space or click Stop.`
              : isArmed
                ? `${profile.label} ready at ${volumePct}% output. Tap Ring Laptop on your Android phone anytime.`
                : 'Click Arm Speaker once so your browser permits instant loud audio when your phone calls.'}
        </p>
      </div>

      {/* Bottom unboxed readiness strip */}
      <div className="pt-4 border-t border-[#1D2430] flex flex-wrap items-center justify-between gap-3 text-xs text-[#94A3B8]">
        <span>
          Stay Awake: <strong className="text-[#E2E8F0] font-medium">{isWakeLockActive ? 'Active' : 'Off'}</strong>
          <span className="mx-2" aria-hidden="true">·</span>
          Tab Guard: <strong className="text-[#E2E8F0] font-medium">{isKeepAliveActive ? 'Protected' : 'Off'}</strong>
        </span>
        <span className="font-mono tabular-nums text-[#94A3B8]">
          {isRinging ? formatElapsed(elapsedSec) : '00:00'}
        </span>
      </div>
    </div>
  );
}
