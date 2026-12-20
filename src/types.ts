import type { Timestamp } from 'firebase/firestore';

export type AlarmProfile = 'siren' | 'klaxon' | 'sonar' | 'escalating';

export type RingSource = 'none' | 'android' | 'desktop-test';

export type EventSource = 'android' | 'desktop-test';

export type AppView = 'station' | 'remote' | 'history';

export interface DeviceDoc {
  id: string;
  ownerId: string;
  name: string;
  alarmProfile: AlarmProfile;
  volume: number;
  isRinging: boolean;
  lastRingSource: RingSource;
  ringSessionId: string;
  ringStartedAt: Timestamp | null;
  lastSeenAt: Timestamp | null;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface RingEventDoc {
  id: string;
  ownerId: string;
  deviceId: string;
  profile: AlarmProfile;
  source: EventSource;
  durationSec: number;
  createdAt: Timestamp | null;
}

export interface AlarmProfileMeta {
  id: AlarmProfile;
  label: string;
  freqLabel: string;
  summary: string;
}

export const ALARM_PROFILES: AlarmProfileMeta[] = [
  {
    id: 'siren',
    label: 'Air Horn Siren',
    freqLabel: '620–1920 Hz',
    summary: 'Sweeping dual-oscillator siren built to cut through walls.',
  },
  {
    id: 'klaxon',
    label: 'Emergency Klaxon',
    freqLabel: '520 / 740 Hz',
    summary: 'Harsh rhythmic horn blasts with maximum presence.',
  },
  {
    id: 'sonar',
    label: 'Sonar Piercer',
    freqLabel: '2400–3100 Hz',
    summary: 'High-frequency radar pings audible inside bags or cushions.',
  },
  {
    id: 'escalating',
    label: 'Escalating Alarm',
    freqLabel: '880–2640 Hz',
    summary: 'Rapid triad pulse that climbs in urgency and pitch.',
  },
];

export const DEVICE_NAME_MAX_LENGTH = 48;
export const VOLUME_MIN = 0.25;
export const VOLUME_MAX = 1.0;

export function getProfileMeta(id: AlarmProfile): AlarmProfileMeta {
  return ALARM_PROFILES.find((p) => p.id === id) ?? ALARM_PROFILES[0];
}

export function sanitizeDeviceName(raw: string): string {
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  return cleaned.slice(0, DEVICE_NAME_MAX_LENGTH) || 'My Laptop';
}

export function generateSafeId(prefix = 'dev'): string {
  const random =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}-${random}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function formatElapsed(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function isDeviceOnline(lastSeenAt: Timestamp | null): boolean {
  if (!lastSeenAt) return false;
  const ageMs = Date.now() - lastSeenAt.toMillis();
  return ageMs < 150_000; // 2.5 minutes window against 60s heartbeat
}
