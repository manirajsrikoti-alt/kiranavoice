export interface VoiceProfile {
  id: string;
  name: string;
  role: "Owner" | "Worker";
  embedding: number[];
  createdAt: string;
}

/** Compute root-mean-square energy of normalized PCM audio samples. */
export function computeRmsEnergy(samples: Float32Array): number {
  if (samples.length === 0) return 0;
  let sumSq = 0;
  for (let i = 0; i < samples.length; i++) {
    sumSq += samples[i] * samples[i];
  }
  return Math.sqrt(sumSq / samples.length);
}

/**
 * Extract a lightweight, L2-normalized 20-dim acoustic voiceprint from 16 kHz audio.
 * Uses voiced-frame selection (energy > 0.012) so silence does not dilute the profile.
 */
export function extractVoiceprint(
  samples: Float32Array,
  sampleRate = 16000
): number[] {
  const frameSize = 512;
  const hopSize = 256;
  const numBands = 16;
  const bandAccum = new Float64Array(numBands);
  let zcrSum = 0;
  let pitchSum = 0;
  let pitchCount = 0;
  let voicedFrames = 0;

  // Precompute Hamming window
  const win = new Float32Array(frameSize);
  for (let n = 0; n < frameSize; n++) {
    win[n] = 0.54 - 0.46 * Math.cos((2 * Math.PI * n) / (frameSize - 1));
  }

  // Mel-spaced bin edges up to Nyquist (8000 Hz)
  const hzToMel = (hz: number) => 2595 * Math.log10(1 + hz / 700);
  const melToHz = (mel: number) => 700 * (Math.pow(10, mel / 2595) - 1);
  const minMel = hzToMel(80);
  const maxMel = hzToMel(sampleRate / 2);
  const binEdges: number[] = [];
  for (let b = 0; b <= numBands; b++) {
    const mel = minMel + ((maxMel - minMel) * b) / numBands;
    const hz = melToHz(mel);
    binEdges.push(Math.min(frameSize / 2, Math.max(1, Math.round((hz * frameSize) / sampleRate))));
  }

  const minLag = Math.floor(sampleRate / 350); // ~350 Hz max F0
  const maxLag = Math.floor(sampleRate / 70);  // ~70 Hz min F0

  for (let start = 0; start + frameSize <= samples.length; start += hopSize) {
    let frameEnergy = 0;
    let zcr = 0;
    for (let i = 0; i < frameSize; i++) {
      const s = samples[start + i];
      frameEnergy += s * s;
      if (i > 0 && (s >= 0) !== (samples[start + i - 1] >= 0)) {
        zcr++;
      }
    }
    const rms = Math.sqrt(frameEnergy / frameSize);
    if (rms < 0.012) continue; // skip unvoiced / silence frames

    voicedFrames++;
    zcrSum += zcr / frameSize;

    // Rough F0 estimate via normalized autocorrelation
    let bestCorr = 0;
    let bestLag = 0;
    for (let lag = minLag; lag <= maxLag && lag < frameSize / 2; lag++) {
      let num = 0;
      let den = 0;
      for (let i = 0; i < frameSize - lag; i++) {
        const a = samples[start + i];
        const b = samples[start + i + lag];
        num += a * b;
        den += a * a + b * b;
      }
      const corr = den > 0 ? (2 * num) / den : 0;
      if (corr > bestCorr) {
        bestCorr = corr;
        bestLag = lag;
      }
    }
    if (bestCorr > 0.35 && bestLag > 0) {
      pitchSum += sampleRate / bestLag;
      pitchCount++;
    }

    // Band-level DFT energy for spectral envelope
    for (let b = 0; b < numBands; b++) {
      const kStart = binEdges[b];
      const kEnd = Math.max(kStart + 1, binEdges[b + 1]);
      let bandPower = 0;
      for (let k = kStart; k < kEnd; k++) {
        let re = 0;
        let im = 0;
        const angleStep = (2 * Math.PI * k) / frameSize;
        for (let n = 0; n < frameSize; n += 2) {
          const x = samples[start + n] * win[n];
          const angle = angleStep * n;
          re += x * Math.cos(angle);
          im -= x * Math.sin(angle);
        }
        bandPower += re * re + im * im;
      }
      bandAccum[b] += Math.log1p(bandPower / (kEnd - kStart));
    }
  }

  const vec = new Array<number>(numBands + 4).fill(0);
  if (voicedFrames === 0) return vec;

  for (let b = 0; b < numBands; b++) {
    vec[b] = bandAccum[b] / voicedFrames;
  }
  const avgZcr = zcrSum / voicedFrames;
  const avgPitch = pitchCount > 0 ? pitchSum / pitchCount / 350 : 0.4;
  // Emphasize lower vs upper spectral balance as timbre cues
  const lowEnergy = (vec[1] + vec[2] + vec[3]) / 3;
  const highEnergy = (vec[10] + vec[11] + vec[12]) / 3;

  vec[numBands] = avgZcr * 10;
  vec[numBands + 1] = avgPitch * 4;
  vec[numBands + 2] = lowEnergy - highEnergy;
  vec[numBands + 3] = voicedFrames > 0 ? Math.min(1, voicedFrames / 40) : 0;

  // L2 normalize
  let norm = 0;
  for (let i = 0; i < vec.length; i++) norm += vec[i] * vec[i];
  norm = Math.sqrt(norm) || 1;
  for (let i = 0; i < vec.length; i++) vec[i] /= norm;

  return vec;
}

export function cosineSimilarity(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom > 0 ? dot / denom : 0;
}

export function matchAuthorizedSpeaker(
  samples: Float32Array,
  profiles: VoiceProfile[],
  threshold = 0.86
): { matched: boolean; speakerName?: string; role?: "Owner" | "Worker"; score: number } {
  if (profiles.length === 0) return { matched: true, score: 1 };
  const candidate = extractVoiceprint(samples, 16000);
  let bestScore = -1;
  let bestProfile: VoiceProfile | null = null;

  for (const p of profiles) {
    const score = cosineSimilarity(candidate, p.embedding);
    if (score > bestScore) {
      bestScore = score;
      bestProfile = p;
    }
  }

  if (bestProfile && bestScore >= threshold) {
    return {
      matched: true,
      speakerName: bestProfile.name,
      role: bestProfile.role,
      score: bestScore,
    };
  }
  return { matched: false, score: bestScore };
}

/** Downsample arbitrary AudioBuffer channel data to 16 kHz mono Float32Array. */
export function resampleTo16k(input: Float32Array, sourceRate: number): Float32Array {
  if (sourceRate === 16000) return input;
  const ratio = sourceRate / 16000;
  const newLength = Math.floor(input.length / ratio);
  const output = new Float32Array(newLength);
  for (let i = 0; i < newLength; i++) {
    const idx = Math.floor(i * ratio);
    output[i] = input[idx];
  }
  return output;
}
