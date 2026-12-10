/** In-place radix-2 complex FFT. */
export function fft1d(re: Float64Array, im: Float64Array, inverse = false): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const angle = 2 * Math.PI / len * (inverse ? 1 : -1);
    const wr0 = Math.cos(angle), wi0 = Math.sin(angle);
    for (let i = 0; i < n; i += len) {
      let wr = 1, wi = 0;
      for (let j = 0; j < len / 2; j++) {
        const u = i + j, v = u + len / 2;
        const vr = re[v] * wr - im[v] * wi, vi = re[v] * wi + im[v] * wr;
        re[v] = re[u] - vr; im[v] = im[u] - vi;
        re[u] += vr; im[u] += vi;
        const next = wr * wr0 - wi * wi0; wi = wr * wi0 + wi * wr0; wr = next;
      }
    }
  }
  if (inverse) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}

export function fft2d(re: Float64Array, im: Float64Array, size: number): void {
  const a = new Float64Array(size), b = new Float64Array(size);
  for (let y = 0; y < size; y++) {
    const offset = y * size;
    for (let x = 0; x < size; x++) { a[x] = re[offset + x]; b[x] = im[offset + x]; }
    fft1d(a, b);
    for (let x = 0; x < size; x++) { re[offset + x] = a[x]; im[offset + x] = b[x]; }
  }
  for (let x = 0; x < size; x++) {
    for (let y = 0; y < size; y++) { a[y] = re[y * size + x]; b[y] = im[y * size + x]; }
    fft1d(a, b);
    for (let y = 0; y < size; y++) { re[y * size + x] = a[y]; im[y * size + x] = b[y]; }
  }
}
