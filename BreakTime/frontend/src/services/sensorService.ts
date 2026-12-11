import { Accelerometer, Gyroscope, Pedometer } from 'expo-sensors';
import type { SensorSample } from './activityEngine';

export type SensorMonitorState = 'idle' | 'monitoring' | 'error';

export interface SensorAvailability {
  accelerometer: boolean;
  gyroscope: boolean;
  pedometer: boolean;
}

const MAX_SYNC_DRIFT_MS = 150;

export class SensorService {
  private accelerometerSubscription: { remove: () => void } | null = null;
  private gyroscopeSubscription: { remove: () => void } | null = null;
  private pedometerSubscription: { remove: () => void } | null = null;
  private state: SensorMonitorState = 'idle';
  private lastError: string | null = null;
  private availability: SensorAvailability = {
    accelerometer: false,
    gyroscope: false,
    pedometer: false,
  };

  private sensorBuffer: SensorSample[] = [];
  private lastAccelerometer: { x: number; y: number; z: number; at: number } | null = null;
  private lastGyroscope: { x: number; y: number; z: number; at: number } | null = null;
  private lastSampleAt = 0;

  private lastStepCount = 0;
  private stepHistory: { steps: number; at: number }[] = [];

  public async checkAvailability(): Promise<SensorAvailability> {
    const [accel, gyro, pedo] = await Promise.all([
      Accelerometer.isAvailableAsync().catch(() => false),
      Gyroscope.isAvailableAsync().catch(() => false),
      Pedometer.isAvailableAsync().catch(() => false),
    ]);
    this.availability = { accelerometer: accel, gyroscope: gyro, pedometer: pedo };
    return this.availability;
  }

  public async startMonitoring(onSample?: (sample: SensorSample) => void): Promise<void> {
    if (this.state === 'monitoring') return;
    this.lastError = null;

    try {
      const avail = await this.checkAvailability();

      if (!avail.accelerometer && !avail.pedometer) {
        this.state = 'error';
        this.lastError = 'No motion sensors available on this device.';
        return;
      }

      if (avail.accelerometer) {
        Accelerometer.setUpdateInterval(100);
        this.accelerometerSubscription = Accelerometer.addListener((event) => {
          this.lastAccelerometer = { ...event, at: Date.now() };
          const sample = this.tryPushSample();
          if (sample && onSample) onSample(sample);
        });
      }

      if (avail.gyroscope) {
        Gyroscope.setUpdateInterval(100);
        this.gyroscopeSubscription = Gyroscope.addListener((event) => {
          this.lastGyroscope = { ...event, at: Date.now() };
          const sample = this.tryPushSample();
          if (sample && onSample) onSample(sample);
        });
      }

      if (avail.pedometer) {
        try {
          if (typeof (Pedometer as any).requestPermissionsAsync === 'function') {
            await (Pedometer as any).requestPermissionsAsync();
          }
          this.pedometerSubscription = Pedometer.watchStepCount((event) => {
            const steps = event.steps ?? this.lastStepCount;
            this.lastStepCount = steps;
            const now = Date.now();
            this.stepHistory.push({ steps, at: now });
            // Keep last 15 seconds of step history for cadence calculation
            this.stepHistory = this.stepHistory.filter((s) => now - s.at <= 15000);
          });
        } catch (pedErr: any) {
          console.warn('[SensorService] Pedometer permission/start error:', pedErr?.message || pedErr);
        }
      }

      this.state = 'monitoring';
    } catch (error: any) {
      this.state = 'error';
      this.lastError = error?.message || 'Failed to start sensor monitoring.';
      throw error;
    }
  }

  public stopMonitoring(): void {
    this.accelerometerSubscription?.remove();
    this.gyroscopeSubscription?.remove();
    this.pedometerSubscription?.remove();
    this.accelerometerSubscription = null;
    this.gyroscopeSubscription = null;
    this.pedometerSubscription = null;
    this.state = 'idle';
    this.sensorBuffer = [];
    this.stepHistory = [];
  }

  public getBuffer(): SensorSample[] {
    return [...this.sensorBuffer];
  }

  /**
   * Returns current walking cadence in steps per minute (SPM) over the last 10–15s.
   */
  public getStepCadenceSpm(): number {
    const now = Date.now();
    const recent = this.stepHistory.filter((s) => now - s.at <= 15000);
    if (recent.length < 2) return 0;
    const first = recent[0];
    const last = recent[recent.length - 1];
    const dtMin = (last.at - first.at) / 60000;
    if (dtMin <= 0.02) return 0;
    return Math.max(0, Math.round((last.steps - first.steps) / dtMin));
  }

  public getStatus(): {
    state: SensorMonitorState;
    steps: number;
    cadenceSpm: number;
    availability: SensorAvailability;
    lastError: string | null;
  } {
    return {
      state: this.state,
      steps: this.lastStepCount,
      cadenceSpm: this.getStepCadenceSpm(),
      availability: this.availability,
      lastError: this.lastError,
    };
  }

  private tryPushSample(): SensorSample | null {
    const sample = this.buildSample();
    if (!sample) return null;

    this.sensorBuffer.push(sample);
    if (this.sensorBuffer.length > 200) {
      this.sensorBuffer = this.sensorBuffer.slice(-200);
    }
    return sample;
  }

  private buildSample(): SensorSample | null {
    if (!this.lastAccelerometer) return null;

    // If gyroscope is available, enforce timestamp synchronization within MAX_SYNC_DRIFT_MS
    if (this.availability.gyroscope) {
      if (!this.lastGyroscope) return null;
      const drift = Math.abs(this.lastAccelerometer.at - this.lastGyroscope.at);
      if (drift > MAX_SYNC_DRIFT_MS) return null;
    }

    const ts = this.lastGyroscope
      ? Math.round((this.lastAccelerometer.at + this.lastGyroscope.at) / 2)
      : this.lastAccelerometer.at;

    // Avoid duplicate samples at the exact same timestamp
    if (ts <= this.lastSampleAt) return null;
    this.lastSampleAt = ts;

    return {
      ax: this.lastAccelerometer.x,
      ay: this.lastAccelerometer.y,
      az: this.lastAccelerometer.z,
      gx: this.lastGyroscope?.x ?? 0,
      gy: this.lastGyroscope?.y ?? 0,
      gz: this.lastGyroscope?.z ?? 0,
      timestamp: ts,
    };
  }
}

export const sensorService = new SensorService();
