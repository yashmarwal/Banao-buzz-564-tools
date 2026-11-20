/**
 * Domain 8: Audio, Music & Video Media Engine
 * Pure TypeScript WAV PCM binary generator, Circle of Fifths chord engine, and Noise synthesizers
 */

export function createPcmWavBuffer(sampleRate: number = 22050, durationSeconds: number = 1.0, generator: (t: number) => number): Uint8Array {
  const numSamples = Math.floor(sampleRate * durationSeconds);
  const dataSize = numSamples * 2; // 16-bit mono = 2 bytes per sample
  const buffer = new Uint8Array(44 + dataSize);
  const view = new DataView(buffer.buffer);

  // RIFF Chunk Descriptor
  view.setUint32(0, 0x52494646, false); // "RIFF"
  view.setUint32(4, 36 + dataSize, true); // ChunkSize
  view.setUint32(8, 0x57415645, false); // "WAVE"

  // "fmt " sub-chunk
  view.setUint32(12, 0x666d7420, false); // "fmt "
  view.setUint32(16, 16, true); // Subchunk1Size (16 for PCM)
  view.setUint16(20, 1, true); // AudioFormat (1 = PCM)
  view.setUint16(22, 1, true); // NumChannels (1 = Mono)
  view.setUint32(24, sampleRate, true); // SampleRate
  view.setUint32(28, sampleRate * 2, true); // ByteRate (SampleRate * NumChannels * BitsPerSample/8)
  view.setUint16(32, 2, true); // BlockAlign (NumChannels * BitsPerSample/8)
  view.setUint16(34, 16, true); // BitsPerSample (16 bits)

  // "data" sub-chunk
  view.setUint32(36, 0x64617461, false); // "data"
  view.setUint32(40, dataSize, true); // Subchunk2Size

  // Write PCM samples
  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const sample = Math.max(-1, Math.min(1, generator(t)));
    const intSample = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
    view.setInt16(offset, intSample, true);
    offset += 2;
  }

  return buffer;
}

export function synthesizeNoiseWav(type: 'white' | 'pink' | 'brown' = 'white', durationSeconds: number = 2.0) {
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  let lastBrown = 0;

  const wavBytes = createPcmWavBuffer(22050, durationSeconds, () => {
    const white = Math.random() * 2 - 1;
    if (type === 'pink') {
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      const pink = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
      b6 = white * 0.115926;
      return pink * 0.11;
    } else if (type === 'brown') {
      lastBrown = (lastBrown + 0.02 * white) / 1.02;
      return lastBrown * 3.5;
    }
    return white * 0.3; // white noise
  });

  return {
    noiseType: type,
    durationSeconds,
    sampleRate: 22050,
    byteLength: wavBytes.length,
    format: 'audio/wav',
    downloadFileName: `${type}-noise-${durationSeconds}s.wav`,
    status: 'Generated real PCM audio in browser RAM',
  };
}

export function generateChiptuneSfx(effect: 'laser' | 'coin' | 'jump' | 'explosion' = 'laser') {
  const duration = effect === 'explosion' ? 0.6 : (effect === 'coin' ? 0.3 : 0.25);
  const wavBytes = createPcmWavBuffer(22050, duration, t => {
    if (effect === 'laser') {
      // Frequency sweep down
      const freq = 900 - t * 2500;
      return Math.sin(2 * Math.PI * Math.max(80, freq) * t) > 0 ? 0.3 : -0.3; // Square wave
    } else if (effect === 'coin') {
      // Arpeggio two tones
      const freq = t < 0.1 ? 987.77 : 1318.51; // B5 to E6
      return Math.sin(2 * Math.PI * freq * t) > 0 ? 0.35 : -0.35;
    } else if (effect === 'jump') {
      // Frequency sweep up
      const freq = 150 + t * 600;
      return Math.sin(2 * Math.PI * freq * t) > 0 ? 0.3 : -0.3;
    } else {
      // Explosion: noise with decay envelope
      const env = Math.max(0, 1 - t / 0.6);
      return (Math.random() * 2 - 1) * env * 0.4;
    }
  });

  return {
    effect,
    durationSeconds: duration,
    sampleRate: 22050,
    byteLength: wavBytes.length,
    downloadFileName: `chiptune-${effect}.wav`,
    status: 'Synthesized 8-bit PCM audio in RAM',
  };
}

export function computeCircleOfFifths(rootKey: string = 'C') {
  const circle = ['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'Db', 'Ab', 'Eb', 'Bb', 'F'];
  const rootIdx = circle.indexOf(rootKey.toUpperCase()) !== -1 ? circle.indexOf(rootKey.toUpperCase()) : 0;
  const key = circle[rootIdx];

  const dominant = circle[(rootIdx + 1) % 12];
  const subdominant = circle[(rootIdx + 11) % 12];
  const relativeMinor = ['Am', 'Em', 'Bm', 'F#m', 'C#m', 'G#m', 'D#m', 'Bbm', 'Fm', 'Cm', 'Gm', 'Dm'][rootIdx];

  return {
    key,
    tonic: `${key} Major`,
    dominant: `${dominant} Major (V)`,
    subdominant: `${subdominant} Major (IV)`,
    relativeMinor: `${relativeMinor} (vi)`,
    diatonicChords: [
      `${key} (I)`,
      `${circle[(rootIdx + 2) % 12]}m (ii)`,
      `${circle[(rootIdx + 4) % 12]}m (iii)`,
      `${subdominant} (IV)`,
      `${dominant} (V)`,
      `${relativeMinor} (vi)`,
      `${circle[(rootIdx + 5) % 12]}dim (vii°)`,
    ],
  };
}
