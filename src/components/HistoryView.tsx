import { Trash2 } from 'lucide-react';
import { formatElapsed, getProfileMeta, type RingEventDoc } from '../types';

interface HistoryViewProps {
  events: RingEventDoc[];
  isLoading: boolean;
  onClearHistory: () => void;
  isSignedIn: boolean;
  onSignIn: () => void;
}

export function HistoryView({
  events,
  isLoading,
  onClearHistory,
  isSignedIn,
  onSignIn,
}: HistoryViewProps) {
  const formatTime = (event: RingEventDoc) => {
    if (!event.createdAt) return 'Just now';
    const d = event.createdAt.toDate();
    return d.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[#1E2530]">
        <div>
          <h2 className="font-display text-2xl font-semibold tracking-tight text-white">
            Ring History
          </h2>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Recent times your laptop alarm was triggered from Android or tested locally.
          </p>
        </div>
        {isSignedIn && events.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A3342] bg-[#171C24] px-3 py-2 text-xs font-semibold text-[#CBD5E1] hover:border-[#EF4444]/60 hover:text-[#FCA5A5] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear Log
          </button>
        )}
      </div>

      {!isSignedIn ? (
        <div className="py-16 text-center">
          <p className="text-sm text-[#94A3B8]">
            Sign in with Google to view your synced ring history across devices.
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="mt-5 rounded-lg bg-[#FF5A1F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#E04D18] transition-colors cursor-pointer"
          >
            Sign in with Google
          </button>
        </div>
      ) : isLoading ? (
        <div className="py-14 text-center text-sm text-[#94A3B8]">
          Loading ring history...
        </div>
      ) : events.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-sm text-[#CBD5E1] font-medium">No ring events yet</p>
          <p className="mt-1.5 text-xs text-[#64748B]">
            Run a test ring or tap Ring Laptop on your Android phone to record your first event.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#1A212C]">
          {events.map((evt) => {
            const profile = getProfileMeta(evt.profile);
            return (
              <div
                key={evt.id}
                className="py-4 flex flex-wrap items-center justify-between gap-4 text-sm"
              >
                <div className="min-w-0">
                  <div className="font-medium text-[#F1F5F9]">
                    {evt.source === 'android' ? 'Called from Android' : 'Desktop Test Ring'}
                  </div>
                  <div className="mt-0.5 text-xs text-[#94A3B8]">
                    {profile.label} · {formatTime(evt)}
                  </div>
                </div>
                <div className="font-mono tabular-nums text-xs text-[#CBD5E1]">
                  {formatElapsed(evt.durationSec)}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
