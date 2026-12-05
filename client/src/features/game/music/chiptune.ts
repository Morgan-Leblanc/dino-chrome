/**
 * Original chiptune loop, composed for this game and synthesized in real time (no audio file).
 * 8 bars of 4/4 at 140 BPM in C major: C | G | Am | F | C | G | F | G.
 * Voices: 25 % pulse lead, triangle bass, noise snare / hi-hat and a pitched kick.
 */

export const BPM = 140;
/** The loop is written on a sixteenth-note grid. */
export const STEPS_PER_BAR = 16;
export const BARS = 8;
export const LOOP_STEPS = STEPS_PER_BAR * BARS;
export const STEP_DURATION = 60 / BPM / 4;
export const LOOP_DURATION = LOOP_STEPS * STEP_DURATION;

/** One token per eighth note: a note name, `-` holds the previous note, `.` is a rest. */
const LEAD_BARS = [
  'E5 G5 C6 -  B5 G5 E5 D5',
  'D5 -  G4 B4 D5 -  E5 D5',
  'C5 -  E5 A5 -  G5 E5 C5',
  'D5 -  C5 A4 -  .  C5 D5',
  'E5 G5 C6 -  D6 C6 B5 G5',
  'A5 -  G5 -  D5 E5 G5 -',
  'A5 -  F5 A5 C6 -  A5 F5',
  'G5 -  B5 -  D6 -  .  .'
];

/** Bass roots, one per bar, played as bouncing eighth-note octaves. */
const BASS_ROOTS = ['C3', 'G2', 'A2', 'F2', 'C3', 'G2', 'F2', 'G2'];

const NOTE_OFFSETS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

const midiOf = (name: string) => {
  const [, letter = '', sharp, octave] = /^([A-G])(#?)(\d)$/.exec(name) ?? [];
  const offset = NOTE_OFFSETS[letter];
  if (offset === undefined) throw new Error(`Invalid note: ${name}`);
  return 12 * (Number(octave) + 1) + offset + (sharp ? 1 : 0);
};

const frequencyOf = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

export interface ToneEvent {
  step: number;
  frequency: number;
  /** Length in sixteenth-note steps. */
  steps: number;
}

const parseLead = (): ToneEvent[] => {
  const events: ToneEvent[] = [];
  LEAD_BARS.forEach((bar, barIndex) => {
    bar
      .trim()
      .split(/\s+/)
      .forEach((token, eighth) => {
        const step = barIndex * STEPS_PER_BAR + eighth * 2;
        if (token === '-') {
          const last = events.at(-1);
          if (last) last.steps += 2;
        } else if (token !== '.') {
          events.push({ step, frequency: frequencyOf(midiOf(token)), steps: 2 });
        }
      });
  });
  return events;
};

const buildBass = (): ToneEvent[] =>
  BASS_ROOTS.flatMap((root, barIndex) =>
    Array.from({ length: 8 }, (_, eighth) => ({
      step: barIndex * STEPS_PER_BAR + eighth * 2,
      frequency: frequencyOf(midiOf(root) + (eighth % 2 ? 12 : 0)),
      steps: 2
    }))
  );

const indexByStep = (events: ToneEvent[]) => {
  const map = new Map<number, ToneEvent>();
  events.forEach((event) => map.set(event.step, event));
  return map;
};

export const LEAD = indexByStep(parseLead());
export const BASS = indexByStep(buildBass());

/** Drum pattern inside one bar (sixteenth-note steps). */
const KICK_STEPS = new Set([0, 6, 8]);
const SNARE_STEPS = new Set([4, 12]);
const HAT_STEPS = new Set([2, 6, 10, 14]);

const MASTER_VOLUME = 0.16;

/** Voices bound to one AudioContext (realtime or offline). */
export interface ChiptuneVoices {
  ctx: BaseAudioContext;
  pulse: PeriodicWave;
  noise: AudioBuffer;
}

const createPulseWave = (ctx: BaseAudioContext, duty: number) => {
  const harmonics = 32;
  const real = new Float32Array(harmonics);
  const imag = new Float32Array(harmonics);
  for (let n = 1; n < harmonics; n += 1) {
    real[n] = (2 * Math.sin(2 * Math.PI * n * duty)) / (n * Math.PI);
    imag[n] = (2 * (1 - Math.cos(2 * Math.PI * n * duty))) / (n * Math.PI);
  }
  return ctx.createPeriodicWave(real, imag);
};

const createNoise = (ctx: BaseAudioContext) => {
  const length = Math.floor(ctx.sampleRate * 0.3);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
  return buffer;
};

export const createVoices = (ctx: BaseAudioContext): ChiptuneVoices => ({
  ctx,
  pulse: createPulseWave(ctx, 0.25),
  noise: createNoise(ctx)
});

/** Master bus: everything of one playback session goes through it, so stopping can cut it at once. */
export const createBus = (ctx: BaseAudioContext) => {
  const bus = ctx.createGain();
  bus.gain.value = MASTER_VOLUME;
  bus.connect(ctx.destination);
  return bus;
};

const envelope = (gain: GainNode, time: number, peak: number, attack: number, release: number) => {
  gain.gain.setValueAtTime(0, time);
  gain.gain.linearRampToValueAtTime(peak, time + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + attack + release);
};

const playTone = (
  voices: ChiptuneVoices,
  out: AudioNode,
  event: ToneEvent,
  time: number,
  kind: 'lead' | 'bass'
) => {
  const { ctx } = voices;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  if (kind === 'lead') osc.setPeriodicWave(voices.pulse);
  else osc.type = 'triangle';
  osc.frequency.setValueAtTime(event.frequency, time);
  const length = event.steps * STEP_DURATION;
  if (kind === 'lead') {
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(0.5, time + 0.005);
    gain.gain.linearRampToValueAtTime(0.35, time + 0.06);
    gain.gain.setValueAtTime(0.35, time + length * 0.85);
    gain.gain.linearRampToValueAtTime(0, time + length * 0.95);
  } else {
    envelope(gain, time, 0.9, 0.004, length * 0.9);
  }
  osc.connect(gain);
  gain.connect(out);
  osc.start(time);
  osc.stop(time + length);
};

const playNoise = (voices: ChiptuneVoices, out: AudioNode, time: number, kind: 'snare' | 'hat') => {
  const { ctx } = voices;
  const source = ctx.createBufferSource();
  source.buffer = voices.noise;
  const filter = ctx.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.value = kind === 'snare' ? 1200 : 7000;
  const gain = ctx.createGain();
  if (kind === 'snare') envelope(gain, time, 0.45, 0.002, 0.14);
  else envelope(gain, time, 0.15, 0.001, 0.04);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(out);
  source.start(time);
  source.stop(time + 0.2);
};

const playKick = (voices: ChiptuneVoices, out: AudioNode, time: number) => {
  const { ctx } = voices;
  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(160, time);
  osc.frequency.exponentialRampToValueAtTime(45, time + 0.12);
  const gain = ctx.createGain();
  envelope(gain, time, 1, 0.002, 0.15);
  osc.connect(gain);
  gain.connect(out);
  osc.start(time);
  osc.stop(time + 0.2);
};

/** Schedules every sound starting on `step` (any integer, wrapped on the loop) at `time`. */
export const scheduleStep = (voices: ChiptuneVoices, out: AudioNode, step: number, time: number) => {
  const loopStep = ((step % LOOP_STEPS) + LOOP_STEPS) % LOOP_STEPS;
  const barStep = loopStep % STEPS_PER_BAR;
  const lead = LEAD.get(loopStep);
  if (lead) playTone(voices, out, lead, time, 'lead');
  const bass = BASS.get(loopStep);
  if (bass) playTone(voices, out, bass, time, 'bass');
  if (KICK_STEPS.has(barStep)) playKick(voices, out, time);
  if (SNARE_STEPS.has(barStep)) playNoise(voices, out, time, 'snare');
  if (HAT_STEPS.has(barStep)) playNoise(voices, out, time, 'hat');
};

/** Renders `seconds` of the loop in an offline context (used to export a preview). */
export const renderOffline = (ctx: OfflineAudioContext, seconds: number) => {
  const voices = createVoices(ctx);
  const bus = createBus(ctx);
  const steps = Math.ceil(seconds / STEP_DURATION);
  for (let step = 0; step < steps; step += 1) scheduleStep(voices, bus, step, step * STEP_DURATION);
  return ctx.startRendering();
};
