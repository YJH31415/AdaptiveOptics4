import { applyDM, createDM, dmSurface, type DMModel } from './deformableMirror';
import { measureSlopes } from './sensor';

export type ClosedLoopResult = {
  dm: DMModel;
  residualOPD: Float32Array;
  mirrorSurface: Float32Array;
  interactionMatrix: Float32Array;
  measuredSlopes: Float32Array;
  iterations: number;
  residualRms: number;
};

function dot(a: Float64Array, b: Float64Array): number {
  let value = 0;
  for (let i = 0; i < a.length; i++) value += a[i] * b[i];
  return value;
}

/** Conjugate-gradient solution of (DᵀD + λI) Δa = -Dᵀs.
 * This is a regularized least-squares reconstructor; it is not an SVD truncation.
 */
function solveLeastSquares(D: Float32Array, rows: number, cols: number, slopes: Float32Array, lambda = 1e-4): Float64Array {
  const applyNormal = (x: Float64Array) => {
    const y = new Float64Array(rows);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) y[r] += D[r * cols + c] * x[c];
    const out = new Float64Array(cols);
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) out[c] += D[r * cols + c] * y[r];
      out[c] += lambda * x[c];
    }
    return out;
  };
  const b = new Float64Array(cols);
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) b[c] -= D[r * cols + c] * slopes[r];
  const x = new Float64Array(cols), residual = new Float64Array(b), direction = new Float64Array(b);
  let rr = dot(residual, residual);
  for (let k = 0; k < Math.min(80, cols * 2) && rr > 1e-24; k++) {
    const Ad = applyNormal(direction);
    const denom = dot(direction, Ad);
    if (Math.abs(denom) < 1e-30) break;
    const alpha = rr / denom;
    for (let i = 0; i < cols; i++) { x[i] += alpha * direction[i]; residual[i] -= alpha * Ad[i]; }
    const next = dot(residual, residual), beta = next / rr;
    for (let i = 0; i < cols; i++) direction[i] = residual[i] + beta * direction[i];
    rr = next;
  }
  return x;
}

/** Calibrate a Shack–Hartmann interaction matrix by poking each reflective DM actuator.
 * Matrix maps mirror surface displacement [m] to measured OPD slopes.
 */
export function calibrateInteractionMatrix(size: number, grid: number, lenslets = grid): Float32Array {
  const dm = createDM(grid, 0.95 / grid);
  const columns = dm.actuators.length;
  const rows = 2 * lenslets * lenslets;
  const matrix = new Float32Array(rows * columns);
  const poke = 1e-9;
  for (let c = 0; c < columns; c++) {
    dm.actuators.forEach((a, i) => { a.command = i === c ? poke : 0; });
    const opd = applyDM(dm, size);
    const measured = measureSlopes(opd, size, lenslets);
    for (let r = 0; r < lenslets * lenslets; r++) {
      matrix[r * columns + c] = measured.slopesX[r] / poke;
      matrix[(lenslets * lenslets + r) * columns + c] = measured.slopesY[r] / poke;
    }
  }
  dm.actuators.forEach(a => { a.command = 0; });
  return matrix;
}

export function runClosedLoop(
  inputOPD: Float32Array,
  size: number,
  grid = 8,
  gain = 0.45,
  loopCount = 5,
  noiseNm = 0,
): ClosedLoopResult {
  const dm = createDM(grid, 0.95 / grid);
  const lenslets = grid;
  const interactionMatrix = calibrateInteractionMatrix(size, grid, lenslets);
  const rows = 2 * lenslets * lenslets, cols = grid * grid;
  const residualOPD = new Float32Array(inputOPD);
  let measured = new Float32Array(rows);
  let iterations = 0;
  for (let loop = 0; loop < loopCount; loop++) {
    const result = measureSlopes(residualOPD, size, lenslets, noiseNm);
    for (let i = 0; i < lenslets * lenslets; i++) {
      measured[i] = result.slopesX[i];
      measured[lenslets * lenslets + i] = result.slopesY[i];
    }
    const delta = solveLeastSquares(interactionMatrix, rows, cols, measured);
    for (let i = 0; i < cols; i++) dm.actuators[i].command += gain * delta[i];
    const correctionOPD = applyDM(dm, size);
    for (let i = 0; i < residualOPD.length; i++) residualOPD[i] = inputOPD[i] - correctionOPD[i];
    iterations++;
  }
  const finalSlopes = measureSlopes(residualOPD, size, lenslets, noiseNm);
  for (let i = 0; i < lenslets * lenslets; i++) {
    measured[i] = finalSlopes.slopesX[i];
    measured[lenslets * lenslets + i] = finalSlopes.slopesY[i];
  }
  let sum = 0;
  for (const v of residualOPD) sum += v * v;
  return {
    dm,
    residualOPD,
    mirrorSurface: dmSurface(dm, size),
    interactionMatrix,
    measuredSlopes: measured,
    iterations,
    residualRms: Math.sqrt(sum / residualOPD.length),
  };
}
