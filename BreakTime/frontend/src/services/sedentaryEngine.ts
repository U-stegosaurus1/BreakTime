import AsyncStorage from '@react-native-async-storage/async-storage';
import { notificationApi } from './api';
import { harService, type HarPrediction } from './harService';
import { sensorService } from './sensorService';
import { localNotificationService } from './localNotificationService';
import { feedbackService } from './feedbackService';
import {
  HAR_WINDOW_SAMPLES,
  HAR_WINDOW_STEP_SAMPLES,
  DEFAULT_SEDENTARY_LIMIT_MIN,
} from './activityEngine';

export type SedentarySessionStatus =
  | 'idle'
  | 'monitoring'
  | 'sitting'
  | 'uncertain'
  | 'moving'
  | 'limit_reached';

export interface SedentaryState {
  status: SedentarySessionStatus;
  accumulatedSittingSeconds: number;
  sedentaryLimitMinutes: number;
  lastActivity: string;
  isStationaryOnSurface: boolean;
  consecutiveActiveWindows: number;
  consecutiveSittingWindows: number;
  lastAlertTimestamp: number;
  isMonitoringActive: boolean;
  isBackground: boolean;
}

export type SedentaryAlertCallback = (data: {
  sittingMinutes: number;
  limitMinutes: number;
  suggestedAction: string;
}) => void;

class SedentaryEngine {
  private isEnabled = false;
  private intervalTimer: ReturnType<typeof setInterval> | null = null;
  private onAlertCallback: SedentaryAlertCallback | null = null;

  // Sedentary session tracking (timestamp-based)
  private accumulatedSittingSeconds = 0;
  private sedentaryStartedAt: number | null = null;
  private lastMovementAt: number | null = null;
  private userLimitMinutes = DEFAULT_SEDENTARY_LIMIT_MIN;
  private lastAlertTime = 0;
  private status: SedentarySessionStatus = 'idle';
  private lastDetectedActivity = 'UNKNOWN';
  private isStationaryOnSurface = false;
  private isBackground = false;
  private backgroundEnteredAt: number | null = null;

  // Listeners for UI state updates (Live Monitoring Indicator)
  private listeners: Set<(state: SedentaryState) => void> = new Set();

  // Movement confirmation counters (Anti-chair-shift filter)
  // Window evaluation runs every 2.5s (50% overlap of 5s window)
  // 4 consecutive active windows = 10s of sustained walking/running
  private consecutiveActiveWindows = 0;
  private readonly REQUIRED_ACTIVE_WINDOWS = 4; // ~10 seconds of verified movement
  private consecutiveSittingWindows = 0;
  private readonly ALERT_COOLDOWN_MS = 15 * 60 * 1000; // 15 min reminder cooldown

  public async init(onAlert?: SedentaryAlertCallback): Promise<void> {
    if (onAlert) {
      this.onAlertCallback = onAlert;
    }
    await this.loadConfiguredLimit();
    await localNotificationService.init();
  }

  public subscribe(listener: (state: SedentaryState) => void): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notifySubscribers(): void {
    const state = this.getState();
    this.listeners.forEach((listener) => {
      try {
        listener(state);
      } catch (err) {
        console.warn('Error in sedentaryEngine subscriber:', err);
      }
    });
  }

  public async setSedentaryLimit(minutes: number): Promise<void> {
    this.userLimitMinutes = Math.max(10, Math.min(180, minutes));
    await AsyncStorage.setItem('breakReminderInterval', String(this.userLimitMinutes));
    this.notifySubscribers();
  }

  public getSedentaryLimit(): number {
    return this.userLimitMinutes;
  }

  public getState(): SedentaryState {
    return {
      status: this.status,
      accumulatedSittingSeconds: this.accumulatedSittingSeconds,
      sedentaryLimitMinutes: this.userLimitMinutes,
      lastActivity: this.lastDetectedActivity,
      isStationaryOnSurface: this.isStationaryOnSurface,
      consecutiveActiveWindows: this.consecutiveActiveWindows,
      consecutiveSittingWindows: this.consecutiveSittingWindows,
      lastAlertTimestamp: this.lastAlertTime,
      isMonitoringActive: this.isEnabled,
      isBackground: this.isBackground,
    };
  }

  /**
   * LAYER 1: Monitoring while the app is active
   */
  public async start(): Promise<void> {
    if (this.isEnabled) return;

    await this.loadConfiguredLimit();
    await harService.initializeModel();
    await sensorService.startMonitoring();

    this.isEnabled = true;
    this.status = 'monitoring';

    // Run evaluation every 2.5 seconds (50% overlap of 5.0s window at 10 Hz)
    const EVALUATION_INTERVAL_MS = (HAR_WINDOW_STEP_SAMPLES / 10) * 1000; // 2500ms

    this.intervalTimer = setInterval(async () => {
      await this.processWindow();
    }, EVALUATION_INTERVAL_MS);

    this.notifySubscribers();
  }

  public stop(): void {
    if (this.intervalTimer) {
      clearInterval(this.intervalTimer);
      this.intervalTimer = null;
    }
    sensorService.stopMonitoring();
    this.isEnabled = false;
    this.status = 'idle';
    this.notifySubscribers();
  }

  /**
   * Resets the sedentary session.
   * Called when:
   * 1. Movement confirmation criteria is satisfied (user walked/stood for sufficient duration).
   * 2. User completes an exercise break session.
   */
  public resetSession(reason = 'movement_break'): void {
    const prevElapsed = this.accumulatedSittingSeconds;
    this.accumulatedSittingSeconds = 0;
    this.sedentaryStartedAt = null;
    this.lastMovementAt = Date.now();
    this.consecutiveActiveWindows = 0;
    this.consecutiveSittingWindows = 0;
    this.status = reason === 'confirmed_active_locomotion' ? 'moving' : 'monitoring';
    localNotificationService.cancelPendingNotification().catch(() => {});
    notificationApi.cancelSedentaryFcm().catch(() => {});
    console.log(
      `[SEDENTARY TIMER] Reset (${reason}) | Previous Elapsed: ${prevElapsed}s | New Elapsed: 0s | Pending notifications cancelled`,
    );
    this.notifySubscribers();
  }

  /**
   * LAYER 2: Background Transition
   * When app is minimized or screen is locked:
   * 1. Computes remaining time until sedentary limit.
   * 2. Saves state snapshot to AsyncStorage.
   * 3. Schedules local fallback notification.
   * 4. Pauses continuous 10 Hz sensor polling to respect OS constraints.
   */
  public async handleAppBackground(): Promise<void> {
    if (!this.isEnabled) return;
    this.isBackground = true;
    this.backgroundEnteredAt = Date.now();

    const remainingSeconds = Math.max(0, (this.userLimitMinutes * 60) - this.accumulatedSittingSeconds);

    const snapshot = {
      accumulatedSittingSeconds: this.accumulatedSittingSeconds,
      enteredAt: this.backgroundEnteredAt,
      limitMinutes: this.userLimitMinutes,
    };

    try {
      await AsyncStorage.setItem('sedentary_background_snapshot', JSON.stringify(snapshot));
    } catch (_) {}

    // Schedule OS local fallback notification only if limit hasn't been reached yet and user isn't moving
    if (this.status !== 'limit_reached' && this.status !== 'moving' && remainingSeconds > 0) {
      await localNotificationService.scheduleSedentaryFallback(remainingSeconds, this.userLimitMinutes);
      notificationApi.scheduleSedentaryFcm(remainingSeconds, this.userLimitMinutes).catch(() => {});
    }

    // Pause 10 Hz JavaScript sensor loop during background to avoid OS process killing
    if (this.intervalTimer) {
      clearInterval(this.intervalTimer);
      this.intervalTimer = null;
    }
    sensorService.stopMonitoring();
    this.notifySubscribers();
    console.log(`[SedentaryEngine] Layer 2: Minimized to background. Remaining until alert: ${Math.round(remainingSeconds)}s`);
  }

  /**
   * LAYER 2: Foreground Resumption & Reconciliation
   * When app becomes active again:
   * 1. Cancels pending scheduled background fallback notification.
   * 2. Reconciles elapsed background time against sedentary session.
   * 3. Restores real-time 10 Hz sensor monitoring.
   */
  public async handleAppForeground(): Promise<void> {
    if (!this.isEnabled) return;
    this.isBackground = false;

    // 1. Cancel fallback local notification and any scheduled remote FCM alert
    await localNotificationService.cancelPendingNotification();
    notificationApi.cancelSedentaryFcm().catch(() => {});

    // 2. Reconcile elapsed background time
    try {
      const saved = await AsyncStorage.getItem('sedentary_background_snapshot');
      if (saved) {
        const snapshot = JSON.parse(saved);
        const elapsedSeconds = Math.max(0, Math.floor((Date.now() - snapshot.enteredAt) / 1000));

        // Reconcile inactive time spent while minimized
        this.accumulatedSittingSeconds = Math.min(
          this.userLimitMinutes * 60,
          snapshot.accumulatedSittingSeconds + elapsedSeconds
        );

        await AsyncStorage.removeItem('sedentary_background_snapshot');
        console.log(`[SedentaryEngine] Layer 2 Reconciled: +${elapsedSeconds}s inactive while minimized. Total: ${this.accumulatedSittingSeconds}s`);
      }
    } catch (e) {
      console.warn('[SedentaryEngine] Error reconciling background state:', e);
    }

    this.backgroundEnteredAt = null;

    // Check if limit was reached while minimized
    const sittingMinutes = Math.floor(this.accumulatedSittingSeconds / 60);
    if (sittingMinutes >= this.userLimitMinutes) {
      this.status = 'limit_reached';
      this.triggerBreakAlert(sittingMinutes);
    } else {
      this.status = 'monitoring';
    }

    // 3. Resume Layer 1 real-time 10 Hz sensor stream
    await sensorService.startMonitoring();
    const EVALUATION_INTERVAL_MS = (HAR_WINDOW_STEP_SAMPLES / 10) * 1000;
    if (!this.intervalTimer) {
      this.intervalTimer = setInterval(async () => {
        await this.processWindow();
      }, EVALUATION_INTERVAL_MS);
    }

    this.notifySubscribers();
  }

  private async loadConfiguredLimit(): Promise<void> {
    try {
      const saved = await AsyncStorage.getItem('breakReminderInterval');
      if (saved) {
        const val = parseInt(saved, 10);
        if (!isNaN(val) && val > 0) {
          this.userLimitMinutes = val;
        }
      }
    } catch (_) {}
  }

  /**
   * Evaluates the latest 5-second sensor window with 50% overlap
   */
  private async processWindow(): Promise<void> {
    const samples = sensorService.getBuffer();
    if (samples.length < 20) return;

    const prediction = await harService.predictActivity(samples);
    const activity = prediction.activity;
    this.lastDetectedActivity = activity;
    this.isStationaryOnSurface = prediction.isStationaryOnSurface;

    const WINDOW_STEP_SECONDS = 2.5;

    // ── SITUATION 1 & 2: Inactivity at Desk / Confirmed Sitting ──
    // Covers both:
    // 1. Phone on desk while user works on laptop (stationary on surface / subtle typing micromovements).
    // 2. Phone in pocket/hand while user is seated.
    // Prolonged inactivity/sedentary state accumulates time toward user's limit.
    if (prediction.isStationaryOnSurface || activity === 'UNKNOWN' || prediction.isConfirmedSitting || activity === 'SITTING') {
      const isDesk = prediction.isStationaryOnSurface || activity === 'UNKNOWN';
      const wasMoving = this.status === 'moving';
      this.status = isDesk ? 'uncertain' : 'sitting';
      this.consecutiveSittingWindows += 1;
      this.consecutiveActiveWindows = 0;

      // Start a fresh timestamped sedentary session if none is active
      if (this.sedentaryStartedAt === null) {
        this.sedentaryStartedAt = Date.now();
        console.log(
          `[BREAKTIME TIMER] ${wasMoving ? 'Movement Stopped — ' : ''}New Sedentary Session Started at ${new Date(this.sedentaryStartedAt).toLocaleTimeString()} | Configured Work Interval: ${this.userLimitMinutes} min`,
        );
      }

      // Timestamp-based elapsed calculation (immune to setInterval drift)
      this.accumulatedSittingSeconds = Math.max(0, Math.floor((Date.now() - this.sedentaryStartedAt) / 1000));
      const sittingMinutes = Math.floor(this.accumulatedSittingSeconds / 60);

      // Check if user reached configured sedentary limit (e.g. 25 or 30 minutes)
      if (this.accumulatedSittingSeconds >= this.userLimitMinutes * 60) {
        this.status = 'limit_reached';
        const now = Date.now();

        if (now - this.lastAlertTime > this.ALERT_COOLDOWN_MS) {
          this.lastAlertTime = now;
          this.triggerBreakAlert(sittingMinutes);
        }
      }
      this.notifySubscribers();
      return;
    }

    // ── SITUATION 3: Active Movement (WALKING, RUNNING, STANDING) ──
    // Rule: Avoid resetting for tiny chair shifts/fidgets!
    // Require movement confirmation (consecutive active windows or sustained movement)
    if (activity === 'WALKING' || activity === 'RUNNING' || activity === 'STANDING') {
      this.status = 'moving';
      this.consecutiveActiveWindows += 1;
      this.consecutiveSittingWindows = 0;

      // If active movement satisfies movement confirmation threshold:
      // (e.g. 4 consecutive active windows = 10 seconds of verified locomotion)
      if (this.consecutiveActiveWindows >= this.REQUIRED_ACTIVE_WINDOWS) {
        console.log(
          `[ACTIVITY DETECTION] State: ${activity} | Confidence: ${(prediction.confidence * 100).toFixed(0)}% | Resetting sedentary timer`,
        );
        this.resetSession('confirmed_active_locomotion');
      } else {
        // Active movement is in progress, but not yet confirmed long enough to reset.
        // Sedentary accumulation is PAUSED (does not add sitting time).
      }
      this.notifySubscribers();
    }
  }

  private triggerBreakAlert(sittingMinutes: number): void {
    console.log(
      `[SedentaryEngine] LIMIT REACHED: User has been inactive/sitting for ${sittingMinutes} min (Limit: ${this.userLimitMinutes} min). Triggering break notification.`
    );

    // Provide immediate haptic and audio feedback cue
    feedbackService.sedentaryAlert();
    feedbackService.playChime('alert');

    const alertPayload = {
      sittingMinutes,
      limitMinutes: this.userLimitMinutes,
      suggestedAction: 'Take a 2-minute movement break: shoulder rolls, standing stretches, or a short walk.',
    };

    // 1. App-level callback
    if (this.onAlertCallback) {
      this.onAlertCallback(alertPayload);
    }

    // 2. Persist notification to backend
    notificationApi
      .create({
        title: '🪑 Time for a Break!',
        body: "You've been inactive for a while. Take a 2-minute movement break. Try shoulder rolls, standing stretches, or a short walk.",
        type: 'sedentary_alert',
        data: {
          sittingMinutes,
          limitMinutes: this.userLimitMinutes,
          detectedActivity: this.isStationaryOnSurface ? 'DESK_INACTIVE' : 'SITTING',
          timestamp: Date.now(),
        },
      })
      .catch(() => {});
  }
}

export const sedentaryEngine = new SedentaryEngine();
