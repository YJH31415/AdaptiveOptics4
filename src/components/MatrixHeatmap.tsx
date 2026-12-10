type Props = { title: string; values: ArrayLike<number>; rows: number; cols: number };
export default function MatrixHeatmap({ title, values, rows, cols }: Props) {
  let max = 0;
  for (let i = 0; i < values.length; i++) max = Math.max(max, Math.abs(values[i]));
  return <section className="panel matrix-panel"><div className="section-heading"><h3>{title}</h3><span>{rows} × {cols}</span></div>
    <div className="heatmap" style={{ gridTemplateColumns: `repeat(${cols}, minmax(3px, 1fr))` }}>
      {Array.from({ length: rows * cols }, (_, i) => {
        const v = values[i] ?? 0; const t = max ? Math.abs(v) / max : 0;
        return <span key={i} title={`[${Math.floor(i / cols)}, ${i % cols}] ${v.toExponential(3)}`} style={{ background: v >= 0 ? `rgba(74, 183, 255, ${0.12 + t * 0.85})` : `rgba(255, 116, 135, ${0.12 + t * 0.85})` }} />;
      })}
    </div>
  </section>;
}