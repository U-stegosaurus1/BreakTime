import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAudioPlayer } from 'expo-audio';
import { userApi } from './api';

const NOTIFICATION_ID_KEY = 'pending_sedentary_notification_id';
const NOTIFICATION_TONE_KEY = 'notification:selected_tone';

export interface NotificationToneOption {
  id: string;
  label: string;
  description: string;
  sound: 'default' | string;
}

export const SOUND_ASSETS: Record<string, any> = {
  loud_bell: require('../../assets/sounds/loud_bell.wav'),
  energetic_horn: require('../../assets/sounds/energetic_horn.wav'),
  digital_beep: require('../../assets/sounds/digital_beep.wav'),
  double_pulse: require('../../assets/sounds/double_pulse.wav'),
  zen_gong: require('../../assets/sounds/zen_gong.wav'),
  arcade_alert: require('../../assets/sounds/arcade_alert.wav'),
  break_reminder: require('../../assets/sounds/break_reminder.wav'),
  gentle_alert: require('../../assets/sounds/gentle_alert.wav'),
  hydration_reminder: require('../../assets/sounds/hydration_reminder.wav'),
  movement_detected: require('../../assets/sounds/movement_detected.wav'),
  challenge_complete: require('../../assets/sounds/challenge_complete.wav'),
  achievement_unlocked: require('../../assets/sounds/achievement_unlocked.wav'),
};

export const BUILT_IN_TONES: NotificationToneOption[] = [
  { id: 'default', label: 'Default Chime', description: 'Standard system alert', sound: 'default' },
  { id: 'loud_bell', label: 'Loud Alarm Bell', description: 'High-volume break bell', sound: 'loud_bell.wav' },
  { id: 'energetic_horn', label: 'Energetic Horn', description: 'Crisp wake-up horn', sound: 'energetic_horn.wav' },
  { id: 'digital_beep', label: 'Digital Beep', description: 'Sharp electronic beep', sound: 'digital_beep.wav' },
  { id: 'double_pulse', label: 'Double Pulse', description: 'Two-beat urgent chime', sound: 'double_pulse.wav' },
  { id: 'zen_gong', label: 'Zen Gong', description: 'Deep resonant gong', sound: 'zen_gong.wav' },
  { id: 'arcade_alert', label: 'Arcade Alert', description: 'Gamified level-up tone', sound: 'arcade_alert.wav' },
  { id: 'break_reminder', label: 'Break Reminder', description: 'Classic break alert chime', sound: 'break_reminder.wav' },
  { id: 'gentle_alert', label: 'Gentle Alert', description: 'Soft wellness chime', sound: 'gentle_alert.wav' },
  { id: 'hydration_reminder', label: 'Hydration Reminder', description: 'Water break chime', sound: 'hydration_reminder.wav' },
  { id: 'movement_detected', label: 'Movement Detected', description: 'Activity reset chime', sound: 'movement_detected.wav' },
  { id: 'challenge_complete', label: 'Challenge Complete', description: 'Victory fanfare', sound: 'challenge_complete.wav' },
  { id: 'achievement_unlocked', label: 'Achievement Unlocked', description: 'Badge reward chime', sound: 'achievement_unlocked.wav' },
];

class LocalNotificationService {
  private isConfigured = false;
  private pendingNotificationId: string | null = null;

  public async init(): Promise<void> {
    if (this.isConfigured || Platform.OS === 'web') return;

    try {
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowAlert: true,
          shouldPlaySound: true,
          shouldSetBadge: false,
          shouldShowBanner: true,
          shouldShowList: true,
        }),
      });

      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus === 'granted' && Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('sedentary_alerts', {
          name: 'Sedentary Break Reminders',
          importance: Notifications.AndroidImportance.HIGH,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#6C3AE0',
          sound: 'default',
        });
      }

      if (finalStatus === 'granted') {
        try {
          let tokenData: unknown = null;
          try {
            const deviceToken = await Notifications.getDevicePushTokenAsync();
            tokenData = deviceToken?.data;
          } catch {
            // Fall back to Expo push token (e.g. inside Expo Go)
          }

          if (!tokenData) {
            const expoToken = await Notifications.getExpoPushTokenAsync();
            tokenData = expoToken?.data;
          }

          if (tokenData) {
            await userApi.saveFcmToken(String(tokenData));
          }
        } catch (tokenErr) {
          console.warn('[LocalNotificationService] Failed to register FCM token:', tokenErr);
        }
      }

      this.isConfigured = true;
    } catch (err) {
      console.warn('[LocalNotificationService] Failed to initialize notifications:', err);
    }
  }

  /**
   * Schedules a fallback notification when the app is placed in the background.
   * Will fire after `secondsRemaining` if the user hasn't returned to the app.
   */
  public async scheduleSedentaryFallback(secondsRemaining: number, limitMinutes: number): Promise<string | null> {
    if (Platform.OS === 'web') return null;

    try {
      // First cancel any existing scheduled notification to avoid duplicate alerts
      await this.cancelPendingNotification();

      // Only schedule if there is actual remaining time before the sedentary limit is reached
      if (secondsRemaining <= 0) return null;

      const delaySeconds = Math.round(secondsRemaining);
      const selectedTone = await this.getSelectedTone();
      const soundName = selectedTone.id === 'default' ? 'default' : `${selectedTone.id}.wav`;

      const id = await Notifications.scheduleNotificationAsync({
        content: {
          title: '🪑 Time for a Break!',
          body: "You've been inactive for a while. Take a 2-minute movement break. Try shoulder rolls, standing stretches, or a short walk.",
          sound: soundName,
          priority: Notifications.AndroidNotificationPriority.HIGH,
          data: {
            type: 'sedentary_alert',
            exerciseId: 'shoulder_rolls',
            limitMinutes,
          },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: delaySeconds,
          repeats: false,
          channelId: 'sedentary_alerts',
        },
      });

      this.pendingNotificationId = id;
      await AsyncStorage.setItem(NOTIFICATION_ID_KEY, id);
      console.log(`[LocalNotificationService] Scheduled background fallback notification in ${delaySeconds}s (id: ${id})`);
      return id;
    } catch (err) {
      console.warn('[LocalNotificationService] Error scheduling notification:', err);
      return null;
    }
  }

  public async getSelectedTone(): Promise<{ id: string; label: string; customUri?: string }> {
    try {
      const raw = await AsyncStorage.getItem(NOTIFICATION_TONE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {}
    return { id: 'default', label: 'Default Chime' };
  }

  public async setSelectedTone(tone: { id: string; label: string; customUri?: string }): Promise<void> {
    try {
      await AsyncStorage.setItem(NOTIFICATION_TONE_KEY, JSON.stringify(tone));
    } catch {}
  }

  public playTonePreview(toneId: string): void {
    try {
      const asset = SOUND_ASSETS[toneId];
      if (!asset) return;
      const player = createAudioPlayer(asset);
      player.play();
    } catch {}
  }

  /**
   * Cancels any pending scheduled sedentary notification (e.g., when user returns to foreground)
   */
  public async cancelPendingNotification(): Promise<void> {
    if (Platform.OS === 'web') return;

    try {
      let idToCancel = this.pendingNotificationId;
      if (!idToCancel) {
        idToCancel = await AsyncStorage.getItem(NOTIFICATION_ID_KEY);
      }

      if (idToCancel) {
        await Notifications.cancelScheduledNotificationAsync(idToCancel);
        this.pendingNotificationId = null;
        await AsyncStorage.removeItem(NOTIFICATION_ID_KEY);
        console.log(`[LocalNotificationService] Cancelled pending notification: ${idToCancel}`);
      }
    } catch (err) {
      console.warn('[LocalNotificationService] Failed to cancel notification:', err);
    }
  }
}

export const localNotificationService = new LocalNotificationService();
