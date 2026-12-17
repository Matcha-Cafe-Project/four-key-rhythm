export type MusicEventKind = "kick" | "snare" | "hat" | "bass" | "chord";

export interface MusicEvent {
  time: number;
  kind: MusicEventKind;
  freq?: number;
  freqs?: number[];
  velocity: number;
}

let sharedContext: AudioContext | null = null;

export const getAudioContext = (): AudioContext => {
  if (!sharedContext) {
    sharedContext = new AudioContext();
  }
  return sharedContext;
};

export const unlockAudio = () => {
  const ctx = getAudioContext();
  if (ctx.state === "suspended") {
    void ctx.resume();
  }
  return ctx;
};

const PROGRESSION = [
  { root: 110, chord: [220, 261.63, 329.63] },
  { root: 87.31, chord: [174.61, 220, 261.63] },
  { root: 130.81, chord: [261.63, 329.63, 392] },
  { root: 98, chord: [196, 246.94, 293.66] },
];

const BASS_RATIOS = [1, 1, 2, 1, 1, 1.5, 2, 1];

export const buildMusicEvents = (
  bpm: number,
  totalBeats: number,
): MusicEvent[] => {
  const beatSeconds = 60 / bpm;
  const bars = Math.floor(totalBeats / 4);
  const events: MusicEvent[] = [];
  const at = (bar: number, beat: number) => (bar * 4 + beat) * beatSeconds;

  for (let bar = 0; bar < bars; bar += 1) {
    const harmony = PROGRESSION[bar % PROGRESSION.length]!;
    const isIntro = bar < 2;
    const isLast = bar === bars - 1;

    events.push({ time: at(bar, 0), kind: "kick", velocity: 1 });
    events.push({ time: at(bar, 2), kind: "kick", velocity: 0.9 });
    if (!isIntro && bar % 2 === 1) {
      events.push({ time: at(bar, 2.5), kind: "kick", velocity: 0.6 });
    }

    events.push({ time: at(bar, 1), kind: "snare", velocity: 0.85 });
    if (!isLast) {
      events.push({ time: at(bar, 3), kind: "snare", velocity: 0.9 });
    }

    for (let step = 0; step < 8; step += 1) {
      const beat = step / 2;
      if (isLast && beat > 2) break;
      events.push({
        time: at(bar, beat),
        kind: "hat",
        velocity: step % 2 === 0 ? 0.55 : 0.9,
      });
    }

    for (let step = 0; step < 8; step += 1) {
      const beat = step / 2;
      if (isLast && beat > 2) break;
      if (isIntro && step % 2 === 1) continue;
      events.push({
        time: at(bar, beat),
        kind: "bass",
        freq: harmony.root * BASS_RATIOS[step]!,
        velocity: step % 2 === 0 ? 1 : 0.72,
      });
    }

    events.push({
      time: at(bar, 0),
      kind: "chord",
      freqs: harmony.chord,
      velocity: 1,
    });
    if (!isLast) {
      events.push({
        time: at(bar, 2.5),
        kind: "chord",
        freqs: harmony.chord,
        velocity: 0.7,
      });
    }
  }

  events.sort((a, b) => a.time - b.time);
  return events;
};

const makeNoiseBuffer = (ctx: AudioContext) => {
  const length = Math.floor(ctx.sampleRate * 0.4);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
};

const HIT_FREQUENCIES = [523.25, 659.25, 783.99, 1046.5];

export class AudioEngine {
  private ctx: AudioContext;
  private master: GainNode;
  private musicGain: GainNode;
  private fxGain: GainNode;
  private noise: AudioBuffer;
  private events: MusicEvent[];
  private sources: AudioScheduledSourceNode[] = [];
  private timer: number | null = null;
  private nextIndex = 0;
  private startTime = 0;
  private volume = 0.8;
  private hitSounds = true;
  private running = false;
  private stopped = false;

  constructor(bpm: number, totalBeats: number, volume: number, hitSounds: boolean) {
    this.ctx = unlockAudio();
    this.volume = volume;
    this.hitSounds = hitSounds;
    this.noise = makeNoiseBuffer(this.ctx);
    this.events = buildMusicEvents(bpm, totalBeats);

    this.master = this.ctx.createGain();
    this.master.gain.value = (this.volume / 100) * 0.9;
    this.master.connect(this.ctx.destination);

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.8;
    this.musicGain.connect(this.master);

    this.fxGain = this.ctx.createGain();
    this.fxGain.gain.value = 0.9;
    this.fxGain.connect(this.master);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.startTime = this.ctx.currentTime + 0.35;
    this.nextIndex = 0;
    this.tick();
    this.timer = window.setInterval(() => this.tick(), 25);
  }

  currentTime() {
    return this.ctx.currentTime - this.startTime;
  }

  setVolume(volume: number) {
    this.volume = volume;
    const target = (volume / 100) * 0.9;
    this.master.gain.setTargetAtTime(target, this.ctx.currentTime, 0.02);
  }

  setHitSounds(enabled: boolean) {
    this.hitSounds = enabled;
  }

  pause() {
    if (this.ctx.state === "running") {
      void this.ctx.suspend();
    }
  }

  resume() {
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
  }

  stop() {
    if (this.stopped) return;
    this.stopped = true;
    this.running = false;
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    for (const source of this.sources) {
      try {
        source.stop();
      } catch {
        // The source already ended.
      }
    }
    this.sources = [];
    this.master.gain.value = 0;
    this.master.disconnect();
    this.musicGain.disconnect();
    this.fxGain.disconnect();
  }

  playHit(lane: number) {
    if (!this.hitSounds || this.ctx.state !== "running") return;
    const time = this.ctx.currentTime + 0.005;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(HIT_FREQUENCIES[lane] ?? 659.25, time);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(0.22, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.09);
    osc.connect(gain);
    gain.connect(this.fxGain);
    osc.start(time);
    osc.stop(time + 0.11);
  }

  private tick() {
    if (!this.running) return;
    const horizon = this.currentTime() + 0.25;
    while (
      this.nextIndex < this.events.length &&
      this.events[this.nextIndex]!.time <= horizon
    ) {
      const event = this.events[this.nextIndex]!;
      this.schedule(event, this.startTime + event.time);
      this.nextIndex += 1;
    }
  }

  private track(source: AudioScheduledSourceNode) {
    this.sources.push(source);
    source.onended = () => {
      const index = this.sources.indexOf(source);
      if (index >= 0) this.sources.splice(index, 1);
    };
  }

  private schedule(event: MusicEvent, time: number) {
    switch (event.kind) {
      case "kick":
        this.scheduleKick(time, event.velocity);
        break;
      case "snare":
        this.scheduleSnare(time, event.velocity);
        break;
      case "hat":
        this.scheduleHat(time, event.velocity);
        break;
      case "bass":
        this.scheduleBass(time, event.freq ?? 110, event.velocity);
        break;
      case "chord":
        this.scheduleChord(time, event.freqs ?? [220, 261.63, 329.63], event.velocity);
        break;
    }
  }

  private scheduleKick(time: number, velocity: number) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(150, time);
    osc.frequency.exponentialRampToValueAtTime(45, time + 0.11);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(0.9 * velocity, time + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.28);
    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + 0.3);
    this.track(osc);
  }

  private scheduleSnare(time: number, velocity: number) {
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noise;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1900;
    filter.Q.value = 0.8;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(0.38 * velocity, time + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.17);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    noise.start(time);
    noise.stop(time + 0.2);
    this.track(noise);

    const body = this.ctx.createOscillator();
    const bodyGain = this.ctx.createGain();
    body.type = "triangle";
    body.frequency.setValueAtTime(190, time);
    body.frequency.exponentialRampToValueAtTime(120, time + 0.08);
    bodyGain.gain.setValueAtTime(0.0001, time);
    bodyGain.gain.exponentialRampToValueAtTime(0.2 * velocity, time + 0.004);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.12);
    body.connect(bodyGain);
    bodyGain.connect(this.musicGain);
    body.start(time);
    body.stop(time + 0.14);
    this.track(body);
  }

  private scheduleHat(time: number, velocity: number) {
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noise;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 7500;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(0.11 * velocity, time + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.045);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    noise.start(time);
    noise.stop(time + 0.06);
    this.track(noise);
  }

  private scheduleBass(time: number, freq: number, velocity: number) {
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(freq, time);
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(520, time);
    filter.Q.value = 2;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(0.26 * velocity, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.24);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + 0.26);
    this.track(osc);
  }

  private scheduleChord(time: number, freqs: number[], velocity: number) {
    for (const freq of freqs) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, time);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.exponentialRampToValueAtTime(0.075 * velocity, time + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.26);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(time);
      osc.stop(time + 0.28);
      this.track(osc);
    }
  }
}
