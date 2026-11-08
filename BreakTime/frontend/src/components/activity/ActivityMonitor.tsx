import React, { useEffect, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { BREAK_ACTIVITY_OPTIONS, HAR_ACTIVITY_LABELS, type ActivityType } from '../../types/activity';

export { BREAK_ACTIVITY_OPTIONS, HAR_ACTIVITY_LABELS };
export type { ActivityType };

export interface ActivityReading {
  x: number;
  y: number;
  z: number;
  magnitude: number;
  timestamp: number;
}

export interface ActivityMonitorProps {
  enabled?: boolean;
  sedentaryThresholdMs?: number;
  sampleIntervalMs?: number;
  onActivityChange?: (activity: ActivityType, confidence: number) => void;
  onSedentaryWarning?: (minutes: number) => void;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

export function classifyActivity(magnitude: number): ActivityType {
  if (magnitude < 0.35) return 'sitting';
  if (magnitude < 0.9) return 'standing';
  if (magnitude < 1.8) return 'walking';
  if (magnitude < 3.2) return 'running';
  return 'unknown';
}

export function buildReading(): ActivityReading {
  const raw = Math.random() * 3.5;
  const x = Number((Math.random() * 2 - 1).toFixed(3));
  const y = Number((Math.random() * 2 - 1).toFixed(3));
  const z = Number((Math.random() * 2 - 1).toFixed(3));

  return {
    x,
    y,
    z,
    magnitude: Number(clamp(raw, 0, 4).toFixed(3)),
    timestamp: Date.now(),
  };
}

export const ActivityMonitor: React.FC<ActivityMonitorProps> = ({
  enabled = true,
  sedentaryThresholdMs = 30 * 60 * 1000,
  sampleIntervalMs = 5000,
  onActivityChange,
  onSedentaryWarning,
}) => {
  const lastActivityRef = useRef<ActivityType>('sitting');
  const sedentarySinceRef = useRef<number>(Date.now());
  const appStateRef = useRef<AppStateStatus>('active');

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }

    const handleAppState = (nextState: AppStateStatus) => {
      appStateRef.current = nextState;

      if (nextState !== 'active') {
        sedentarySinceRef.current = Date.now();
      }
    };

    const subscription = AppState.addEventListener('change', handleAppState);

    const timer = setInterval(() => {
      if (appStateRef.current !== 'active') {
        return;
      }

      const reading = buildReading();
      const activity = classifyActivity(reading.magnitude);
      const confidence = clamp(
        100 - Math.abs(reading.magnitude - (activity === 'sitting' ? 0.2 : activity === 'standing' ? 0.7 : activity === 'walking' ? 1.4 : activity === 'running' ? 2.4 : 2.8)) * 28,
        50,
        100
      );

      if (activity !== lastActivityRef.current) {
        lastActivityRef.current = activity;
        onActivityChange?.(activity, Math.round(confidence));
      }

      if (activity === 'sitting') {
        const elapsed = Date.now() - sedentarySinceRef.current;

        if (elapsed >= sedentaryThresholdMs) {
          onSedentaryWarning?.(Math.floor(elapsed / 60000));
          sedentarySinceRef.current = Date.now();
        }
      } else {
        sedentarySinceRef.current = Date.now();
      }
    }, sampleIntervalMs);

    return () => {
      clearInterval(timer);
      subscription?.remove?.();
    };
  }, [enabled, sedentaryThresholdMs, sampleIntervalMs, onActivityChange, onSedentaryWarning]);

  return null;
};

export default ActivityMonitor;
