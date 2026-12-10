import { useEffect, useMemo, useState } from 'react';
import { Activity, Aperture, Clock3, Compass, Crosshair, Gauge, MapPin, Play, RotateCcw, Telescope } from 'lucide-react';
import SkyView from './components/SkyView';
import WavefrontSurface from './components/WavefrontSurface';
import MatrixHeatmap from './components/MatrixHeatmap';
import { generatePhaseScreen, rms } from './atmosphere/phaseScreen';
import { runClosedLoop } from './adaptive-optics/closedLoop';
import { measureSlopes } from './adaptive-optics/sensor';
import { calculatePSF, calculateStrehl } from './optics/psf';

const SIZE = 64;
export default function App() {
  const [dateText, setDateText] = useState(() => new Date().toISOString().slice(0, 16));
  const [latitude, setLatitude] = useState(37.5665);
  const [longitude, setLongitude] = useState(126.978);
  const [azimuth, setAzimuth] = useState(180);
  const [altitude, setAltitude] = useState(45);
  const [aperture, setAperture] = useState(8);
  const [wavelength, setWavelength] = useState(550);
  const [strength, setStrength] = useState(180);
  const [wind, setWind] = useState(12);
  const [gain, setGain] = useState(0.55);
  const [actuators, setActuators] = useState(8);
  const [time, setTime] = useState(0);
  const [running, setRunning] = useState(false);
  const [selected, setSelected] = useState('Sirius');
  const date = useMemo(() => new Date(dateText), [dateText]);
  const phase = useMemo(() => generatePhaseScreen(SIZE, time, strength, wind / 12 * 0.7, 0.25), [time, strength, wind]);
  const correction = useMemo(() => runClosedLoop(phase.opd, SIZE, actuators, gain, 5, 0.5), [phase, actuators, gain]);
  const slopes = useMemo(() => measureSlopes(correction.residualOPD, SIZE, actuators, 0.5), [correction, actuators]);
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setTime(t => t + 0.03), 100);
    return () => window.clearInterval(timer);
  }, [running]);
  const ideal = useMemo(() => calculatePSF(new Float32Array(SIZE * SIZE), SIZE, wavelength), [wavelength]);
  const before = useMemo(() => calculatePSF(phase.opd, SIZE, wavelength), [phase, wavelength]);
  const after = useMemo(() => calculatePSF(correction.residualOPD, SIZE, wavelength), [correction, wavelength]);
  const strehl = calculateStrehl(ideal, after);
  const rmsBefore = rms(phase.opd) * 1e9;
  const rmsAfter = rms(correction.residualOPD) * 1e9;
  const matrixValues = useMemo(() => {
    const rows = Math.min(16, 2 * actuators * actuators), cols = Math.min(16, actuators * actuators);
    return Array.from({ length: rows * cols }, (_, i) => correction.interactionMatrix[Math.floor(i / cols) * actuators * actuators + (i % cols)] ?? 0);
  }, [correction, actuators]);
  const advance = () => setTime(t => t + 0.08);
  const reset = () => { setTime(0); setRunning(false); };
  return <main className="app-shell">
    <header className="topbar"><div className="brand"><div className="brand-mark"><Aperture size={22}/></div><div><strong>AO OBSERVATORY</strong><small>PHYSICS-BASED ADAPTIVE OPTICS SIMULATOR</small></div></div><div className="top-status"><span className="status-dot"/> LOCAL SIMULATION <span className="version">v0.1</span></div></header>
    <section className="hero"><div><div className="eyebrow">OBSERVATION DECK / 01</div><h1>Observe the sky.<br/><em>Correct the atmosphere.</em></h1><p>실제 천문 계산과 수치 광학 모델을 연결하는 적응 광학 관측 시뮬레이터.</p></div><div className="hero-badge"><Telescope size={28}/><span>8M CLASS<br/>TELESCOPE MODEL</span></div></section>
    <section className="control-grid">
      <div className="panel location-panel"><div className="section-heading"><h2><MapPin size={16}/> OBSERVATION SITE</h2><span>WGS84</span></div><div className="field-row"><label>위도<input type="number" step="0.0001" value={latitude} onChange={e=>setLatitude(Number(e.target.value))}/></label><label>경도<input type="number" step="0.0001" value={longitude} onChange={e=>setLongitude(Number(e.target.value))}/></label></div><label className="full-label">관측 날짜 및 시간<input type="datetime-local" value={dateText} onChange={e=>setDateText(e.target.value)}/></label><div className="inline-note"><Clock3 size={13}/> 선택한 날짜와 위치로 천체 위치 계산</div></div>
      <div className="panel telescope-panel"><div className="section-heading"><h2><Telescope size={16}/> TELESCOPE CONTROL</h2><span>ALT-AZ MOUNT</span></div><label>방위각 <b>{azimuth.toFixed(1)}°</b><input type="range" min="0" max="360" value={azimuth} onChange={e=>setAzimuth(+e.target.value)}/></label><label>고도각 <b>{altitude.toFixed(1)}°</b><input type="range" min="0" max="90" value={altitude} onChange={e=>setAltitude(+e.target.value)}/></label><div className="field-row"><label>구경 (m)<input type="number" min="0.2" max="40" step="0.2" value={aperture} onChange={e=>setAperture(+e.target.value)}/></label><label>파장 (nm)<input type="number" min="380" max="1000" value={wavelength} onChange={e=>setWavelength(+e.target.value)}/></label></div><div className="inline-note"><Compass size={13}/> 시야 중심 및 광학 파라미터 설정</div></div>
    </section>
    <section className="panel sky-panel"><div className="section-heading"><h2><Crosshair size={16}/> LIVE SKY SIMULATION</h2><span>ASTRONOMY ENGINE · LOCAL SKY RENDERER</span></div><div className="sky-stage"><SkyView date={date} latitude={latitude} longitude={longitude} azimuth={azimuth} altitude={altitude} onSelect={setSelected}/><div className="sky-overlay"><span>RA / DEC CATALOG + PLANETARY EPHEMERIS</span><strong>{selected}</strong><small>관측 대상을 선택하거나 망원경 방향을 조정하세요.</small></div></div><div className="sky-footer"><span>LAT {latitude.toFixed(4)}° · LON {longitude.toFixed(4)}°</span><span>{date.toLocaleString('ko-KR')}</span><button className="subtle-button" onClick={()=>setDateText(new Date().toISOString().slice(0,16))}>현재 시간</button></div><p className="disclaimer">현재 화면은 자체 제작한 간이 천구 렌더러입니다. Stellarium Web Engine 및 심우주 천체 카탈로그의 정식 통합은 후속 작업입니다.</p></section>
    <section className="section-title"><div><div className="eyebrow">OPTICAL PATH / 02</div><h2>Adaptive optics laboratory</h2><p>난류 위상 화면 → 파면 센서 → 변형 거울 → 초점면 PSF</p></div><div className="run-controls"><button className="icon-button" onClick={reset}><RotateCcw size={15}/></button><button className="primary-button" onClick={()=>setRunning(v=>!v)}>{running?<Activity size={15}/>:<Play size={15}/>} {running?'일시정지':'시간 변화 시작'}</button><button className="subtle-button" onClick={advance}>1 step</button></div></section>
    <section className="panel turbulence-panel"><div className="section-heading"><h3>ATMOSPHERIC TURBULENCE</h3><span>FROZEN-FLOW PROTOTYPE · t = {time.toFixed(2)} s</span></div><div className="parameter-grid"><label>난류 OPD RMS 목표 <b>{strength} nm</b><input type="range" min="20" max="500" step="10" value={strength} onChange={e=>setStrength(+e.target.value)}/></label><label>풍속 <b>{wind} m/s</b><input type="range" min="0" max="40" value={wind} onChange={e=>setWind(+e.target.value)}/></label><label>제어 이득 <b>{gain.toFixed(2)}</b><input type="range" min="0.05" max="1" step="0.05" value={gain} onChange={e=>setGain(+e.target.value)}/></label><label>DM 격자 <b>{actuators} × {actuators}</b><input type="range" min="4" max="12" step="2" value={actuators} onChange={e=>setActuators(+e.target.value)}/></label></div></section>
    <section className="image-comparison"><PSFCard title="BEFORE AO" subtitle="TURBULENT PSF" data={before.intensity} size={SIZE}/><PSFCard title="AFTER AO" subtitle="DM CORRECTED PSF" data={after.intensity} size={SIZE}/><PSFCard title="IDEAL" subtitle="DIFFRACTION-LIMITED PSF" data={ideal.intensity} size={SIZE}/></section>
    <section className="metric-grid"><Metric label="STREHL RATIO" value={strehl.toFixed(3)} note="보정 후 / 이상적 피크 비율"/><Metric label="RMS BEFORE" value={rmsBefore.toFixed(1)+' nm'} note="입사 파면 OPD RMS"/><Metric label="RMS AFTER" value={rmsAfter.toFixed(1)+' nm'} note="잔여 파면 OPD RMS"/><Metric label="ACTUATORS" value={String(actuators*actuators)} note="Gaussian influence functions"/></section>
    <section className="analysis-grid"><div className="panel"><div className="section-heading"><h3>ATMOSPHERIC WAVEFRONT</h3><span>OPD · METERS (DISPLAY NORMALIZED)</span></div><WavefrontSurface values={phase.opd} size={SIZE} title="Incident distorted wavefront"/></div><div className="panel"><div className="section-heading"><h3>DEFORMABLE MIRROR</h3><span>SURFACE SAG · METERS</span></div><WavefrontSurface values={correction.mirrorOPD} size={SIZE} title="DM surface displacement (visual scale)"/></div><div className="panel"><div className="section-heading"><h3>RESIDUAL WAVEFRONT</h3><span>AFTER CORRECTION</span></div><WavefrontSurface values={correction.residualOPD} size={SIZE} title="Residual optical path difference"/></div></section>
    <section className="analysis-grid lower-grid"><div className="panel"><div className="section-heading"><h3>SHACK–HARTMANN SENSOR</h3><span>{actuators} × {actuators} SUBAPERTURES</span></div><div className="sensor-grid" style={{gridTemplateColumns:`repeat(${actuators},1fr)`}}>{Array.from({length:actuators*actuators},(_,i)=>{const x=slopes.slopesX[i]??0,y=slopes.slopesY[i]??0;return <span key={i} title={`sx ${x.toExponential(2)} / sy ${y.toExponential(2)}`} style={{transform:`translate(${x*1e9*0.02}px,${y*1e9*0.02}px)`}}>•</span>})}</div><p className="disclaimer">보정 후 잔여 파면의 서브어퍼처 평균 기울기. 노이즈는 OPD 기울기에 단순 가산한 근사 모델.</p></div><MatrixHeatmap title="INTERACTION MATRIX · D (FIRST 16 × 16 BLOCK)" values={matrixValues} rows={Math.min(16,2*actuators*actuators)} cols={Math.min(16,actuators*actuators)}/></section>
    <section className="panel note-panel"><div className="section-heading"><h3><Gauge size={16}/> MODEL STATUS & SCIENTIFIC NOTES</h3><span>DEVELOPMENT BUILD</span></div><p>현재 계산은 브라우저에서 수행되는 프로토타입입니다. 난류 OPD는 합성 Frozen-flow 모델이며, 정규화된 von Kármán PSD·다층 대기·실측 r₀ 보정은 아직 적용되지 않았습니다. 제어기는 각 DM 액추에이터를 수치적으로 구동해 Shack–Hartmann 기울기 응답을 측정한 Interaction Matrix를 만들고, 정규화 최소제곱(Conjugate Gradient)으로 반복 보정합니다. SVD 절단 제어 행렬과 더 정교한 센서 광자 통계는 후속 단계입니다.</p><p>풍속 슬라이더는 현재 합성 Frozen-flow 화면의 이동 속도에 비례하도록 연결되어 있으나, 실제 층별 고도·각속도 변환은 아직 단순화되어 있습니다. 망원경 구경은 현재 UI에 노출되어 있으나 PSF의 물리적 각도 스케일과 회절 한계 계산에 연결하는 작업이 남아 있습니다.</p></section>
    <footer>ADAPTIVE OPTICS OBSERVATORY <span>EDUCATIONAL PHYSICS SIMULATION · NOT OBSERVATORY DATA</span></footer>
  </main>;
}

function Metric({label,value,note}:{label:string;value:string;note:string}) { return <div className="metric panel"><span>{label}</span><strong>{value}</strong><small>{note}</small></div>; }
function PSFCard({title,subtitle,data,size}:{title:string;subtitle:string;data:Float32Array;size:number}) {
  const max = Math.max(...Array.from(data));
  return <div className="panel psf-card"><div className="section-heading"><h3>{title}</h3><span>{subtitle}</span></div><div className="psf-image" style={{gridTemplateColumns:`repeat(${size},1fr)`}}>{Array.from(data, (v,i)=><span key={i} style={{background:`rgba(230,241,255,${Math.pow(v/(max||1),0.42)})`}}/>)}</div></div>;
}
