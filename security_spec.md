# RingDesk Security Specification

## 1. Data Invariants
1. Every `/devices/{deviceId}` document belongs strictly to a single verified Firebase user (`ownerId == request.auth.uid`).
2. `ownerId` and `createdAt` are immutable on both devices and ring history events.
3. No user can read, list, trigger, modify, or delete another user's device or ring history.
4. `volume` must always stay within `[0.25, 1.0]`, `alarmProfile` must be one of `siren | klaxon | sonar | escalating`, and `name` must be 1–48 characters.
5. Every `/devices/{deviceId}/history/{eventId}` entry requires the parent device to exist and belong to `request.auth.uid`.
6. History entries are immutable after creation (no updates permitted); only owner deletion is allowed to clear logs.
7. All timestamps (`createdAt`, `updatedAt`, `lastSeenAt`, `ringStartedAt` when triggered) are strictly validated against `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated read/write**: Calling `getDoc('/devices/laptop-1')` or `setDoc` with `auth == null`.
2. **Identity spoofing on create**: Setting `ownerId: 'victim_uid'` when `request.auth.uid == 'attacker_uid'`.
3. **Unverified email write**: Authenticated user with `email_verified: false` creating or ringing a device.
4. **Cross-user list scraping**: Querying `collection('devices')` without `where('ownerId', '==', auth.uid)`.
5. **Shadow / ghost field injection**: Updating a device with `{ isRinging: true, isAdmin: true }`.
6. **ID poisoning**: Creating `/devices/` with a 500-character ID or invalid characters (`../bad$id`).
7. **Volume overflow / NaN**: Updating `volume: 999` or `volume: -1` or `volume: "loud"`.
8. **Invalid alarm profile**: Setting `alarmProfile: 'custom_exploit'`.
9. **Immutable owner hijack**: Updating `ownerId` on an existing device.
10. **Client-forged timestamp**: Creating a device with `createdAt` set to a past date instead of `serverTimestamp()`.
11. **Orphaned history event**: Creating `/devices/nonexistent/history/evt1` where parent device does not exist.
12. **History event tampering**: Updating `durationSec` on an existing `/devices/{deviceId}/history/{eventId}` record.
