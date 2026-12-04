
import React, { useEffect, useRef } from 'react';
import * as WebBrowser from 'expo-web-browser';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

WebBrowser.maybeCompleteAuthSession();
import AppNavigator, { navigationRef } from './src/navigation/AppNavigator';
import { useThemeStore } from './src/store/themeStore';
import { Appearance } from 'react-native';
import { useTheme } from './src/theme/useTheme';
import { 
  useFonts,
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold
} from '@expo-google-fonts/poppins';
import { ActivityIndicator, View, Alert, AppState, type AppStateStatus, StatusBar } from 'react-native';
import * as Notifications from 'expo-notifications';
import { sensorService } from './src/services/sensorService';
import { harService } from './src/services/harService';
import { sedentaryEngine } from './src/services/sedentaryEngine';
import { useAuthStore } from './src/store/authStore';
import { activityApi, notificationApi } from './src/services/api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { isFirebaseConfigured } from './src/config/firebase';
import { injectWebStyles } from './src/styles/injectWebStyles';

injectWebStyles();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30000 },
  },
});

export default function App() {
  const { loadStoredTheme, setDarkMode } = useThemeStore();
  const { colors, isDarkMode } = useTheme();
  const { isAuthenticated } = useAuthStore();
  const syncIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastLoggedHarRef = useRef<string | null>(null);
  const lastLoggedAtRef = useRef(0);
  const sedentaryStartRef = useRef<number>(Date.now());
  const lastSedentaryWarningRef = useRef<number>(0);

  const [fontsLoaded] = useFonts({
    'Poppins-Regular': Poppins_400Regular,
    'Poppins-Medium': Poppins_500Medium,
    'Poppins-SemiBold': Poppins_600SemiBold,
    'Poppins-Bold': Poppins_700Bold,
  });

  useEffect(() => {
    loadStoredTheme();
  }, [loadStoredTheme]);

  // Sync with system color scheme
  useEffect(() => {
    const colorScheme = Appearance.getColorScheme();
    setDarkMode(colorScheme === 'dark');
    const subscription = Appearance.addChangeListener(({ colorScheme }) => {
      setDarkMode(colorScheme === 'dark');
    });
    return () => subscription.remove();
  }, [setDarkMode]);

  useEffect(() => {
    if (!isAuthenticated || !isFirebaseConfigured) {
      if (syncIntervalRef.current) {
        clearInterval(syncIntervalRef.current);
        syncIntervalRef.current = null;
      }
      sedentaryEngine.stop();
      return;
    }

    let mounted = true;

    const startSensorMonitoring = async () => {
      try {
        // Initialize sedentary detection engine with reminder alert prompt
        await sedentaryEngine.init(({ sittingMinutes, limitMinutes }) => {
          Alert.alert(
            '🪑 Time for a Break!',
            `You've been inactive for a while. Take a 2-minute movement break.\n\nTry shoulder rolls, standing stretches, or a short walk.`,
            [
              { text: 'Snooze 15m', style: 'cancel' },
              {
                text: 'Take a Break',
                style: 'default',
                onPress: () => {
                  if (navigationRef.isReady()) {
                    navigationRef.navigate('ActivityBreak', { type: 'shoulder_rolls' });
                  }
                },
              },
            ]
          );
        });

        await sedentaryEngine.start();

        // Background HAR sync for logging walking steps & active minutes
        syncIntervalRef.current = setInterval(async () => {
          if (!mounted) return;

          const samples = sensorService.getBuffer();
          if (samples.length < 15) return;

          const prediction = await harService.predictActivity(samples);
          const detected = prediction.activity;
          const now = Date.now();

          // If walking/running/standing is detected, log activity points
          if (detected === 'WALKING' || detected === 'RUNNING' || detected === 'STANDING') {
            const cooldownMs = 60000;
            if (lastLoggedHarRef.current === detected && now - lastLoggedAtRef.current < cooldownMs) {
              return;
            }

            const activityTypeMap: Record<string, { type: string; value: number; unit: string }> = {
              WALKING: { type: 'steps', value: Math.max(10, Math.round(samples.length * 2)), unit: 'steps' },
              RUNNING: { type: 'steps', value: Math.max(20, Math.round(samples.length * 3)), unit: 'steps' },
              STANDING: { type: 'active_minutes', value: 1, unit: 'minutes' },
            };

            const mapped = activityTypeMap[detected];
            if (!mapped) return;

            try {
              await activityApi.log({
                activityType: mapped.type,
                value: mapped.value,
                unit: mapped.unit,
                notes: `Auto-detected by HAR (${detected.toLowerCase()})`,
                metadata: {
                  source: 'sensor_har',
                  detectedActivity: detected,
                  confidence: prediction.confidence,
                },
              });

              lastLoggedHarRef.current = detected;
              lastLoggedAtRef.current = now;
            } catch (error) {
              console.warn('HAR activity sync failed:', error);
            }
          }
        }, 15000);
      } catch (error) {
        console.warn('Sensor monitoring failed to start:', error);
      }
    };

    startSensorMonitoring();

    // Layer 2: AppState transition listener (Background vs Active)
    const appStateSub = AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
      if (nextAppState === 'background' || nextAppState === 'inactive') {
        sedentaryEngine.handleAppBackground();
      } else if (nextAppState === 'active') {
        sedentaryEngine.handleAppForeground();
      }
    });

    // Layer 2: Handle notification tap when user opens app from background notification
    const responseSub = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response?.notification?.request?.content?.data;
      if (data?.type === 'sedentary_alert' && navigationRef.isReady()) {
        navigationRef.navigate('ActivityBreak', { type: (data.exerciseId as string) || 'shoulder_rolls' });
      }
    });

    return () => {
      mounted = false;
      appStateSub.remove();
      responseSub.remove();
      if (syncIntervalRef.current) {
        clearInterval(syncIntervalRef.current);
        syncIntervalRef.current = null;
      }
      sedentaryEngine.stop();
    };
  }, [isAuthenticated]);

  if (!fontsLoaded) {
    return (
      <View style={{flex:1,justifyContent:'center',alignItems:'center',backgroundColor:colors.background}}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />
      <GestureHandlerRootView style={{ flex: 1 }}>
        <SafeAreaProvider>
          <QueryClientProvider client={queryClient}>
            <AppNavigator />
          </QueryClientProvider>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </>
  );
}

