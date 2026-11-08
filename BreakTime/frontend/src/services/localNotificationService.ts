import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const NOTIFICATION_ID_KEY = 'pending_sedentary_notification_id';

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

      const delaySeconds = Math.max(5, Math.round(secondsRemaining));

      const id = await Notifications.scheduleNotificationAsync({
        content: {
          title: '🪑 Time for a Break!',
          body: "You've been inactive for a while. Take a 2-minute movement break. Try shoulder rolls, standing stretches, or a short walk.",
          sound: 'default',
          priority: Notifications.AndroidNotificationPriority.HIGH,
          data: {
            type: 'sedentary_alert',
            exerciseId: 'shoulder_rolls',
            limitMinutes,
          },
        },
        trigger: {
          seconds: delaySeconds,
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
