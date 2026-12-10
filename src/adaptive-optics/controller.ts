import { applyDM, createDM, dmSurface, type DMModel } from './deformableMirror';

export type CorrectionResult = { dm: DMModel; correctedOPD: Float32Array; mirrorOPD: Float32Array; iterations: number };
/** Regularized zonal fitting by coordinate-descent updates over Gaussian actuator influence functions. */
export function correctWavefront(input: Float32Array, size: number, grid = 8, gain = 0.55, iterations = 24): CorrectionResult {
  const dm = createDM(grid, 0.95 / grid);
  const target = new Float32Array(input);
  const commands = new Float32Array(dm.actuators.length);
  const basis: Float32Array[] = dm.actuators.map(a => {
    const b = new Float32Array(size * size);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const r2 = (x / (size - 1) - a.x) ** 2 + (y / (size - 1) - a.y) ** 2;
      b[y * size + x] = 2 * Math.exp(-r2 / (2 * dm.sigma ** 2));
    }
    return b;
  });
  const residual = new Float32Array(target);
  for (let pass = 0; pass < iterations; pass++) {
    for (let k = 0; k < basis.length; k++) {
      const b = basis[k];
      let numerator = 0, denominator = 0;
      for (let p = 0; p < b.length; p++) { numerator += residual[p] * b[p]; denominator += b[p] * b[p]; }
      const delta = denominator ? gain * numerator / denominator : 0;
      commands[k] += delta;
      for (let p = 0; p < b.length; p++) residual[p] -= delta * b[p];
    }
  }
  dm.actuators.forEach((a, i) => { a.command = commands[i]; });
  const mirrorOPD = applyDM(dm, size);
  const correctedOPD = new Float32Array(target.length);
  for (let i = 0; i < target.length; i++) correctedOPD[i] = target[i] - mirrorOPD[i];
  return { dm, correctedOPD, mirrorOPD: dmSurface(dm, size), iterations };
}
