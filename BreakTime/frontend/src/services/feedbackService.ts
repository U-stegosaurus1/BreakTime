import { Vibration, Platform } from 'react-native';

class FeedbackService {
  /**
   * Subtle haptic feedback for button taps and timer controls
   */
  public light(): void {
    if (Platform.OS === 'web') return;
    try {
      Vibration.vibrate(25);
    } catch (_) {}
  }

  /**
   * Medium haptic feedback for pause/play and resetting
   */
  public medium(): void {
    if (Platform.OS === 'web') return;
    try {
      Vibration.vibrate(45);
    } catch (_) {}
  }

  /**
   * Celebratory vibration pattern when completing an activity break or unlocking a badge
   */
  public success(): void {
    if (Platform.OS === 'web') return;
    try {
      // Short-wait-long pattern: [wait, vibrate, wait, vibrate]
      Vibration.vibrate([0, 100, 80, 220]);
    } catch (_) {}
  }

  /**
   * Attention-getting pattern when sedentary sitting limit is reached
   */
  public sedentaryAlert(): void {
    if (Platform.OS === 'web') return;
    try {
      Vibration.vibrate([0, 200, 120, 200, 120, 300]);
    } catch (_) {}
  }

  /**
   * Plays a pleasant synthesized chime (works on web and mobile browsers via Web Audio API)
   */
  public playChime(type: 'start' | 'complete' | 'alert' = 'start'): void {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      try {
        const AudioContext = (window as any).AudioContext || (window as any).webkitAudioContext;
        if (!AudioContext) return;
        const ctx = new AudioContext();

        if (type === 'start') {
          // Upbeat two-tone chime (523Hz -> 659Hz)
          this.playTone(ctx, 523.25, 0.15, 0);
          this.playTone(ctx, 659.25, 0.25, 0.15);
        } else if (type === 'complete') {
          // Triumphant 3-note celebration (523Hz -> 659Hz -> 784Hz)
          this.playTone(ctx, 523.25, 0.15, 0);
          this.playTone(ctx, 659.25, 0.15, 0.15);
          this.playTone(ctx, 783.99, 0.40, 0.30);
        } else if (type === 'alert') {
          // Gentle attention chime (440Hz -> 554Hz)
          this.playTone(ctx, 440.00, 0.2, 0);
          this.playTone(ctx, 554.37, 0.3, 0.2);
        }
      } catch (_) {}
    }
  }

  private playTone(ctx: any, freq: number, duration: number, delay: number): void {
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);

      gain.gain.setValueAtTime(0.2, ctx.currentTime + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(ctx.currentTime + delay);
      osc.stop(ctx.currentTime + delay + duration);
    } catch (_) {}
  }
}

export const feedbackService = new FeedbackService();
