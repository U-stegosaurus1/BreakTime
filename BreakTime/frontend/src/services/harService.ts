import * as tf from '@tensorflow/tfjs';
import {
  buildSensorWindow,
  analyzeSensorWindow,
  type SensorSample,
  type ActivityLabel,
} from './activityEngine';
import { sensorService } from './sensorService';

// Bundled trained HAR neural network (12 features -> 5 classes)
const HAR_MODEL_ASSET = require('../../assets/models/har_model.json');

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

const SMOOTH_WINDOW = 5;
const CONFIDENCE_THRESHOLD = 0.5;
const EMA_ALPHA = 0.4;

function decodeBase64ToArrayBuffer(b64: string): ArrayBuffer {
  if (typeof globalThis.atob === 'function') {
    const binary = globalThis.atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
  }
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const clean = b64.replace(/=+$/, '');
  const out = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let p = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const a = chars.indexOf(clean[i]);
    const b = chars.indexOf(clean[i + 1]);
    const c = chars.indexOf(clean[i + 2]);
    const d = chars.indexOf(clean[i + 3]);
    out[p++] = (a << 2) | (b >> 4);
    if (c >= 0) out[p++] = ((b & 15) << 4) | (c >> 2);
    if (d >= 0) out[p++] = ((c & 3) << 6) | d;
  }
  return out.buffer;
}

function extract12Features(window: SensorSample[]): number[] {
  const keys = ['ax', 'ay', 'az', 'gx', 'gy', 'gz'] as const;
  const means: number[] = [];
  const stds: number[] = [];

  for (const k of keys) {
    const vals = window.map((s) => s[k]);
    const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
    const variance = vals.reduce((a, b) => a + (b - mean) ** 2, 0) / vals.length;
    means.push(mean);
    stds.push(Math.sqrt(variance));
  }

  return [...means.slice(0, 3), ...stds.slice(0, 3), ...means.slice(3, 6), ...stds.slice(3, 6)];
}

export class HarService {
  private model: tf.LayersModel | null = null;
  private modelReady = false;
  private modelStatus = 'not-initialized';
  private labels: ActivityLabel[] = ['SITTING', 'STANDING', 'WALKING', 'RUNNING', 'UNKNOWN'];
  private predictionHistory: HarPrediction[] = [];
  private emaConfidence = 0.5;

  public async initializeModel(): Promise<boolean> {
    try {
      await tf.ready();
      const weightData = decodeBase64ToArrayBuffer(HAR_MODEL_ASSET.weightDataBase64);
      this.model = await tf.loadLayersModel(
        tf.io.fromMemory({
          modelTopology: HAR_MODEL_ASSET.modelTopology,
          weightSpecs: HAR_MODEL_ASSET.weightSpecs,
          weightData,
        })
      );
      if (Array.isArray(HAR_MODEL_ASSET.labels)) {
        this.labels = HAR_MODEL_ASSET.labels as ActivityLabel[];
      }
      this.modelReady = true;
      this.modelStatus = 'tfjs-model-ready';
      return true;
    } catch (error) {
      console.warn('[HarService] TF.js model load failed, using heuristic fallback:', error);
      this.model = null;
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
    const cadenceSpm = sensorService.getStepCadenceSpm();
    const analysis = analyzeSensorWindow(samples, cadenceSpm);
    const window = buildSensorWindow(samples);

    let rawActivity: ActivityLabel = analysis.activity;
    let rawConfidence = analysis.confidence;

    // Run real TensorFlow.js inference when model is loaded and window is sufficient
    if (this.model && window.length >= 15 && cadenceSpm < 30) {
      try {
        const features = extract12Features(window);
        const input = tf.tensor2d([features]);
        const output = this.model.predict(input) as tf.Tensor;
        const probs = await output.data();
        input.dispose();
        output.dispose();

        let bestIdx = 0;
        let bestProb = probs[0] ?? 0;
        for (let i = 1; i < probs.length; i++) {
          if (probs[i] > bestProb) {
            bestProb = probs[i];
            bestIdx = i;
          }
        }
        rawActivity = this.labels[bestIdx] || 'UNKNOWN';
        rawConfidence = bestProb;
      } catch {
        // fallback to heuristic analysis
      }
    }

    // Confidence filtering
    const filteredActivity: ActivityLabel =
      rawConfidence < CONFIDENCE_THRESHOLD ? 'UNKNOWN' : rawActivity;

    const raw: HarPrediction = {
      activity: filteredActivity,
      confidence: rawConfidence,
      timestamp: Date.now(),
      windowSize: window.length,
      isConfirmedSitting: filteredActivity === 'SITTING' && !analysis.isStationaryOnSurface,
      isStationaryOnSurface: analysis.isStationaryOnSurface,
      averageAcceleration: analysis.averageAcceleration,
      averageRotation: analysis.averageRotation,
    };

    // Sliding-window majority vote + EMA confidence smoothing
    this.predictionHistory.push(raw);
    if (this.predictionHistory.length > SMOOTH_WINDOW) {
      this.predictionHistory = this.predictionHistory.slice(-SMOOTH_WINDOW);
    }
    this.emaConfidence = EMA_ALPHA * raw.confidence + (1 - EMA_ALPHA) * this.emaConfidence;

    const counts: Partial<Record<ActivityLabel, number>> = {};
    for (const p of this.predictionHistory) {
      counts[p.activity] = (counts[p.activity] || 0) + 1;
    }
    let smoothedActivity = raw.activity;
    let maxCount = 0;
    for (const [label, count] of Object.entries(counts) as [ActivityLabel, number][]) {
      if (count > maxCount) {
        maxCount = count;
        smoothedActivity = label;
      }
    }

    return {
      ...raw,
      activity: smoothedActivity,
      confidence: Number(this.emaConfidence.toFixed(3)),
      isConfirmedSitting: smoothedActivity === 'SITTING' && !raw.isStationaryOnSurface,
    };
  }
}

export const harService = new HarService();
