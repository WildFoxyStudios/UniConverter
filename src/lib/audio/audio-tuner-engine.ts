// UniConverter Instrument Tuner & Metronome Engine
// Created by Sandy Javier Echevarria Montenegro • Wildfoxy Studios

export interface TunerResult {
  frequency: number; // in Hz
  note: string; // e.g. "A"
  octave: number; // e.g. 4
  cents: number; // -50 to +50
  inTune: boolean; // within +/- 3 cents
  clarity: number; // 0 to 1 confidence
}

const NOTE_STRINGS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export function frequencyToNote(freq: number): { note: string; octave: number; cents: number; inTune: boolean } {
  // A4 = 440Hz is note number 69 in MIDI
  const noteNum = 12 * (Math.log(freq / 440) / Math.log(2)) + 69;
  const rounded = Math.round(noteNum);
  const cents = Math.round((noteNum - rounded) * 100);
  const noteIndex = (rounded % 12 + 12) % 12;
  const octave = Math.floor(rounded / 12) - 1;

  return {
    note: NOTE_STRINGS[noteIndex],
    octave,
    cents,
    inTune: Math.abs(cents) <= 4,
  };
}

// Auto-correlation algorithm for fundamental frequency detection
export function autoCorrelate(buf: Float32Array, sampleRate: number): { freq: number; clarity: number } {
  const SIZE = buf.length;
  let rms = 0;

  for (let i = 0; i < SIZE; i++) {
    const val = buf[i];
    rms += val * val;
  }
  rms = Math.sqrt(rms / SIZE);

  // If signal is too quiet, return -1 (no signal)
  if (rms < 0.01) {
    return { freq: -1, clarity: 0 };
  }

  // Trim silence from start and end
  let r1 = 0;
  let r2 = SIZE - 1;
  const thres = 0.2;
  for (let i = 0; i < SIZE / 2; i++) {
    if (Math.abs(buf[i]) < thres) {
      r1 = i;
      break;
    }
  }
  for (let i = 1; i < SIZE / 2; i++) {
    if (Math.abs(buf[SIZE - i]) < thres) {
      r2 = SIZE - i;
      break;
    }
  }

  const trimmedBuf = buf.slice(r1, r2);
  const c = new Float32Array(trimmedBuf.length);

  for (let i = 0; i < trimmedBuf.length; i++) {
    for (let j = 0; j < trimmedBuf.length - i; j++) {
      c[i] = c[i] + trimmedBuf[j] * trimmedBuf[j + i];
    }
  }

  let d = 0;
  while (c[d] > c[d + 1]) d++;
  let maxval = -1;
  let maxpos = -1;
  for (let i = d; i < trimmedBuf.length; i++) {
    if (c[i] > maxval) {
      maxval = c[i];
      maxpos = i;
    }
  }

  let T0 = maxpos;
  // Parabolic interpolation for sub-bin frequency accuracy
  const x1 = c[T0 - 1];
  const x2 = c[T0];
  const x3 = c[T0 + 1];
  const a = (x1 + x3 - 2 * x2) / 2;
  const b = (x3 - x1) / 2;
  if (a) T0 = T0 - b / (2 * a);

  const freq = sampleRate / T0;
  const clarity = maxval / c[0];

  return { freq, clarity };
}

// Low-latency metronome tick synthesizer using Web Audio API
export function playMetronomeTick(
  audioCtx: AudioContext,
  time: number,
  isAccent: boolean = false
): void {
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  osc.connect(gain);
  gain.connect(audioCtx.destination);

  // High pitch for downbeat/accent, crisp lower pitch for other beats
  osc.frequency.setValueAtTime(isAccent ? 1200 : 800, time);
  gain.gain.setValueAtTime(1, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.05);

  osc.start(time);
  osc.stop(time + 0.05);
}
