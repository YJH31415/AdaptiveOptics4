export type PhaseScreen = { size: number; opd: Float32Array; time: number };

function hashNoise(x: number, y: number, seed: number): number {
  const v = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return (v - Math.floor(v)) * 2 - 1;
}

/** Multi-frequency frozen-flow phase screen. Values are OPD metres.
 * This is a tunable prototype spectrum, not yet an r0/L0-calibrated von Karman realization.
 */
export function generatePhaseScreen(size = 64, time = 0, strengthNm = 180, windX = 0.7, windY = 0.25, seed = 17): PhaseScreen {
  const opd = new Float32Array(size * size);
  const modes = [1, 2, 3, 4, 6, 8, 11, 15];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let value = 0;
      const xx = x + windX * time * 8;
      const yy = y + windY * time * 8;
      for (const f of modes) {
        const angle = Math.atan2(hashNoise(f, seed, 1), hashNoise(seed, f, 2));
        const phase = 2 * Math.PI * f * (xx * Math.cos(angle) + yy * Math.sin(angle)) / size;
        const amplitude = Math.pow(f, -5 / 6);
        value += amplitude * Math.sin(phase + hashNoise(f, f + 1, seed) * Math.PI);
      }
      opd[y * size + x] = value;
    }
  }
  let mean = 0;
  for (const v of opd) mean += v;
  mean /= opd.length;
  let variance = 0;
  for (let i = 0; i < opd.length; i++) { opd[i] -= mean; variance += opd[i] * opd[i]; }
  const rms = Math.sqrt(variance / opd.length) || 1;
  const scale = strengthNm * 1e-9 / rms;
  for (let i = 0; i < opd.length; i++) opd[i] *= scale;
  return { size, opd, time };
}

export function rms(values: ArrayLike<number>): number {
  let sum = 0;
  for (let i = 0; i < values.length; i++) sum += values[i] * values[i];
  return Math.sqrt(sum / Math.max(1, values.length));
}
