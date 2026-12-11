import { firebaseAdmin, db, initFirebaseAdmin } from '../config/firebase';

export interface PushPayload {
  title: string;
  body: string;
  data?: Record<string, string>;
}

const sedentaryTimers = new Map<string, NodeJS.Timeout>();

/**
 * Sends a remote FCM push notification to a user by looking up their `fcmToken`
 * in Firestore `users/{uid}`. Handles missing or invalid tokens cleanly.
 */
export async function sendPushToUser(uid: string, payload: PushPayload): Promise<boolean> {
  try {
    const userDoc = await db.collection('users').doc(uid).get();
    if (!userDoc.exists) {
      return false;
    }

    const fcmToken = userDoc.data()?.fcmToken;
    if (typeof fcmToken !== 'string' || fcmToken.trim().length === 0) {
      return false;
    }

    if (
      fcmToken.startsWith('ExponentPushToken[') ||
      fcmToken.startsWith('ExpoPushToken[')
    ) {
      await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: fcmToken,
          title: payload.title,
          body: payload.body,
          data: payload.data,
          sound: 'default',
          priority: 'high',
        }),
      });
      return true;
    }

    if (firebaseAdmin.apps.length === 0 && !initFirebaseAdmin()) {
      console.warn('[FCM] Firebase Admin is not initialized; skipping push.');
      return false;
    }

    await firebaseAdmin.messaging().send({
      token: fcmToken,
      notification: {
        title: payload.title,
        body: payload.body,
      },
      data: payload.data,
      android: {
        priority: 'high',
      },
    });

    return true;
  } catch (err: any) {
    const code = err?.code || err?.errorInfo?.code;
    if (
      code === 'messaging/registration-token-not-registered' ||
      code === 'messaging/invalid-registration-token' ||
      code === 'messaging/invalid-argument'
    ) {
      console.warn(`[FCM] Invalid/unregistered token for user ${uid} (${code})`);
      return false;
    }
    console.error(`[FCM] Failed to send push to user ${uid}:`, err);
    return false;
  }
}

const SCHEDULED_PUSHES_COLLECTION = 'scheduledPushes';
const STALE_PUSH_MS = 12 * 60 * 60 * 1000;

function armSedentaryTimer(uid: string, delayMs: number, limitMinutes: number): void {
  const existing = sedentaryTimers.get(uid);
  if (existing) {
    clearTimeout(existing);
    sedentaryTimers.delete(uid);
  }

  const timer = setTimeout(() => {
    sedentaryTimers.delete(uid);
    void db.collection(SCHEDULED_PUSHES_COLLECTION).doc(uid).delete().catch(() => {});
    void sendPushToUser(uid, {
      title: 'Time to Move! 🏃',
      body: `You have been sitting for ${limitMinutes} minutes. Take a quick stretch break!`,
      data: {
        type: 'sedentary_alert',
        limitMinutes: String(limitMinutes),
      },
    });
  }, delayMs);

  sedentaryTimers.set(uid, timer);
}

/**
 * Schedules a sedentary reminder FCM push for `uid` after `delaySeconds`.
 * Replaces any existing scheduled push for the same user.
 */
export function scheduleSedentaryPush(uid: string, delaySeconds: number, limitMinutes: number): void {
  const delayMs = Math.max(0, Math.round(delaySeconds * 1000));
  const triggerAt = Date.now() + delayMs;

  armSedentaryTimer(uid, delayMs, limitMinutes);

  void db
    .collection(SCHEDULED_PUSHES_COLLECTION)
    .doc(uid)
    .set({
      uid,
      triggerAt,
      limitMinutes,
      status: 'pending',
    })
    .catch((err) => {
      console.error(`[FCM] Failed to persist scheduled push for ${uid}:`, err);
    });
}

/**
 * Cancels any pending sedentary reminder FCM push for `uid`.
 */
export function cancelSedentaryPush(uid: string): void {
  const existing = sedentaryTimers.get(uid);
  if (existing) {
    clearTimeout(existing);
    sedentaryTimers.delete(uid);
  }
  void db.collection(SCHEDULED_PUSHES_COLLECTION).doc(uid).delete().catch(() => {});
}

/**
 * Restores pending sedentary pushes from Firestore on server startup.
 * Deletes stale entries older than 12 hours.
 */
export async function restorePendingPushes(): Promise<void> {
  const snapshot = await db
    .collection(SCHEDULED_PUSHES_COLLECTION)
    .where('status', '==', 'pending')
    .get();

  const now = Date.now();
  const deletePromises: Promise<unknown>[] = [];

  for (const doc of snapshot.docs) {
    const data = doc.data();
    const uid = typeof data.uid === 'string' ? data.uid : doc.id;
    const triggerAt = typeof data.triggerAt === 'number' ? data.triggerAt : 0;
    const limitMinutes = typeof data.limitMinutes === 'number' ? data.limitMinutes : 30;

    if (now - triggerAt > STALE_PUSH_MS) {
      deletePromises.push(doc.ref.delete().catch(() => {}));
      continue;
    }

    const delayMs = Math.max(0, triggerAt - now);
    armSedentaryTimer(uid, delayMs, limitMinutes);
  }

  await Promise.all(deletePromises);
}
