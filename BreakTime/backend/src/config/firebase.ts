import admin from 'firebase-admin';
import path from 'path';
import fs from 'fs';

// Initialize Firebase Admin with a local service-account file or environment credentials.

export function initFirebaseAdmin(): boolean {
  if (admin.apps.length > 0) return true;

  try {
    const projectId = process.env.FIREBASE_PROJECT_ID || 'breaktime-5776f';

    let credential: admin.credential.Credential | null = null;
    const possiblePaths = [
      path.resolve(__dirname, '../../firebase-service-account.json'),
      path.resolve(__dirname, '../../../firebase-service-account.json'),
      path.resolve(process.cwd(), 'firebase-service-account.json'),
      path.resolve(process.cwd(), 'backend/firebase-service-account.json'),
    ];

    const localSaPath = possiblePaths.find((p) => fs.existsSync(p));

    if (localSaPath) {
      try {
        const sa = JSON.parse(fs.readFileSync(localSaPath, 'utf8'));
        if (sa.project_id && sa.private_key && sa.client_email) {
          credential = admin.credential.cert(sa);
        }
      } catch (e) {
        console.warn('Could not parse local firebase-service-account.json:', e);
      }
    }

    if (!credential) {
      if (process.env.GOOGLE_APPLICATION_CREDENTIALS && fs.existsSync(process.env.GOOGLE_APPLICATION_CREDENTIALS)) {
        credential = admin.credential.applicationDefault();
      } else {
        const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
        const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');

        if (!clientEmail || !privateKey || clientEmail.includes('YOUR_') || privateKey.includes('YOUR_')) {
          console.warn('No valid Firebase credentials found in environment or local file.');
          return false;
        }

        credential = admin.credential.cert({ projectId, clientEmail, privateKey });
      }
    }

    admin.initializeApp({
      credential,
      projectId,
    });
    console.log('🔥 Firebase Admin Initialized Successfully');
    return true;
  } catch (error) {
    console.error('❌ Firebase Admin Initialization Error:', error);
    return false;
  }
}

export const firebaseAdmin = admin;
export const db = new Proxy({} as ReturnType<typeof admin.firestore>, {
  get(_target, property) {
    if (admin.apps.length === 0 && !initFirebaseAdmin()) {
      throw new Error('Firebase Admin must be configured before using Firestore.');
    }

    const firestore = admin.firestore();
    const value = firestore[property as keyof typeof firestore];
    return typeof value === 'function' ? value.bind(firestore) : value;
  },
});
