import {
  buildSensorWindow,
  analyzeSensorWindow,
  type SensorSample,
  type ActivityLabel,
  type ClassificationResult,
} from './activityEngine';

const loadTf = async (): Promise<{ ready?: () => Promise<void> } | null> => {
  try {
    return require('@tensorflow/tfjs');
  } catch {
    return null;
  }
};

export type HarPrediction = {
  activity: ActivityLabel;
  confidence: number;
  timestamp: number;
  windowSize: number;
  isConfirmedSitting: boolean;
  isStationaryOnSurface: boolean;
  averageAcceleration: number;
  averageRotation: number;
};

export class HarService {
  private modelReady = false;
  private modelStatus = 'not-initialized';

  public async initializeModel(): Promise<boolean> {
    try {
      const tf = await loadTf();
      if (!tf || typeof tf.ready !== 'function') {
        this.modelReady = false;
        this.modelStatus = 'heuristic-ready';
        return true;
      }

      await tf.ready();
      this.modelReady = true;
      this.modelStatus = 'ready';
      return true;
    } catch (error) {
      this.modelReady = false;
      this.modelStatus = 'heuristic-ready';
      return true;
    }
  }

  public getStatus() {
    return {
      ready: this.modelReady,
      status: this.modelStatus,
    };
  }

  public async predictActivity(samples: SensorSample[]): Promise<HarPrediction> {
    const analysis = analyzeSensorWindow(samples);
    const window = buildSensorWindow(samples);

    return {
      activity: analysis.activity,
      confidence: analysis.confidence,
      timestamp: Date.now(),
      windowSize: window.length,
      isConfirmedSitting: analysis.isConfirmedSitting,
      isStationaryOnSurface: analysis.isStationaryOnSurface,
      averageAcceleration: analysis.averageAcceleration,
      averageRotation: analysis.averageRotation,
    };
  }
}

export const harService = new HarService();
