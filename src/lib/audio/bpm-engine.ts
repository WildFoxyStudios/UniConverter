/**
 * Audio BPM, Tap Tempo & Metronome Engine
 * High-precision tempo detection, peak analysis, and Web Audio metronome
 */

export interface BpmAnalysisResult {
  bpm: number;
  confidence: number; // 0 to 1
  tempoMarking: string;
  tempoMarkingEs: string;
}

/**
 * Maps BPM to traditional classical and modern tempo markings
 */
export function getTempoMarking(bpm: number): { en: string; es: string } {
  if (bpm < 60) return { en: 'Largo / Very Slow', es: 'Largo / Muy Lento' };
  if (bpm < 76) return { en: 'Adagio / Slow', es: 'Adagio / Lento' };
  if (bpm < 108) return { en: 'Andante / Walking Pace', es: 'Andante / Moderadamente Lento' };
  if (bpm < 120) return { en: 'Moderato / Moderate', es: 'Moderato / Moderado' };
  if (bpm < 156) return { en: 'Allegro / Fast & Upbeat', es: 'Allegro / Rápido y Animado' };
  if (bpm < 176) return { en: 'Vivace / Lively', es: 'Vivace / Muy Rápido' };
  return { en: 'Presto / Extremely Fast', es: 'Presto / Extremadamente Rápido' };
}

/**
 * Calculates BPM from an array of tap timestamps in milliseconds
 */
export function calculateTapBpm(tapTimes: number[]): { bpm: number; count: number } {
  if (tapTimes.length < 2) return { bpm: 0, count: tapTimes.length };

  const intervals: number[] = [];
  for (let i = 1; i < tapTimes.length; i++) {
    const diff = tapTimes[i] - tapTimes[i - 1];
    // Ignore taps with gaps longer than 2.5 seconds (resets sequence) or shorter than 120ms (>500 bpm)
    if (diff >= 120 && diff <= 2500) {
      intervals.push(diff);
    }
  }

  if (intervals.length === 0) return { bpm: 0, count: tapTimes.length };

  // Calculate average interval
  const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
  const rawBpm = 60000 / avgInterval;
  const bpm = Math.round(rawBpm * 10) / 10;

  return { bpm, count: intervals.length + 1 };
}

/**
 * Detects BPM from an AudioBuffer using energy onset peak correlation
 */
export function detectAudioBufferBpm(buffer: AudioBuffer): BpmAnalysisResult {
  const channelData = buffer.getChannelData(0);
  const sampleRate = buffer.sampleRate;

  // We analyze the first 60 seconds (or entire audio if shorter)
  const maxSamples = Math.min(channelData.length, sampleRate * 60);

  // Group into ~20ms frames for energy envelope
  const frameSize = Math.floor(sampleRate * 0.02);
  const numFrames = Math.floor(maxSamples / frameSize);
  const energies = new Float32Array(numFrames);

  for (let f = 0; f < numFrames; f++) {
    let sum = 0;
    const offset = f * frameSize;
    for (let i = 0; i < frameSize; i++) {
      const s = channelData[offset + i];
      sum += s * s;
    }
    energies[f] = Math.sqrt(sum / frameSize);
  }

  // Calculate energy differences (spectral flux onsets)
  const onsets = new Float32Array(numFrames);
  for (let f = 1; f < numFrames; f++) {
    const diff = energies[f] - energies[f - 1];
    onsets[f] = diff > 0 ? diff : 0;
  }

  // Autocorrelation over the musical range of 60 BPM to 190 BPM
  const minBpm = 60;
  const maxBpm = 190;
  const framesPerSec = sampleRate / frameSize;

  let bestLag = 0;
  let maxCorrelation = 0;

  const minLag = Math.floor((60 / maxBpm) * framesPerSec);
  const maxLag = Math.ceil((60 / minBpm) * framesPerSec);

  for (let lag = minLag; lag <= maxLag; lag++) {
    let corr = 0;
    for (let f = 0; f < numFrames - lag; f++) {
      corr += onsets[f] * onsets[f + lag];
    }
    if (corr > maxCorrelation) {
      maxCorrelation = corr;
      bestLag = lag;
    }
  }

  if (bestLag === 0) {
    return {
      bpm: 120,
      confidence: 0,
      tempoMarking: 'Moderato / Moderate',
      tempoMarkingEs: 'Moderato / Moderado',
    };
  }

  let detectedBpm = Math.round((60 * framesPerSec) / bestLag);

  // Normalize common harmonic halves/doubles into standard 70-170 range
  if (detectedBpm < 70) detectedBpm *= 2;
  if (detectedBpm > 170) detectedBpm = Math.round(detectedBpm / 2);

  const marking = getTempoMarking(detectedBpm);

  return {
    bpm: detectedBpm,
    confidence: Math.min(1, Number((maxCorrelation / (numFrames * 0.1)).toFixed(2))),
    tempoMarking: marking.en,
    tempoMarkingEs: marking.es,
  };
}

/**
 * Plays an audible metronome click using the Web Audio API
 */
export function playMetronomeClick(
  audioCtx: AudioContext,
  isDownbeat: boolean = false,
  volume: number = 0.7
) {
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  // 1000 Hz for downbeat (accent), 800 Hz for normal beats
  osc.frequency.setValueAtTime(isDownbeat ? 1000 : 750, audioCtx.currentTime);
  osc.type = 'sine';

  gain.gain.setValueAtTime(volume, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.05);

  osc.connect(gain);
  gain.connect(audioCtx.destination);

  osc.start(audioCtx.currentTime);
  osc.stop(audioCtx.currentTime + 0.05);
}
