import { Injectable, signal } from '@angular/core';

/**
 * Ambient atmospheric audio. Generates a soft pad using the WebAudio API so we
 * never depend on an external audio file. The track is a slow detuned drone
 * that suits the museum mood. Toggleable via HUD.
 */
@Injectable({ providedIn: 'root' })
export class AudioService {
  readonly isOn = signal(false);

  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private oscillators: OscillatorNode[] = [];
  private lfo: OscillatorNode | null = null;
  private lfoGain: GainNode | null = null;

  toggle(): void {
    if (this.isOn()) this.stop();
    else void this.start();
  }

  private async start(): Promise<void> {
    try {
      const Ctx = (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext);
      this.ctx = new Ctx();
      const ctx = this.ctx;
      // Mark on immediately so HUD reflects the user gesture even if scheduling races.
      this.isOn.set(true);

      // Some Chromium builds suspend the context until resume() is awaited inside the
      // user-gesture frame. Always await before scheduling parameters.
      if (ctx.state === 'suspended') {
        try { await ctx.resume(); } catch { /* noop */ }
      }

      this.master = ctx.createGain();
      this.master.gain.value = 0;
      this.master.connect(ctx.destination);

      // Warm pad: detuned sine + triangle, soft lowpass
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 900;
      filter.Q.value = 0.4;
      filter.connect(this.master);

      const freqs = [98, 130.81, 196, 261.63]; // G2, C3, G3, C4 — open warm chord
      this.oscillators = freqs.map((f, i) => {
        const o = ctx.createOscillator();
        o.type = i % 2 === 0 ? 'sine' : 'triangle';
        o.frequency.value = f;
        o.detune.value = (i - 1.5) * 4;
        const g = ctx.createGain();
        g.gain.value = 0.18;
        o.connect(g).connect(filter);
        o.start();
        return o;
      });

      // Slow LFO modulating filter cutoff for breathing motion
      this.lfo = ctx.createOscillator();
      this.lfo.type = 'sine';
      this.lfo.frequency.value = 0.08;
      this.lfoGain = ctx.createGain();
      this.lfoGain.gain.value = 280;
      this.lfo.connect(this.lfoGain).connect(filter.frequency);
      this.lfo.start();

      // Fade in
      const now = ctx.currentTime;
      this.master.gain.setValueAtTime(0, now);
      this.master.gain.linearRampToValueAtTime(0.22, now + 2.2);
    } catch (e) {
      console.warn('Audio failed to start', e);
      this.isOn.set(false);
    }
  }

  private stop(): void {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(this.master.gain.value, now);
    this.master.gain.linearRampToValueAtTime(0.0001, now + 1.2);
    const oscs = this.oscillators;
    const lfo = this.lfo;
    window.setTimeout(() => {
      try {
        oscs.forEach(o => o.stop());
        lfo?.stop();
        ctx.close();
      } catch { /* noop */ }
      this.oscillators = [];
      this.lfo = null;
      this.lfoGain = null;
      this.master = null;
      this.ctx = null;
    }, 1400);
    this.isOn.set(false);
  }
}
