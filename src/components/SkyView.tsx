import { useEffect, useRef } from 'react';
import * as Astronomy from 'astronomy-engine';
import { brightStars, getSolarSystemBodies } from '../astronomy/ephemeris';

type Props = { date: Date; latitude: number; longitude: number; azimuth: number; altitude: number; onSelect: (name: string) => void };
export default function SkyView({ date, latitude, longitude, azimuth, altitude, onSelect }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current; if (!canvas) return;
    const ctx = canvas.getContext('2d'); if (!ctx) return;
    const w = canvas.width = canvas.clientWidth * devicePixelRatio;
    const h = canvas.height = canvas.clientHeight * devicePixelRatio;
    const sun = getSolarSystemBodies(date, latitude, longitude).find(b => b.kind === 'sun');
    const sunAlt = sun?.altitude ?? -30;
    const twilight = Math.max(0, Math.min(1, (sunAlt + 18) / 18));
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, twilight > 0 ? `rgb(${Math.round(5 + 30 * twilight)},${Math.round(12 + 48 * twilight)},${Math.round(32 + 75 * twilight)})` : '#050914');
    g.addColorStop(1, twilight > 0 ? '#172b48' : '#101b30');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    const project = (az: number, alt: number) => ({ x: ((az - azimuth + 540) % 360 - 180) / 180 * w * 0.48 + w / 2, y: h * 0.82 - (alt - altitude) * h / 110 });
    // Milky Way visual band (illustrative sky texture, not a calibrated survey map).
    ctx.save(); ctx.globalAlpha = 0.13; ctx.strokeStyle = '#9db9df'; ctx.lineWidth = h * 0.12; ctx.beginPath(); ctx.ellipse(w * 0.55, h * 0.48, w * 0.65, h * 0.18, -0.45, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    const observer = { latitude, longitude };
    const sidereal = ((Astronomy.SiderealTime(date) * 15 + longitude) % 360 + 360) % 360;
    for (const star of brightStars) {
      const hourAngle = (sidereal - star.ra + 360) % 360;
      const H = hourAngle * Math.PI / 180, dec = star.dec * Math.PI / 180, lat = observer.latitude * Math.PI / 180;
      const sinAlt = Math.sin(dec) * Math.sin(lat) + Math.cos(dec) * Math.cos(lat) * Math.cos(H);
      const alt = Math.asin(sinAlt) * 180 / Math.PI;
      const az = (Math.atan2(-Math.sin(H), Math.tan(dec) * Math.cos(lat) - Math.sin(lat) * Math.cos(H)) * 180 / Math.PI + 360) % 360;
      if (alt < -2) continue;
      const p = project(az, alt); const r = Math.max(1.2, (2.2 - star.magnitude) * 1.3) * devicePixelRatio;
      ctx.fillStyle = '#f3f6ff'; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
      if (star.magnitude < 0.2) { ctx.fillStyle = '#d8e7ff'; ctx.font = `${11 * devicePixelRatio}px sans-serif`; ctx.fillText(star.name, p.x + r + 4, p.y - 3); }
    }
    for (const body of getSolarSystemBodies(date, latitude, longitude)) {
      const p = project(body.azimuth, body.altitude);
      ctx.fillStyle = body.kind === 'sun' ? '#ffd27a' : body.kind === 'moon' ? '#f3f0d8' : '#d7b8ff';
      const r = (body.kind === 'sun' ? 7 : body.kind === 'moon' ? 5 : 3) * devicePixelRatio;
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e6edff'; ctx.font = `${12 * devicePixelRatio}px sans-serif`; ctx.fillText(body.name, p.x + 9, p.y - 8);
    }
    ctx.strokeStyle = 'rgba(180,205,240,.3)'; ctx.lineWidth = devicePixelRatio; ctx.beginPath(); ctx.moveTo(0, h * .83); ctx.lineTo(w, h * .83); ctx.stroke();
    ctx.fillStyle = 'rgba(220,230,250,.6)'; ctx.font = `${10 * devicePixelRatio}px sans-serif`; ctx.fillText('N', 18, h - 18); ctx.fillText('E', w - 28, h - 18);
  }, [date, latitude, longitude, azimuth, altitude]);
  return <canvas ref={ref} className="sky-canvas" onClick={() => onSelect('Sirius')} aria-label="Interactive simulated night sky" />;
}