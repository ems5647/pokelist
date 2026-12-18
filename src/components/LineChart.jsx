import { useId, useState } from 'react'

/** Minimal responsive SVG line chart. points: [{ label, value }] */
export default function LineChart({ points, currency = '$', height = 180, color = 'var(--pink-deep)' }) {
  const [hover, setHover] = useState(null)
  const gid = 'cf' + useId().replace(/:/g, '')
  const data = points.filter((p) => p.value != null && !Number.isNaN(p.value))
  if (data.length < 2) return <div className="muted small">Not enough data points to draw a chart yet.</div>

  const W = 560
  const H = height
  const pad = { l: 52, r: 14, t: 14, b: 34 }
  const vals = data.map((d) => d.value)
  let min = Math.min(...vals)
  let max = Math.max(...vals)
  if (min === max) {
    min *= 0.9
    max *= 1.1 || 1
  }
  const span = max - min
  min = Math.max(0, min - span * 0.1)
  max = max + span * 0.1
  const x = (i) => pad.l + (i * (W - pad.l - pad.r)) / (data.length - 1)
  const y = (v) => pad.t + (1 - (v - min) / (max - min)) * (H - pad.t - pad.b)
  const path = data.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d.value).toFixed(1)}`).join(' ')
  const area = `${path} L${x(data.length - 1)},${H - pad.b} L${x(0)},${H - pad.b} Z`
  const ticks = [0, 0.5, 1].map((t) => min + t * (max - min))
  const fmt = (v) => `${currency}${v >= 100 ? v.toFixed(0) : v.toFixed(2)}`

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart" onMouseLeave={() => setHover(null)}>
      <defs>
        <linearGradient id={gid} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.3" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {ticks.map((t, i) => (
        <g key={i}>
          <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} className="chart-grid" />
          <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" className="chart-label">
            {fmt(t)}
          </text>
        </g>
      ))}
      <path d={area} fill={`url(#${gid})`} />
      <path d={path} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" />
      {data.map((d, i) => (
        <g key={i} onMouseEnter={() => setHover(i)}>
          <rect x={x(i) - 20} y={pad.t} width="40" height={H - pad.t - pad.b} fill="transparent" />
          <circle cx={x(i)} cy={y(d.value)} r={hover === i ? 5.5 : 3.5} fill={color} />
          {(data.length <= 10 || i % Math.ceil(data.length / 8) === 0) && (
            <text x={x(i)} y={H - 12} textAnchor="middle" className="chart-label">
              {d.label}
            </text>
          )}
        </g>
      ))}
      {hover != null && (
        <g>
          <rect x={Math.min(x(hover) - 50, W - 110)} y={Math.max(y(data[hover].value) - 40, 0)} width="100" height="28" rx="6" className="chart-tip" />
          <text x={Math.min(x(hover), W - 60)} y={Math.max(y(data[hover].value) - 21, 19)} textAnchor="middle" className="chart-tip-text">
            {fmt(data[hover].value)}
          </text>
        </g>
      )}
    </svg>
  )
}
