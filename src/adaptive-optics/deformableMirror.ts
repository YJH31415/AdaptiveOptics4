export type Actuator = { x: number; y: number; command: number };
export type DMModel = { grid: number; sigma: number; actuators: Actuator[] };

export function createDM(grid = 8, sigma = 0.12): DMModel {
  const actuators: Actuator[] = [];
  for (let j = 0; j < grid; j++) for (let i = 0; i < grid; i++) {
    actuators.push({ x: (i + 0.5) / grid, y: (j + 0.5) / grid, command: 0 });
  }
  return { grid, sigma, actuators };
}

export function dmSurface(dm: DMModel, size: number): Float32Array {
  const surface = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / (size - 1), v = y / (size - 1);
    let z = 0;
    for (const a of dm.actuators) {
      const r2 = (u - a.x) ** 2 + (v - a.y) ** 2;
      z += a.command * Math.exp(-r2 / (2 * dm.sigma ** 2));
    }
    surface[y * size + x] = z;
  }
  return surface;
}

/** Reflective DM: OPD change is approximately twice the mirror surface displacement. */
export function applyDM(dm: DMModel, size: number): Float32Array {
  const surface = dmSurface(dm, size);
  for (let i = 0; i < surface.length; i++) surface[i] *= 2;
  return surface;
}
