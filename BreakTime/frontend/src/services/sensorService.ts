import { Accelerometer, Gyroscope, Pedometer } from 'expo-sensors';
import type { SensorSample } from './activityEngine';

export type SensorMonitorState = 'idle' | 'monitoring' | 'error';

export class SensorService {
  private accelerometerSubscription: { remove: () => void } | null = null;
  private gyroscopeSubscription: { remove: () => void } | null = null;
  private pedometerSubscription: { remove: () => void } | null = null;
  private state: SensorMonitorState = 'idle';
  private sensorBuffer: SensorSample[] = [];
  private lastAccelerometer: { x: number; y: number; z: number } | null = null;
  private lastGyroscope: { x: number; y: number; z: number } | null = null;
  private lastStepCount = 0;

  public async startMonitoring(onSample?: (sample: SensorSample) => void): Promise<void> {
    if (this.state === 'monitoring') return;

    try {
      this.accelerometerSubscription = Accelerometer.addListener((event) => {
        this.lastAccelerometer = event;
        this.tryPushSample();
        if (onSample) {
          const sample = this.buildSample();
          if (sample) onSample(sample);
        }
      });

      this.gyroscopeSubscription = Gyroscope.addListener((event) => {
        this.lastGyroscope = event;
        this.tryPushSample();
      });

      this.pedometerSubscription = Pedometer.watchStepCount((event) => {
        this.lastStepCount = event.steps ?? this.lastStepCount;
      });

      Accelerometer.setUpdateInterval(100);
      Gyroscope.setUpdateInterval(100);
      this.state = 'monitoring';
    } catch (error) {
      this.state = 'error';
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
  }

  public getBuffer(): SensorSample[] {
    return [...this.sensorBuffer];
  }

  public getStatus(): { state: SensorMonitorState; steps: number } {
    return {
      state: this.state,
      steps: this.lastStepCount,
    };
  }

  private tryPushSample(): void {
    const sample = this.buildSample();
    if (!sample) return;

    this.sensorBuffer.push(sample);
    if (this.sensorBuffer.length > 200) {
      this.sensorBuffer = this.sensorBuffer.slice(-200);
    }
  }

  private buildSample(): SensorSample | null {
    if (!this.lastAccelerometer || !this.lastGyroscope) return null;

    return {
      ax: this.lastAccelerometer.x,
      ay: this.lastAccelerometer.y,
      az: this.lastAccelerometer.z,
      gx: this.lastGyroscope.x,
      gy: this.lastGyroscope.y,
      gz: this.lastGyroscope.z,
      timestamp: Date.now(),
    };
  }
}

export const sensorService = new SensorService();
