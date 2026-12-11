import type { ActivityLabel, BreakActivityType, HAR_ACTIVITY_TYPES, BREAK_ACTIVITY_TYPES } from '../types/activity';

export type SensorSample = {
  ax: number;
  ay: number;
  az: number;
  gx: number;
  gy: number;
  gz: number;
  timestamp: number;
};

export type { ActivityLabel, BreakActivityType, HAR_ACTIVITY_TYPES, BREAK_ACTIVITY_TYPES };

// ── Recommended Detection Configuration (UCI HAPT & Real-Device Specs) ──
export const SENSOR_SAMPLING_RATE_HZ = 10;   // ~10 Hz sampling rate (100ms)
export const HAR_WINDOW_DURATION_SEC = 5;    // 5.0 seconds sensor window
export const HAR_WINDOW_SAMPLES = 50;        // 50 samples per 5-second window at 10 Hz
export const HAR_WINDOW_STEP_SAMPLES = 25;   // 50% window overlap (25 samples / 2.5s evaluation)
export const DEFAULT_SEDENTARY_LIMIT_MIN = 30; // 30 minutes default sitting limit

export const buildSensorWindow = (samples: SensorSample[]): SensorSample[] => {
  return [...samples].slice(-HAR_WINDOW_SAMPLES);
};

const getMean = (values: number[]) => {
  if (!values.length) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
};

const getStdDev = (values: number[]) => {
  if (!values.length) return 0;
  const mean = getMean(values);
  const variance = values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length;
  return Math.sqrt(variance);
};

export const normalizeWindow = (samples: SensorSample[]) => {
  const keys = ['ax', 'ay', 'az', 'gx', 'gy', 'gz'] as const;
  const normalized = samples.map((sample) => ({ ...sample }));

  for (const key of keys) {
    const values = samples.map((sample) => sample[key]);
    const mean = getMean(values);
    const stdDev = getStdDev(values);

    for (const sample of normalized) {
      sample[key] = stdDev === 0 ? 0 : (sample[key] - mean) / stdDev;
    }
  }

  return normalized;
};

export interface ClassificationResult {
  activity: ActivityLabel;
  confidence: number;
  isStationaryOnSurface: boolean;
  isConfirmedSitting: boolean;
  accelStdDev: number;
  averageAcceleration: number;
  averageRotation: number;
}

/**
 * Classifies a 5-second sensor window (50 samples at 10 Hz)
 * Distinguishes between:
 * 1. Confirmed human SITTING (low gross motion, but human micro-sway present)
 * 2. Stationary on flat surface / UNKNOWN (zero variance, phone on table — NOT counted as sitting)
 * 3. STANDING (upright postural presence)
 * 4. WALKING / RUNNING (rhythmic dynamic gait)
 */
export const classifySensorWindow = (samples: SensorSample[]): ActivityLabel => {
  const result = analyzeSensorWindow(samples);
  return result.activity;
};

export const analyzeSensorWindow = (
  samples: SensorSample[],
  stepCadenceSpm = 0
): ClassificationResult => {
  const window = buildSensorWindow(samples);
  if (window.length < 15) {
    return {
      activity: 'UNKNOWN',
      confidence: 0.3,
      isStationaryOnSurface: false,
      isConfirmedSitting: false,
      accelStdDev: 0,
      averageAcceleration: 0,
      averageRotation: 0,
    };
  }

  // Normalize window for consistent feature preprocessing
  normalizeWindow(window);

  const accelMagnitudes = window.map((s) => Math.hypot(s.ax, s.ay, s.az));
  const gyroMagnitudes = window.map((s) => Math.hypot(s.gx, s.gy, s.gz));

  const averageAcceleration = getMean(accelMagnitudes);
  const accelStdDev = getStdDev(accelMagnitudes);
  const averageRotation = getMean(gyroMagnitudes);
  const motionEnergy = averageAcceleration + averageRotation;

  // Rule 1: Phone is completely stationary on an inanimate flat surface (e.g., table/desk).
  // Near-zero variance (< 0.025g) and near-zero gyro (< 0.03 rad/s).
  // CRITICAL: Do NOT assume user is sitting! Mark as UNCERTAIN / UNKNOWN.
  const isStationaryOnSurface = accelStdDev < 0.025 && averageRotation < 0.03;
  if (isStationaryOnSurface) {
    return {
      activity: 'UNKNOWN',
      confidence: 0.45,
      isStationaryOnSurface: true,
      isConfirmedSitting: false,
      accelStdDev,
      averageAcceleration,
      averageRotation,
    };
  }

  // Rule 2: Active Dynamic Locomotion (WALKING / RUNNING)
  if (motionEnergy > 2.6 || accelStdDev > 0.85) {
    return {
      activity: 'RUNNING',
      confidence: 0.92,
      isStationaryOnSurface: false,
      isConfirmedSitting: false,
      accelStdDev,
      averageAcceleration,
      averageRotation,
    };
  }

  if (accelStdDev >= 0.35 || motionEnergy > 1.35) {
    return {
      activity: 'WALKING',
      confidence: 0.89,
      isStationaryOnSurface: false,
      isConfirmedSitting: false,
      accelStdDev,
      averageAcceleration,
      averageRotation,
    };
  }

  // Rule 1b: Pedometer cadence fusion (steps/min)
  if (stepCadenceSpm >= 110) {
    return {
      activity: 'RUNNING',
      confidence: 0.92,
      isStationaryOnSurface: false,
      isConfirmedSitting: false,
      accelStdDev: 0,
      averageAcceleration: 0,
      averageRotation: 0,
    };
  }
  if (stepCadenceSpm >= 30) {
    return {
      activity: 'WALKING',
      confidence: 0.9,
      isStationaryOnSurface: false,
      isConfirmedSitting: false,
      accelStdDev: 0,
      averageAcceleration: 0,
      averageRotation: 0,
    };
  }

  // Rule 3: Confirmed SITTING
  // Human is in physical contact with device while sitting.
  // Micro-tremors/breathing cause mild standard deviation (0.025 - 0.22g),
  // but gross acceleration remains close to 1g (gravity) and low rotation (< 0.45).
  if (accelStdDev >= 0.025 && accelStdDev < 0.22 && averageRotation < 0.45 && averageAcceleration < 1.15) {
    return {
      activity: 'SITTING',
      confidence: 0.86,
      isStationaryOnSurface: false,
      isConfirmedSitting: true,
      accelStdDev,
      averageAcceleration,
      averageRotation,
    };
  }

  // Rule 4: STANDING
  // Upright, subtle postural balance adjustments (0.22 - 0.35g) without rhythmic gait.
  if (averageAcceleration >= 0.85 && averageAcceleration <= 1.25 && accelStdDev >= 0.22 && accelStdDev < 0.35 && averageRotation < 0.65) {
    return {
      activity: 'STANDING',
      confidence: 0.81,
      isStationaryOnSurface: false,
      isConfirmedSitting: false,
      accelStdDev,
      averageAcceleration,
      averageRotation,
    };
  }

  // Rule 5: Fallback — Uncertain classification
  // Do NOT count as sitting. Mark as UNKNOWN.
  return {
    activity: 'UNKNOWN',
    confidence: 0.5,
    isStationaryOnSurface: false,
    isConfirmedSitting: false,
    accelStdDev,
    averageAcceleration,
    averageRotation,
  };
};
