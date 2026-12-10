export type ShackHartmannResult = { slopesX: Float32Array; slopesY: Float32Array; lenslets: number };
/** Subaperture-averaged finite-difference wavefront slopes (OPD gradient). */
export function measureSlopes(opd: Float32Array, size: number, lenslets = 8, noiseNm = 0): ShackHartmannResult {
  const sx = new Float32Array(lenslets * lenslets), sy = new Float32Array(lenslets * lenslets);
  const step = Math.max(1, Math.floor(size / lenslets));
  for (let j = 0; j < lenslets; j++) for (let i = 0; i < lenslets; i++) {
    let gx = 0, gy = 0, count = 0;
    for (let y = j * step + 1; y < Math.min(size - 1, (j + 1) * step); y++) {
      for (let x = i * step + 1; x < Math.min(size - 1, (i + 1) * step); x++) {
        gx += (opd[y * size + x + 1] - opd[y * size + x - 1]) * (size - 1) / 2;
        gy += (opd[(y + 1) * size + x] - opd[(y - 1) * size + x]) * (size - 1) / 2;
        count++;
      }
    }
    const k = j * lenslets + i;
    const noiseX = noiseNm * 1e-9 * Math.sin(k * 12.989);
    const noiseY = noiseNm * 1e-9 * Math.cos(k * 78.233);
    sx[k] = count ? gx / count + noiseX : noiseX;
    sy[k] = count ? gy / count + noiseY : noiseY;
  }
  return { slopesX: sx, slopesY: sy, lenslets };
}
