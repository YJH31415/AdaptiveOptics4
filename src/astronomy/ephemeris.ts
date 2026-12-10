import * as Astronomy from 'astronomy-engine';

export type SkyBody = { name: string; azimuth: number; altitude: number; magnitude: number; kind: 'planet' | 'sun' | 'moon' };

const bodies: Array<{ name: string; body: Astronomy.Body; kind: SkyBody['kind']; magnitude: number }> = [
  { name: 'Sun', body: Astronomy.Body.Sun, kind: 'sun', magnitude: -26.7 },
  { name: 'Moon', body: Astronomy.Body.Moon, kind: 'moon', magnitude: -12.0 },
  { name: 'Mercury', body: Astronomy.Body.Mercury, kind: 'planet', magnitude: -0.5 },
  { name: 'Venus', body: Astronomy.Body.Venus, kind: 'planet', magnitude: -4.0 },
  { name: 'Mars', body: Astronomy.Body.Mars, kind: 'planet', magnitude: 1.0 },
  { name: 'Jupiter', body: Astronomy.Body.Jupiter, kind: 'planet', magnitude: -2.0 },
  { name: 'Saturn', body: Astronomy.Body.Saturn, kind: 'planet', magnitude: 0.7 },
];

export function getSolarSystemBodies(date: Date, latitude: number, longitude: number): SkyBody[] {
  const observer = new Astronomy.Observer(latitude, longitude, 0);
  return bodies.map(({ name, body, kind, magnitude }) => {
    const eq = Astronomy.Equator(body, date, observer, true, true);
    const hor = Astronomy.Horizon(date, observer, eq.ra, eq.dec, 'normal');
    return { name, azimuth: hor.azimuth, altitude: hor.altitude, magnitude, kind };
  }).filter(item => item.altitude > -5);
}

export function getSunAltitude(date: Date, latitude: number, longitude: number): number {
  return getSolarSystemBodies(date, latitude, longitude).find(b => b.kind === 'sun')?.altitude ?? -90;
}

export const brightStars = [
  { name: 'Sirius', ra: 101.287, dec: -16.716, magnitude: -1.46 },
  { name: 'Canopus', ra: 95.988, dec: -52.696, magnitude: -0.74 },
  { name: 'Arcturus', ra: 213.915, dec: 19.182, magnitude: -0.05 },
  { name: 'Vega', ra: 279.235, dec: 38.784, magnitude: 0.03 },
  { name: 'Capella', ra: 79.172, dec: 45.998, magnitude: 0.08 },
  { name: 'Rigel', ra: 78.634, dec: -8.202, magnitude: 0.13 },
  { name: 'Procyon', ra: 114.825, dec: 5.225, magnitude: 0.34 },
  { name: 'Betelgeuse', ra: 88.793, dec: 7.407, magnitude: 0.42 },
  { name: 'Altair', ra: 297.696, dec: 8.868, magnitude: 0.77 },
  { name: 'Aldebaran', ra: 68.98, dec: 16.509, magnitude: 0.85 },
  { name: 'Spica', ra: 201.298, dec: -11.161, magnitude: 0.97 },
  { name: 'Antares', ra: 247.352, dec: -26.432, magnitude: 1.06 },
  { name: 'Pollux', ra: 116.329, dec: 28.026, magnitude: 1.14 },
  { name: 'Fomalhaut', ra: 344.413, dec: -29.622, magnitude: 1.16 },
  { name: 'Deneb', ra: 310.358, dec: 45.28, magnitude: 1.25 },
  { name: 'Regulus', ra: 152.093, dec: 11.967, magnitude: 1.35 },
];

export function equatorialToHorizontal(ra: number, dec: number, date: Date, latitude: number, longitude: number) {
  const observer = new Astronomy.Observer(latitude, longitude, 0);
  const hor = Astronomy.Horizon(date, observer, ra / 15, dec, 'normal');
  return { azimuth: hor.azimuth, altitude: hor.altitude };
}
