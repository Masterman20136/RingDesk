import { useCallback, useEffect, useRef, useState } from 'react';
import {
  browserLocalPersistence,
  getRedirectResult,
  onAuthStateChanged,
  setPersistence,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import { Check, LogIn, LogOut, Pencil, Play, Power, Volume2, WifiOff } from 'lucide-react';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './lib/firebase';
import { sirenEngine } from './lib/sirenEngine';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { useWakeLock } from './hooks/useWakeLock';
import { AcousticBeacon } from './components/AcousticBeacon';
import { AndroidRemoteView } from './components/AndroidRemoteView';
import { BackgroundGuardCard } from './components/BackgroundGuardCard';
import { HistoryView } from './components/HistoryView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { AndroidInstallCard } from './components/AndroidInstallCard';
import { RingOverlay } from './components/RingOverlay';
import {
  ALARM_PROFILES,
  DEVICE_NAME_MAX_LENGTH,
  generateSafeId,
  sanitizeDeviceName,
  VOLUME_MAX,
  VOLUME_MIN,
  type AlarmProfile,
  type AppView,
  type DeviceDoc,
  type RingEventDoc,
  type RingSource,
} from './types';

const LS_DEVICE_ID = 'ringdesk_laptop_device_id';
const LS_REMOTE_MODE = 'ringdesk_default_mode';
const LS_REMOTE_DEVICE = 'ringdesk_remote_device_id';
const LS_SYSTEM_ENABLED = 'ringdesk_system_enabled';
const LS_PENDING_REDIRECT = 'ringdesk_pending_redirect';

function isPhoneBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /android|iphone|ipod/i.test(navigator.userAgent);
}

function readInitialView(): AppView {
  if (typeof window === 'undefined') return 'station';
  const params = new URLSearchParams(window.location.search);
  const mode = params.get('mode');
  if (mode === 'remote') {
    window.localStorage.setItem(LS_REMOTE_MODE, 'remote');
    const devParam = params.get('device');
    if (devParam && /^[a-zA-Z0-9_-]{1,128}$/.test(devParam)) {
      window.localStorage.setItem(LS_REMOTE_DEVICE, devParam);
    }
    return 'remote';
  }
  if (mode === 'station') {
    window.localStorage.setItem(LS_REMOTE_MODE, 'station');
    return 'station';
  }
  const savedMode = window.localStorage.getItem(LS_REMOTE_MODE);
  if (savedMode === 'remote') return 'remote';
  if (savedMode === 'station') return 'station';
  // Automatically launch directly into the Ring Laptop remote on Android/iOS phones
  return isPhoneBrowser() ? 'remote' : 'station';
}

function getOrCreateLocalDeviceId(): string {
  const existing = window.localStorage.getItem(LS_DEVICE_ID);
  if (existing && /^[a-zA-Z0-9_-]{1,128}$/.test(existing)) {
    return existing;
  }
  const created = generateSafeId('laptop');
  window.localStorage.setItem(LS_DEVICE_ID, created);
  return created;
}

export default function App() {
  const isOnline = useOnlineStatus();
  const wakeLock = useWakeLock();
  const [isPhone] = useState<boolean>(() => isPhoneBrowser());

  const [view, setView] = useState<AppView>(() => readInitialView());
  const [highlightInstall] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('install') === '1';
  });
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [devices, setDevices] = useState<DeviceDoc[]>([]);
  const [devicesLoaded, setDevicesLoaded] = useState(false);
  const [laptopDeviceId, setLaptopDeviceId] = useState<string>(() =>
    typeof window !== 'undefined' ? getOrCreateLocalDeviceId() : 'laptop-default'
  );
  const [selectedRemoteId, setSelectedRemoteId] = useState<string>(() =>
    typeof window !== 'undefined'
      ? window.localStorage.getItem(LS_REMOTE_DEVICE) ?? ''
      : ''
  );

  const [historyEvents, setHistoryEvents] = useState<RingEventDoc[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  // Audio & local fallback state (also enables instant local testing before sign-in)
  const [systemEnabled, setSystemEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return window.localStorage.getItem(LS_SYSTEM_ENABLED) !== '0';
  });
  const [isArmed, setIsArmed] = useState(false);
  const [isKeepAliveActive, setIsKeepAliveActive] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [localRinging, setLocalRinging] = useState(false);
  const [localProfile, setLocalProfile] = useState<AlarmProfile>('siren');
  const [localVolume, setLocalVolume] = useState<number>(1.0);
  const [localRingSource, setLocalRingSource] = useState<RingSource>('desktop-test');
  const [ringElapsedSec, setRingElapsedSec] = useState(0);
  const [localRingStartMs, setLocalRingStartMs] = useState<number | null>(null);

  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState('My Laptop');
  const [busyAction, setBusyAction] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [notificationPermission, setNotificationPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'unsupported';
    }
    return Notification.permission;
  });

  const lastPlayedSessionRef = useRef<string>('');
  const loggedSessionRef = useRef<string>('');
  const wasRemoteRingingRef = useRef<boolean>(false);
  const volumeTimerRef = useRef<number | null>(null);
  const createdDeviceAttemptedRef = useRef<string>('');
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2600);
  }, []);

  // Derived active device records
  const laptopDevice =
    devices.find((d) => d.id === laptopDeviceId) ?? devices[0] ?? null;
  const remoteTargetDevice =
    devices.find((d) => d.id === selectedRemoteId) ?? laptopDevice;

  const activeProfile: AlarmProfile = laptopDevice?.alarmProfile ?? localProfile;
  const activeVolume: number = laptopDevice?.volume ?? localVolume;
  // Phones NEVER ring locally; desktop ALWAYS rings when ON and triggered from phone or website
  const isRingingActive =
    !isPhone && systemEnabled
      ? Boolean(laptopDevice?.isRinging || localRinging)
      : false;
  const activeRingSource: RingSource = laptopDevice?.isRinging
    ? laptopDevice.lastRingSource
    : localRingSource;

  // Keep local volume synced to engine
  useEffect(() => {
    sirenEngine.setVolume(activeVolume);
  }, [activeVolume]);

  // 1. Auth readiness gate (persistent forever via browserLocalPersistence)
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setDevices([]);
        setDevicesLoaded(false);
        setHistoryEvents([]);
        createdDeviceAttemptedRef.current = '';
      }
    });
    // Complete redirect sign-in if popup was blocked inside desktop WebView2 or mobile browser
    getRedirectResult(auth)
      .then((res) => {
        const wasPending = window.localStorage.getItem(LS_PENDING_REDIRECT) === '1';
        window.localStorage.removeItem(LS_PENDING_REDIRECT);
        if (res?.user) {
          showToast(`Signed in as ${res.user.email ?? res.user.displayName ?? 'Google User'}`);
        } else if (wasPending && !auth.currentUser) {
          showToast(
            'WebView2 did not save the redirect login. Update RingDesk-Setup.exe and try again.'
          );
        }
      })
      .catch((error) => {
        window.localStorage.removeItem(LS_PENDING_REDIRECT);
        const code =
          error && typeof error === 'object' && 'code' in error
            ? String((error as { code: unknown }).code)
            : '';
        if (code && code !== 'auth/no-current-user') {
          showToast(`Google sign-in error: ${code.replace('auth/', '')}`);
        }
      });
    return unsub;
  }, []);

  // 2. Real-time Firestore listener on owner's devices
  const uid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady || !uid) return;
    const devicesPath = 'devices';
    const q = query(
      collection(db, devicesPath),
      where('ownerId', '==', uid),
      limit(10)
    );
    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const rows: DeviceDoc[] = snapshot.docs.map((snap) => {
          const data = snap.data() as Omit<DeviceDoc, 'id'>;
          return {
            id: snap.id,
            ...data,
          };
        });
        rows.sort((a, b) => a.name.localeCompare(b.name));
        setDevices(rows);
        setDevicesLoaded(true);

        if (rows.length > 0) {
          setSelectedRemoteId((prev) =>
            prev && rows.some((d) => d.id === prev) ? prev : rows[0].id
          );
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, devicesPath);
      }
    );
    return unsub;
  }, [authReady, uid]);

  // 3. Auto-register laptop device on first sign-in (NEVER from a phone browser)
  useEffect(() => {
    if (!authReady || !uid || !devicesLoaded) return;
    if (isPhone || view === 'remote') return;
    if (devices.some((d) => d.id === laptopDeviceId)) return;
    if (devices.length > 0) {
      // Adopt first existing laptop seamlessly so returning user keeps same pairing
      setLaptopDeviceId(devices[0].id);
      window.localStorage.setItem(LS_DEVICE_ID, devices[0].id);
      return;
    }
    if (createdDeviceAttemptedRef.current === `${uid}:${laptopDeviceId}`) return;
    createdDeviceAttemptedRef.current = `${uid}:${laptopDeviceId}`;

    const createInitialDevice = async () => {
      const path = `devices/${laptopDeviceId}`;
      try {
        await setDoc(doc(db, 'devices', laptopDeviceId), {
          ownerId: uid,
          name: 'My Laptop',
          alarmProfile: 'siren',
          volume: 1.0,
          isRinging: false,
          lastRingSource: 'none',
          ringSessionId: '',
          ringStartedAt: serverTimestamp(),
          lastSeenAt: serverTimestamp(),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    };
    void createInitialDevice();
  }, [authReady, uid, devicesLoaded, devices, laptopDeviceId, view]);

  // Keep nameDraft synced when not editing
  useEffect(() => {
    if (laptopDevice && !editingName) {
      setNameDraft(laptopDevice.name);
    }
  }, [laptopDevice, editingName]);

  // 4. Laptop presence heartbeat every 60s when running on desktop & ON (NEVER from a phone)
  const laptopDocId = laptopDevice?.id ?? null;
  useEffect(() => {
    if (!authReady || !uid || !laptopDocId || isPhone || !systemEnabled) return;

    const sendHeartbeat = async () => {
      try {
        await updateDoc(doc(db, 'devices', laptopDocId), {
          lastSeenAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        console.warn('Heartbeat update skipped:', error);
      }
    };

    void sendHeartbeat();
    const intervalId = window.setInterval(() => {
      void sendHeartbeat();
    }, 60_000);
    return () => window.clearInterval(intervalId);
  }, [authReady, uid, laptopDocId, view]);

  // 5. Real-time Ring History listener (bounded query, sorted client-side to avoid composite index)
  useEffect(() => {
    if (!authReady || !uid || !laptopDocId) return;
    setHistoryLoading(true);
    const historyPath = `devices/${laptopDocId}/history`;
    const q = query(
      collection(db, 'devices', laptopDocId, 'history'),
      where('ownerId', '==', uid),
      limit(30)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const items: RingEventDoc[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<RingEventDoc, 'id'>),
        }));
        items.sort((a, b) => {
          const at = a.createdAt ? a.createdAt.toMillis() : Date.now();
          const bt = b.createdAt ? b.createdAt.toMillis() : Date.now();
          return bt - at;
        });
        setHistoryEvents(items);
        setHistoryLoading(false);
      },
      (error) => {
        setHistoryLoading(false);
        handleFirestoreError(error, OperationType.LIST, historyPath);
      }
    );
    return unsub;
  }, [authReady, uid, laptopDocId]);

  // 6. Trigger laptop Web Audio Siren & OS notification when Firestore says isRinging = true
  useEffect(() => {
    if (isPhone || !systemEnabled) {
      // Android/iPhone controllers or paused laptop must NEVER blast their own speaker
      sirenEngine.stop();
      wasRemoteRingingRef.current = Boolean(remoteTargetDevice?.isRinging);
      return;
    }

    if (!laptopDevice) return;

    if (laptopDevice.isRinging) {
      const sessionKey = laptopDevice.ringSessionId || 'active';
      if (
        lastPlayedSessionRef.current !== sessionKey ||
        !sirenEngine.isPlaying()
      ) {
        lastPlayedSessionRef.current = sessionKey;
        void sirenEngine
          .start(laptopDevice.alarmProfile, laptopDevice.volume)
          .then((unlocked) => {
            setAutoplayBlocked(!unlocked);
            if (unlocked) setIsArmed(true);
          });

        // Fire OS notification if window is minimized / backgrounded
        if (
          typeof document !== 'undefined' &&
          document.hidden &&
          'Notification' in window &&
          Notification.permission === 'granted'
        ) {
          try {
            const notif = new Notification(`RingDesk: ${laptopDevice.name} is ringing`, {
              body: 'Tap to focus RingDesk and silence the alarm.',
              icon: './pwa-192x192.png',
              tag: 'ringdesk-alarm',
              requireInteraction: true,
            });
            notif.onclick = () => {
              window.focus();
              notif.close();
            };
          } catch {
            // Ignore notification errors in restricted contexts
          }
        }
      }
    } else {
      if (!localRinging && sirenEngine.isPlaying()) {
        sirenEngine.stop();
        setAutoplayBlocked(false);
      }
      lastPlayedSessionRef.current = '';
    }
  }, [laptopDevice, isPhone, systemEnabled, localRinging, remoteTargetDevice]);

  // Stop siren on unmount
  useEffect(() => {
    return () => {
      sirenEngine.stop();
      sirenEngine.stopKeepAlive();
    };
  }, []);

  // 7. Live elapsed ring timer
  useEffect(() => {
    const activeTarget = view === 'remote' ? remoteTargetDevice : laptopDevice;
    const remoteTs: Timestamp | null = activeTarget?.isRinging
      ? activeTarget.ringStartedAt
      : null;

    if (!activeTarget?.isRinging && !localRinging) {
      setRingElapsedSec(0);
      return;
    }

    const computeElapsed = () => {
      if (remoteTs) {
        return Math.max(0, Math.floor((Date.now() - remoteTs.toMillis()) / 1000));
      }
      if (localRingStartMs) {
        return Math.max(0, Math.floor((Date.now() - localRingStartMs) / 1000));
      }
      return 0;
    };

    setRingElapsedSec(computeElapsed());
    const id = window.setInterval(() => {
      setRingElapsedSec(computeElapsed());
    }, 500);
    return () => window.clearInterval(id);
  }, [laptopDevice, remoteTargetDevice, localRinging, localRingStartMs, view]);

  // ─── Actions ────────────────────────────────────────────────────────────

  const handleSwitchView = (next: AppView) => {
    setView(next);
    if (next === 'station') {
      window.localStorage.setItem(LS_REMOTE_MODE, 'station');
    } else if (next === 'remote') {
      window.localStorage.setItem(LS_REMOTE_MODE, 'remote');
    }
  };

  const isDesktopApp = () => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    return (
      params.get('desktop') === '1' ||
      '__TAURI_INTERNALS__' in window ||
      '__TAURI__' in window
    );
  };

  const handleRedirectSignIn = async () => {
    try {
      showToast('Opening Google Sign-In in this window…');
      await setPersistence(auth, browserLocalPersistence);
      window.localStorage.setItem(LS_PENDING_REDIRECT, '1');
      await signInWithRedirect(auth, googleProvider);
    } catch (redirectErr) {
      window.localStorage.removeItem(LS_PENDING_REDIRECT);
      const rCode =
        redirectErr && typeof redirectErr === 'object' && 'code' in redirectErr
          ? String((redirectErr as { code: unknown }).code)
          : 'redirect-failed';
      showToast(`Sign-in blocked (${rCode.replace('auth/', '')})`);
    }
  };

  const handleSignIn = async () => {
    if (isDesktopApp()) {
      await handleRedirectSignIn();
      return;
    }
    try {
      showToast('Opening Google Sign-In…');
      await signInWithPopup(auth, googleProvider);
      showToast('Signed in permanently on this device');
    } catch (error) {
      const code =
        error && typeof error === 'object' && 'code' in error
          ? String((error as { code: unknown }).code)
          : '';
      const msg = error instanceof Error ? error.message : 'Sign-in was canceled';

      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment' ||
        msg.includes('popup-blocked')
      ) {
        try {
          showToast('Switching to full-window Google sign-in…');
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectErr) {
          const rCode =
            redirectErr && typeof redirectErr === 'object' && 'code' in redirectErr
              ? String((redirectErr as { code: unknown }).code)
              : 'redirect-failed';
          showToast(`Sign-in blocked (${rCode.replace('auth/', '')})`);
          return;
        }
      }

      if (code === 'auth/unauthorized-domain' || msg.includes('unauthorized-domain')) {
        showToast(
          `Add ${window.location.hostname} to Firebase Auth → Authorized domains`
        );
      } else if (
        code !== 'auth/popup-closed-by-user' &&
        !msg.includes('popup-closed-by-user')
      ) {
        const label = code ? code.replace('auth/', '') : msg.slice(0, 60);
        showToast(`Google sign-in failed: ${label}`);
      }
    }
  };

  const handleSignOut = async () => {
    sirenEngine.stop();
    sirenEngine.stopKeepAlive();
    setIsKeepAliveActive(false);
    setLocalRinging(false);
    await wakeLock.release();
    await signOut(auth);
    showToast('Signed out');
  };

  const handleToggleSystem = async () => {
    const next = !systemEnabled;
    setSystemEnabled(next);
    window.localStorage.setItem(LS_SYSTEM_ENABLED, next ? '1' : '0');
    if (next) {
      const ok = await sirenEngine.unlock(true);
      setIsArmed(ok);
      setAutoplayBlocked(false);
      if (ok) {
        const keepAliveOk = await sirenEngine.startKeepAlive();
        setIsKeepAliveActive(keepAliveOk);
        await wakeLock.request();
      }
      showToast('RingDesk receiver turned ON');
    } else {
      sirenEngine.stop();
      sirenEngine.stopKeepAlive();
      setIsKeepAliveActive(false);
      setLocalRinging(false);
      setAutoplayBlocked(false);
      await wakeLock.release();
      showToast('RingDesk receiver turned OFF');
    }
  };

  const handleArmSpeaker = async () => {
    if (!systemEnabled) {
      setSystemEnabled(true);
      window.localStorage.setItem(LS_SYSTEM_ENABLED, '1');
    }
    const ok = await sirenEngine.unlock(true);
    setIsArmed(ok);
    setAutoplayBlocked(false);
    if (ok) {
      const keepAliveOk = await sirenEngine.startKeepAlive();
      setIsKeepAliveActive(keepAliveOk);
      await wakeLock.request();
      showToast('Speaker armed & background guard active');
    } else {
      showToast('Tap again to allow audio playback');
    }
  };

  const handleToggleWakeLock = async () => {
    if (wakeLock.isActive) {
      await wakeLock.release();
      showToast('Stay Awake disabled');
    } else {
      const ok = await wakeLock.request();
      showToast(ok ? 'Stay Awake enabled' : 'Wake Lock unavailable in this browser');
    }
  };

  const handleToggleKeepAlive = async () => {
    if (isKeepAliveActive) {
      sirenEngine.stopKeepAlive();
      setIsKeepAliveActive(false);
      showToast('Background Tab Guard paused');
    } else {
      const ok = await sirenEngine.startKeepAlive();
      setIsKeepAliveActive(ok);
      if (ok) setIsArmed(true);
      showToast(ok ? 'Background Tab Guard active' : 'Click Arm Speaker first to unlock audio');
    }
  };

  const handleRequestNotifications = async () => {
    if (!('Notification' in window)) {
      setNotificationPermission('unsupported');
      return;
    }
    try {
      const res = await Notification.requestPermission();
      setNotificationPermission(res);
      showToast(
        res === 'granted'
          ? 'Desktop ring alerts enabled'
          : 'Notifications were blocked by browser'
      );
    } catch {
      showToast('Could not enable notifications');
    }
  };

  const handleSelectProfile = async (profile: AlarmProfile) => {
    setLocalProfile(profile);
    const target = view === 'remote' ? remoteTargetDevice : laptopDevice;
    if (user && target) {
      const path = `devices/${target.id}`;
      try {
        await updateDoc(doc(db, 'devices', target.id), {
          alarmProfile: profile,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    }
  };

  const handlePreviewSound = async (profile: AlarmProfile) => {
    const ok = await sirenEngine.preview(profile, activeVolume, 1800);
    setIsArmed(ok);
    setAutoplayBlocked(!ok);
  };

  const handleVolumeChange = (nextVol: number) => {
    const clamped = Math.max(VOLUME_MIN, Math.min(VOLUME_MAX, nextVol));
    setLocalVolume(clamped);
    sirenEngine.setVolume(clamped);
    if (volumeTimerRef.current !== null) {
      window.clearTimeout(volumeTimerRef.current);
    }
    if (user && laptopDevice) {
      const targetId = laptopDevice.id;
      volumeTimerRef.current = window.setTimeout(async () => {
        try {
          await updateDoc(doc(db, 'devices', targetId), {
            volume: clamped,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `devices/${targetId}`);
        }
      }, 350);
    }
  };

  const handleSaveName = async () => {
    const cleaned = sanitizeDeviceName(nameDraft);
    setNameDraft(cleaned);
    setEditingName(false);
    if (user && laptopDevice && cleaned !== laptopDevice.name) {
      const path = `devices/${laptopDevice.id}`;
      try {
        await updateDoc(doc(db, 'devices', laptopDevice.id), {
          name: cleaned,
          updatedAt: serverTimestamp(),
        });
        showToast('Laptop name updated');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    }
  };

  const handleTestRing = async () => {
    if (isPhone) {
      await handleRemoteRing(activeProfile);
      return;
    }
    setLocalRingSource('desktop-test');
    setLocalRingStartMs(Date.now());
    setLocalRinging(true);
    const unlocked = await sirenEngine.start(activeProfile, activeVolume);
    setIsArmed(unlocked);
    setAutoplayBlocked(!unlocked);

    if (user && laptopDevice) {
      const sessionId = generateSafeId('ring');
      lastPlayedSessionRef.current = sessionId;
      try {
        await updateDoc(doc(db, 'devices', laptopDevice.id), {
          isRinging: true,
          lastRingSource: 'desktop-test',
          ringSessionId: sessionId,
          ringStartedAt: serverTimestamp(),
          alarmProfile: activeProfile,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `devices/${laptopDevice.id}`);
      }
    }
  };

  const handleRemoteRing = async (profile: AlarmProfile) => {
    setLocalProfile(profile);
    if (!user) {
      if (isPhone) {
        showToast('Sign in with Gmail first to ring your laptop');
        return;
      }
      // On desktop preview without sign-in, ring the laptop locally
      void handleTestRing();
      return;
    }
    if (!remoteTargetDevice) {
      showToast(
        'Open RingDesk on your laptop and sign in with the same Gmail first'
      );
      return;
    }
    setBusyAction(true);
    const sessionId = generateSafeId('ring');
    const path = `devices/${remoteTargetDevice.id}`;
    try {
      await updateDoc(doc(db, 'devices', remoteTargetDevice.id), {
        isRinging: true,
        lastRingSource: isPhone ? 'android' : 'desktop-test',
        ringSessionId: sessionId,
        ringStartedAt: serverTimestamp(),
        alarmProfile: profile,
        updatedAt: serverTimestamp(),
      });
      showToast(
        isPhone
          ? `Sent loud ring to ${remoteTargetDevice.name}`
          : `Ringing ${remoteTargetDevice.name} right here`
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    } finally {
      setBusyAction(false);
    }
  };

  const handleStopRing = useCallback(
    async (targetDevice: DeviceDoc | null) => {
      sirenEngine.stop();
      setAutoplayBlocked(false);
      setLocalRinging(false);
      setLocalRingStartMs(null);

      if (!user || !targetDevice) return;

      const sessionToLog = targetDevice.ringSessionId;
      const durationSec = targetDevice.ringStartedAt
        ? Math.max(
            1,
            Math.round((Date.now() - targetDevice.ringStartedAt.toMillis()) / 1000)
          )
        : Math.max(1, ringElapsedSec);

      const path = `devices/${targetDevice.id}`;
      try {
        await updateDoc(doc(db, 'devices', targetDevice.id), {
          isRinging: false,
          updatedAt: serverTimestamp(),
        });

        // Log history once per session idempotently
        if (
          sessionToLog &&
          targetDevice.lastRingSource !== 'none' &&
          loggedSessionRef.current !== sessionToLog
        ) {
          loggedSessionRef.current = sessionToLog;
          const eventId = generateSafeId('evt');
          await setDoc(doc(db, 'devices', targetDevice.id, 'history', eventId), {
            ownerId: user.uid,
            deviceId: targetDevice.id,
            profile: targetDevice.alarmProfile,
            source:
              targetDevice.lastRingSource === 'android' ? 'android' : 'desktop-test',
            durationSec: Math.min(86400, durationSec),
            createdAt: serverTimestamp(),
          });
        }
        showToast('Alarm silenced');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [user, ringElapsedSec, showToast]
  );

  const handleClearHistory = async () => {
    if (!user || !laptopDevice || historyEvents.length === 0) return;
    try {
      await Promise.all(
        historyEvents.map((evt) =>
          deleteDoc(doc(db, 'devices', laptopDevice.id, 'history', evt.id))
        )
      );
      showToast('Ring history cleared');
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.DELETE,
        `devices/${laptopDevice.id}/history`
      );
    }
  };

  return (
    <div className="min-h-screen bg-[#090B0E] text-[#F1F5F9] flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-[#1A212C] bg-[#090B0E]/92 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line brand wordmark */}
          <button
            type="button"
            onClick={() => handleSwitchView('station')}
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            RingDesk
          </button>

          {/* Zone 2: Concise single-line navigation links */}
          <nav className="flex items-center gap-5 sm:gap-7 text-sm font-medium">
            <button
              type="button"
              onClick={() => handleSwitchView('station')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b ${
                view === 'station'
                  ? 'text-white border-[#FF5A1F]'
                  : 'text-[#94A3B8] border-transparent hover:text-white'
              }`}
            >
              Station
            </button>
            <button
              type="button"
              onClick={() => handleSwitchView('remote')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b ${
                view === 'remote'
                  ? 'text-white border-[#FF5A1F]'
                  : 'text-[#94A3B8] border-transparent hover:text-white'
              }`}
            >
              Android Remote
            </button>
            <button
              type="button"
              onClick={() => handleSwitchView('history')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b ${
                view === 'history'
                  ? 'text-white border-[#FF5A1F]'
                  : 'text-[#94A3B8] border-transparent hover:text-white'
              }`}
            >
              History
            </button>
          </nav>

          {/* Zone 3: Primary utility action */}
          <div className="hidden sm:flex items-center gap-3 shrink-0">
            <PWAInstallButton label="Install App" onToast={showToast} />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
        {view === 'station' && (
          <div className="space-y-6">
            {/* Compact hero/account header strip */}
            <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#1A212C]">
              <div className="min-w-0">
                <div className="flex items-center gap-2.5 flex-wrap">
                  {editingName ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void handleSaveName();
                      }}
                      className="flex items-center gap-2"
                    >
                      <input
                        type="text"
                        value={nameDraft}
                        maxLength={DEVICE_NAME_MAX_LENGTH}
                        onChange={(e) => setNameDraft(e.target.value)}
                        aria-label="Laptop display name"
                        autoFocus
                        className="bg-[#11151B] border border-[#FF5A1F]/60 rounded-lg px-3 py-1.5 text-lg font-display font-semibold text-white outline-none w-56"
                      />
                      <button
                        type="submit"
                        className="p-2 rounded-lg bg-[#FF5A1F] text-white hover:bg-[#E04D18] cursor-pointer"
                        aria-label="Save name"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                    </form>
                  ) : (
                    <>
                      <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-white">
                        {laptopDevice?.name ?? 'My Laptop'}
                      </h1>
                      {user && laptopDevice && (
                        <button
                          type="button"
                          onClick={() => setEditingName(true)}
                          aria-label="Rename laptop"
                          className="p-1.5 text-[#64748B] hover:text-white transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </>
                  )}
                </div>
                <p className="mt-1 text-xs text-[#94A3B8]">
                  {user
                    ? `Signed in permanently as ${user.email ?? 'Google User'} · Ready for Android calls`
                    : 'Test the loud siren right now, or sign in once with Google to link your Android phone forever.'}
                </p>
              </div>

              <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
                {!isPhone && (
                  <button
                    type="button"
                    onClick={() => void handleToggleSystem()}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      systemEnabled
                        ? 'border-[#10B981]/50 bg-[#10B981]/12 text-[#6EE7B7] hover:bg-[#10B981]/20'
                        : 'border-[#2A3342] bg-[#11151B] text-[#94A3B8] hover:text-white'
                    }`}
                  >
                    <Power className="w-3.5 h-3.5" />
                    System {systemEnabled ? 'ON' : 'OFF'}
                  </button>
                )}
                <PWAInstallButton
                  label="Download Desktop App"
                  variant="subtle"
                  onToast={showToast}
                />
                {user ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-medium text-[#E2E8F0] truncate max-w-[190px]">
                      {user.displayName || user.email}
                    </span>
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#222934] bg-[#11151B] px-3.5 py-2 text-xs font-medium text-[#CBD5E1] hover:text-white hover:border-[#334155] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sign out
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleSignIn()}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#FF5A1F] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#E04D18] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      Sign in with Google
                    </button>
                    {!isPhone && (
                      <button
                        type="button"
                        onClick={() => void handleRedirectSignIn()}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A3342] bg-[#171C24] px-3 py-2 text-xs font-medium text-[#CBD5E1] hover:text-white hover:border-[#FF5A1F]/60 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Full-window sign-in
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Asymmetric Desktop Split Console */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Stage (7 cols): Live Acoustic Beacon + Android Install Guide */}
              <div className="lg:col-span-7 space-y-6">
                <AcousticBeacon
                  deviceName={laptopDevice?.name ?? 'My Laptop'}
                  systemEnabled={systemEnabled}
                  isArmed={isArmed}
                  isRinging={isRingingActive}
                  elapsedSec={ringElapsedSec}
                  alarmProfile={activeProfile}
                  volume={activeVolume}
                  isOnline={isOnline}
                  isWakeLockActive={wakeLock.isActive}
                  isKeepAliveActive={isKeepAliveActive}
                  onArm={handleArmSpeaker}
                  onStop={() => void handleStopRing(laptopDevice)}
                  onTestRing={() => void handleTestRing()}
                />

                <AndroidInstallCard
                  deviceId={laptopDevice?.id ?? null}
                  deviceName={laptopDevice?.name ?? 'My Laptop'}
                  onOpenRemote={() => handleSwitchView('remote')}
                  onCopyToast={showToast}
                />
              </div>

              {/* Right Control Column (5 cols): Loudness & Alarm Profiles + Background Guard */}
              <div className="lg:col-span-5 space-y-6">
                <div className="border border-[#222934] bg-[#11151B] rounded-2xl p-6 space-y-5">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h3 className="font-display text-base font-semibold text-white">
                        Loud Alarm Controls
                      </h3>
                      <p className="mt-0.5 text-xs text-[#94A3B8]">
                        Mastered through a limiter for maximum speaker volume.
                      </p>
                    </div>
                    <Volume2 className="w-4 h-4 text-[#FF5A1F] shrink-0" />
                  </div>

                  {/* Volume gain slider */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#CBD5E1]">Output Volume</span>
                      <span className="font-mono tabular-nums text-white font-medium">
                        {Math.round(activeVolume * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={VOLUME_MIN}
                      max={VOLUME_MAX}
                      step={0.05}
                      value={activeVolume}
                      onChange={(e) => handleVolumeChange(Number(e.target.value))}
                      aria-label="Alarm output volume"
                      className="gain-slider w-full"
                    />
                  </div>

                  {/* Alarm sound profiles */}
                  <div className="space-y-2">
                    <div className="text-xs text-[#CBD5E1]">Alarm Sound</div>
                    <div className="divide-y divide-[#1D2430] border border-[#1E2530] rounded-xl overflow-hidden bg-[#0D1015]">
                      {ALARM_PROFILES.map((item) => {
                        const selected = activeProfile === item.id;
                        return (
                          <div
                            key={item.id}
                            className={`px-3.5 py-3 flex items-center justify-between gap-3 transition-colors ${
                              selected ? 'bg-[#171C24]' : 'hover:bg-[#13171F]'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => void handleSelectProfile(item.id)}
                              className="flex-1 text-left min-w-0 cursor-pointer"
                            >
                              <div className="flex items-center gap-2">
                                <span
                                  className={`text-sm font-medium truncate ${
                                    selected ? 'text-white' : 'text-[#CBD5E1]'
                                  }`}
                                >
                                  {item.label}
                                </span>
                                <span className="font-mono text-[10px] text-[#64748B] shrink-0">
                                  {item.freqLabel}
                                </span>
                              </div>
                              <div className="text-xs text-[#64748B] truncate mt-0.5">
                                {item.summary}
                              </div>
                            </button>
                            <button
                              type="button"
                              onClick={() => void handlePreviewSound(item.id)}
                              aria-label={`Preview ${item.label}`}
                              className="p-2 rounded-lg border border-[#222934] text-[#CBD5E1] hover:border-[#FF5A1F]/60 hover:text-[#FF5A1F] transition-colors shrink-0 cursor-pointer"
                            >
                              <Play className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleTestRing()}
                    className="w-full min-h-[44px] rounded-xl bg-[#FF5A1F] text-sm font-semibold text-white hover:bg-[#E04D18] transition-colors cursor-pointer"
                  >
                    Test Loud Ring
                  </button>
                </div>

                <BackgroundGuardCard
                  systemEnabled={systemEnabled}
                  isWakeLockActive={wakeLock.isActive}
                  isKeepAliveActive={isKeepAliveActive}
                  notificationPermission={notificationPermission}
                  onToggleSystem={() => void handleToggleSystem()}
                  onToggleWakeLock={() => void handleToggleWakeLock()}
                  onToggleKeepAlive={() => void handleToggleKeepAlive()}
                  onRequestNotifications={() => void handleRequestNotifications()}
                  onCopyToast={showToast}
                />
              </div>
            </div>
          </div>
        )}

        {view === 'remote' && (
          <div className="py-2 sm:py-6">
            <AndroidRemoteView
              devices={devices}
              selectedDevice={remoteTargetDevice}
              onSelectDevice={(id) => {
                setSelectedRemoteId(id);
                window.localStorage.setItem(LS_REMOTE_DEVICE, id);
              }}
              onRing={(profile) => void handleRemoteRing(profile)}
              onStop={() => void handleStopRing(remoteTargetDevice)}
              elapsedSec={ringElapsedSec}
              selectedProfile={
                view === 'remote' && remoteTargetDevice
                  ? remoteTargetDevice.alarmProfile
                  : activeProfile
              }
              onSelectProfile={(profile) => void handleSelectProfile(profile)}
              onSignIn={() => void handleSignIn()}
              isSignedIn={Boolean(user)}
              isBusy={busyAction}
              highlightInstall={highlightInstall}
            />
          </div>
        )}

        {view === 'history' && (
          <HistoryView
            events={historyEvents}
            isLoading={historyLoading}
            onClearHistory={() => void handleClearHistory()}
            isSignedIn={Boolean(user)}
            onSignIn={() => void handleSignIn()}
          />
        )}
      </main>

      {/* Full-screen flashing strobe beacon when ringing on laptop */}
      {isRingingActive && (
        <RingOverlay
          deviceName={laptopDevice?.name ?? 'My Laptop'}
          alarmProfile={activeProfile}
          source={activeRingSource}
          elapsedSec={ringElapsedSec}
          autoplayBlocked={autoplayBlocked}
          onUnlockSound={() => {
            void sirenEngine.start(activeProfile, activeVolume).then((ok) => {
              setAutoplayBlocked(!ok);
              if (ok) setIsArmed(true);
            });
          }}
          onStop={() => void handleStopRing(laptopDevice)}
        />
      )}

      {/* Offline banner */}
      {!isOnline && (
        <div className="fixed bottom-4 left-4 z-40 inline-flex items-center gap-2 rounded-lg border border-[#F59E0B]/40 bg-[#1F1707] px-3.5 py-2 text-xs font-medium text-[#FCD34D]">
          <WifiOff className="w-3.5 h-3.5" />
          Offline — Reconnecting when network returns
        </div>
      )}

      {/* Non-blocking toast feedback */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-40 rounded-lg border border-[#2A3342] bg-[#171C24] px-4 py-2.5 text-xs font-medium text-white"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
