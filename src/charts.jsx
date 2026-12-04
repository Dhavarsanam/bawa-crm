import { useState, useRef, useLayoutEffect } from 'react'
import { inr, shortInr } from './utils.js'

// Single-series area chart with crosshair tooltip.
export function AreaChart({ data, label }) {
  const [hover, setHover] = useState(null)
  const box = useRef(null)
  const [W, setW] = useState(720)
  useLayoutEffect(() => {
    const watch = new ResizeObserver(([e]) => e.contentRect.width && setW(Math.round(e.contentRect.width)))
    watch.observe(box.current)
    return () => watch.disconnect()
  }, [])
  const H = W < 500 ? 210 : 250, L = 52, R = 12, T = 12, B = 28
  const top = Math.max(...data.map((d) => d.value), 1)
  const step = Math.pow(10, Math.floor(Math.log10(top)))
  const max = Math.ceil(top / (step / 2)) * (step / 2)
  const x = (i) => L + (i * (W - L - R)) / Math.max(data.length - 1, 1)
  const y = (v) => T + (1 - v / max) * (H - T - B)
  const line = data.map((d, i) => `${i ? 'L' : 'M'}${x(i)},${y(d.value)}`).join('')
  const move = (e) => {
    const box = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - box.left) / box.width) * W
    setHover(Math.max(0, Math.min(data.length - 1, Math.round(((px - L) / (W - L - R)) * (data.length - 1)))))
  }
  const every = Math.ceil(data.length / Math.max(2, Math.min(7, Math.floor(W / 80))))
  const i = hover != null && hover < data.length ? hover : null
  const h = i != null ? data[i] : null
  return (
    <div className="chart" ref={box}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} onPointerMove={move} onPointerDown={move} onPointerLeave={() => setHover(null)}>
        <defs><linearGradient id="area-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--chart)" stopOpacity=".28" /><stop offset="1" stopColor="var(--chart)" stopOpacity="0" /></linearGradient></defs>
        {[0, 0.25, 0.5, 0.75, 1].map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(max * t)} y2={y(max * t)} className="grid-line" />
            <text x={L - 8} y={y(max * t) + 4} textAnchor="end">{shortInr(max * t)}</text>
          </g>
        ))}
        {data.map((d, k) => (data.length - 1 - k) % every === 0 && <text key={k} x={x(k)} y={H - 6} textAnchor={k === data.length - 1 ? 'end' : 'middle'}>{d.label}</text>)}
        <path d={`${line}L${x(data.length - 1)},${y(0)}L${L},${y(0)}Z`} fill="url(#area-fill)" />
        <path d={line} fill="none" stroke="var(--chart)" strokeWidth="2" strokeLinejoin="round" />
        {h && <><line x1={x(i)} x2={x(i)} y1={T} y2={y(0)} className="cross" /><circle cx={x(i)} cy={y(h.value)} r="5" fill="var(--chart)" stroke="var(--surface)" strokeWidth="2" /></>}
      </svg>
      {h && <div className="chart-tip" style={{ left: `${Math.max(12, Math.min(88, (x(i) / W) * 100))}%` }}><span>{h.label}</span><b>{inr(h.value)}</b></div>}
    </div>
  )
}

// Horizontal magnitude bars, one hue, values labelled directly.
export function BarList({ data, format = shortInr }) {
  const max = Math.max(...data.map((d) => d.value), 1)
  return (
    <ul className="barlist">
      {data.map((d) => (
        <li key={d.label} title={`${d.label}: ${format(d.value)}`}>
          <div className="d-flex justify-content-between"><span>{d.label}</span><b>{format(d.value)}</b></div>
          <div className="track"><div style={{ width: `${(d.value / max) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  )
}
