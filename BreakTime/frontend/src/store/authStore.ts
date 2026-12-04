import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithCredential,
  GoogleAuthProvider,
} from 'firebase/auth';
import { auth, googleConfig, isFirebaseConfigured } from '../config/firebase';
import { authApi, userApi } from '../services/api';
import { Alert, NativeModules, TurboModuleRegistry } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import * as AuthSession from 'expo-auth-session';

const extractTokenFromUrl = (url: string): string | null => {
  const match = url.match(/[#?&]id_token=([^&]+)/);
  return match ? decodeURIComponent(match[1]) : null;
};

export interface User {
  id: string;
  email: string;
  fullName: string;
  university?: string;
  avatarUrl?: string;
  level: number;
  xp: number;
  totalPoints: number;
  currentStreak: number;
  longestStreak: number;
}

interface AuthState {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: { email: string; password: string; fullName: string; university?: string; firebaseUid?: string }) => Promise<void>;
  logout: () => Promise<void>;
  forgotPassword: (email: string) => Promise<void>;
  googleLogin: () => Promise<void>;
  demoLogin: () => void;
  loadStoredAuth: () => Promise<void>;
  updateUser: (user: Partial<User>) => void;
  awardPoints: (points: number, streakBoost?: number) => void;
}

/** Check whether RNGoogleSignin is present in the native binary (EAS / custom dev build vs Expo Go) */
const isRNGoogleSigninAvailable = (): boolean => {
  try {
    const turbo = typeof TurboModuleRegistry?.get === 'function' ? TurboModuleRegistry.get('RNGoogleSignin') : null;
    const legacy = (NativeModules as any)?.RNGoogleSignin;
    return Boolean(turbo || legacy);
  } catch {
    return false;
  }
};

/** Safely resolve GoogleSignin TurboModule without crashing on evaluation in Expo Go */
const getGoogleSignin = (): any => {
  if (!isRNGoogleSigninAvailable()) {
    return null;
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const mod = require('@react-native-google-signin/google-signin');
    return mod?.GoogleSignin ?? null;
  } catch {
    return null;
  }
};

/** Build a minimal User from a Firebase user when the backend is unreachable */
const fallbackUser = (firebaseUser: any, defaultName?: string): User => ({
  id: firebaseUser.uid,
  email: firebaseUser.email ?? '',
  fullName: defaultName || firebaseUser.displayName || (firebaseUser.email ? firebaseUser.email.split('@')[0] : 'User'),
  level: 1,
  xp: 0,
  totalPoints: 0,
  currentStreak: 0,
  longestStreak: 0,
});

const configureGoogleSignIn = () => {
  const GoogleSignin = getGoogleSignin();
  if (!GoogleSignin) return null;

  if (!googleConfig.webClientId && !googleConfig.iosClientId && !googleConfig.androidClientId) {
    Alert.alert(
      'Google Sign-In not configured',
      'Add EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID (and the iOS/Android client IDs if needed) in frontend/.env.',
      [{ text: 'OK' }],
    );
    return null;
  }

  try {
    GoogleSignin.configure({
      webClientId: googleConfig.webClientId || undefined,
      iosClientId: googleConfig.iosClientId || undefined,
      offlineAccess: false,
      forceCodeForRefreshToken: false,
    });
    return GoogleSignin;
  } catch (error: any) {
    Alert.alert('Google Sign-In Error', error?.message || 'Failed to configure Google Sign-In.');
    return null;
  }
};

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isLoading: true,
  isAuthenticated: false,

  demoLogin: () => {
    set({
      user: {
        id: 'demo-user-123',
        email: 'demo@breaktime.app',
        fullName: 'Nathaniel Junior',
        university: 'Accra Institute of Technology',
        level: 3,
        xp: 450,
        totalPoints: 1250,
        currentStreak: 5,
        longestStreak: 12,
      },
      isAuthenticated: true,
      isLoading: false,
    });
  },

  login: async (email, password) => {
    set({ isLoading: true });
    try {
      const cleanEmail = email.toLowerCase().trim();
      if (cleanEmail === 'demo@breaktime.app') {
        get().demoLogin();
        return;
      }

      const { user: firebaseUser } = await signInWithEmailAndPassword(auth, cleanEmail, password);

      try {
        await authApi.login();
        const { data } = await userApi.getProfile();

        if (data?.success && data?.data) {
          set({ user: data.data as User, isAuthenticated: true, isLoading: false });
          return;
        }
      } catch (apiError) {
        console.warn('Backend profile sync failed after Firebase login:', apiError);
      }

      set({
        user: fallbackUser(firebaseUser),
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  register: async (registerData) => {
    set({ isLoading: true });
    try {
      const cleanEmail = registerData.email.toLowerCase().trim();
      const cleanFullName = registerData.fullName.trim();

      const { user: firebaseUser } = await createUserWithEmailAndPassword(
        auth,
        cleanEmail,
        registerData.password,
      );

      try {
        await authApi.register({
          email: cleanEmail,
          fullName: cleanFullName,
          university: registerData.university,
          firebaseUid: firebaseUser.uid,
        });

        const { data } = await userApi.getProfile();
        if (data?.success && data?.data) {
          set({ user: data.data as User, isAuthenticated: true, isLoading: false });
          return;
        }
      } catch (apiError) {
        console.warn('Backend sync failed — using Firebase fallback:', apiError);
      }

      set({
        user: fallbackUser(firebaseUser, cleanFullName),
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  logout: async () => {
    set({ isLoading: true });
    try {
      const GoogleSignin = getGoogleSignin();
      if (GoogleSignin) {
        await GoogleSignin.signOut().catch(() => undefined);
      }
      await signOut(auth);
      set({ user: null, isAuthenticated: false });
    } finally {
      set({ isLoading: false });
    }
  },

  forgotPassword: async (email) => {
    await sendPasswordResetEmail(auth, email);
  },

  googleLogin: async () => {
    if (!isFirebaseConfigured) {
      Alert.alert(
        'Firebase not configured',
        'Add your Firebase values to frontend/.env before using Google sign-in.',
        [{ text: 'OK' }],
      );
      return;
    }

    set({ isLoading: true });

    try {
      let idToken: string | null = null;

      if (isRNGoogleSigninAvailable()) {
        // --- 1. Standalone Native / Dev Build (TurboModule) ---
        const GoogleSignin = configureGoogleSignIn();
        if (!GoogleSignin) {
          set({ isLoading: false });
          return;
        }

        await GoogleSignin.hasPlayServices();
        const googleResponse = await GoogleSignin.signIn();
        const googleUser = 'data' in googleResponse ? googleResponse.data : null;
        idToken = googleUser?.idToken ?? null;
      } else {
        // --- 2. Expo Go Client ---
        set({ isLoading: false });
        Alert.alert(
          'Google Sign-In on Expo Go',
          "Google's OAuth 2.0 policy strictly prohibits browser redirects on Expo Go (Error 400: invalid_request).\n\n• In Expo Go: Please sign in or sign up using Email & Password.\n• For Google Sign-In: Run a development build (`npx expo run:android` / `npx expo run:ios`) or an installed APK/app.",
          [{ text: 'OK' }],
        );
        return;
      }

      if (!idToken) {
        throw new Error('Google sign-in did not return an ID token.');
      }

      const credential = GoogleAuthProvider.credential(idToken);
      const { user: firebaseUser } = await signInWithCredential(auth, credential);

      const fullName = firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Google User';

      try {
        await authApi.register({
          email: firebaseUser.email || '',
          fullName,
          firebaseUid: firebaseUser.uid,
        });
      } catch (registerError) {
        console.warn('Google backend sync failed, continuing with Firebase fallback:', registerError);
      }

      try {
        const { data } = await userApi.getProfile();
        if (data?.success && data?.data) {
          set({ user: data.data as User, isAuthenticated: true, isLoading: false });
          return;
        }
      } catch (profileError) {
        console.warn('Google profile lookup failed, using Firebase fallback profile:', profileError);
      }

      set({
        user: fallbackUser(firebaseUser),
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (error: any) {
      set({ isLoading: false });
      if (error?.code === 'ERR_CANCELLED' || error?.code === 'CANCELLED') return;
      Alert.alert('Google Sign-In Failed', error?.message || 'Unable to sign in with Google.');
    }
  },

  loadStoredAuth: async () => {
    return new Promise<void>((resolve) => {
      const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
        if (firebaseUser) {
          try {
            // Try to sync login timestamp & fetch profile from backend
            await authApi.login().catch(() => {});
            const { data } = await userApi.getProfile();
            if (data?.success && data?.data) {
              set({ user: data.data as User, isAuthenticated: true, isLoading: false });
            } else {
              set({ user: fallbackUser(firebaseUser), isAuthenticated: true, isLoading: false });
            }
          } catch {
            set({ user: fallbackUser(firebaseUser), isAuthenticated: true, isLoading: false });
          }
        } else {
          set({ user: null, isAuthenticated: false, isLoading: false });
        }
        resolve();
        unsubscribe(); // only listen once on startup
      });
    });
  },

  updateUser: (updates) => {
    const current = get().user;
    if (current) {
      set({ user: { ...current, ...updates } });
      userApi.updateProfile(updates).catch(console.error);
    }
  },

  awardPoints: (points, streakBoost = 0) => {
    const current = get().user;
    if (!current) return;

    const nextUser = {
      ...current,
      totalPoints: (current.totalPoints || 0) + Math.max(0, points),
      xp: (current.xp || 0) + Math.max(0, points),
      currentStreak: Math.max(0, (current.currentStreak || 0) + streakBoost),
      longestStreak: Math.max(current.longestStreak || 0, (current.currentStreak || 0) + streakBoost),
    };

    set({ user: nextUser });
    userApi.updateProfile({
      totalPoints: nextUser.totalPoints,
      xp: nextUser.xp,
      currentStreak: nextUser.currentStreak,
      longestStreak: nextUser.longestStreak,
    }).catch(console.error);
  },
}));
