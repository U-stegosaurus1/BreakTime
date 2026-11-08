import { buildSensorWindow, classifySensorWindow } from '../src/services/activityEngine';

describe('activity engine', () => {
  it('builds a window from sensor events', () => {
    const window = buildSensorWindow([
      { ax: 0.2, ay: 0.1, az: 0.9, gx: 0.1, gy: 0.2, gz: 0.3, timestamp: 1 },
      { ax: 0.5, ay: 0.2, az: 0.8, gx: 0.2, gy: 0.1, gz: 0.4, timestamp: 2 },
      { ax: 0.7, ay: 0.3, az: 1.1, gx: 0.3, gy: 0.2, gz: 0.4, timestamp: 3 },
    ]);

    expect(window.length).toBe(3);
    expect(window[0].ax).toBeCloseTo(0.2, 5);
  });

  it('classifies active movement as walking', () => {
    const samples = Array.from({ length: 12 }, (_, index) => ({
      ax: 0.1 + (index % 3) * 0.8,
      ay: 0.5 + (index % 2) * 0.7,
      az: 0.9 + (index % 4) * 0.4,
      gx: 0.2 + (index % 5) * 0.1,
      gy: 0.3 + (index % 3) * 0.2,
      gz: 0.1 + (index % 2) * 0.3,
      timestamp: index,
    }));

    expect(classifySensorWindow(samples)).toBe('WALKING');
  });
});
