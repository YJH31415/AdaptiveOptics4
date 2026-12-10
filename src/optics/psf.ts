import { fft2d } from '../utils/fft';

export type PSFResult = { size: number; intensity: Float32Array; strehl: number; peak: number };
export function calculatePSF(opd: Float32Array, size: number, wavelengthNm = 550): PSFResult {
  const re = new Float64Array(size * size), im = new Float64Array(size * size);
  const lambda = wavelengthNm * 1e-9;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const nx = (x - (size - 1) / 2) / (size / 2), ny = (y - (size - 1) / 2) / (size / 2);
    const inside = nx * nx + ny * ny <= 1;
    const p = y * size + x;
    if (inside) { const phase = 2 * Math.PI * opd[p] / lambda; re[p] = Math.cos(phase); im[p] = Math.sin(phase); }
  }
  fft2d(re, im, size);
  const intensity = new Float32Array(size * size);
  let peak = 0, total = 0;
  for (let i = 0; i < intensity.length; i++) {
    intensity[i] = re[i] * re[i] + im[i] * im[i];
    peak = Math.max(peak, intensity[i]); total += intensity[i];
  }
  return { size, intensity, peak, strehl: 0 };
}

export function calculateStrehl(ideal: PSFResult, actual: PSFResult): number {
  return ideal.peak > 0 ? Math.min(1, actual.peak / ideal.peak) : 0;
}
