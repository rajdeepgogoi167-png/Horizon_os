import { useId, useState } from 'react'
import { BentoGrid } from './bento-layout'

export type BentoPoint = {
  label: string
  value: number
  color?: string
  detail?: string
}

type Series = {
  title: string
  data: BentoPoint[]
  emptyMessage?: string
}

const colors = [
  'var(--accent)',
  'color-mix(in srgb, var(--ink) 76%, var(--surface))',
  'color-mix(in srgb, var(--ink) 60%, var(--surface))',
  'color-mix(in srgb, var(--ink) 48%, var(--surface))',
  'color-mix(in srgb, var(--ink) 90%, var(--surface))',
  'color-mix(in srgb, var(--ink) 67%, var(--surface))',
  'color-mix(in srgb, var(--ink) 53%, var(--surface))',
]

function pointColor(point: BentoPoint, index: number) {
  return point.color ?? colors[index % colors.length]
}

function BarChart({ title, data, emptyMessage }: Series) {
  const heading = useId()
  const max = Math.max(1, ...data.map(point => point.value))
  return (
    <section className="bento-card bento-chart" data-bento-reveal="" aria-labelledby={heading}>
      <h3 id={heading}>{title}</h3>
      {emptyMessage && <p className="empty">{emptyMessage}</p>}
      <ul className="bento-bars" role="list">
        {data.map((point, index) => (
          <li key={point.label}>
            <div className="bento-bar-track" aria-hidden="true">
              {point.value > 0 && (
                <div
                  className="bento-bar"
                  style={{ height: `${(point.value / max) * 100}%`, backgroundColor: pointColor(point, index) }}
                />
              )}
            </div>
            <span>
              <span className="bento-bar-label">{point.label}</span>
              <strong className="bento-bar-value">{point.detail ?? point.value}</strong>
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Legend({
  points,
  active,
  highlight,
}: {
  points: BentoPoint[]
  active: number | null
  highlight: (index: number | null) => void
}) {
  return (
    <ul className="bento-legend" role="list">
      {points.map((point, index) => (
        <li
          key={index}
          data-active={active === index}
          onPointerEnter={() => highlight(index)}
          onPointerLeave={() => highlight(null)}
        >
          <span className="bento-chart-key" style={{ backgroundColor: pointColor(point, index) }} aria-hidden="true" />
          <span className="bento-legend-label">{point.label}</span>
          <strong>{point.detail ?? point.value}</strong>
        </li>
      ))}
    </ul>
  )
}

function RadarChart({ title, data, emptyMessage }: Series) {
  const heading = useId()
  const [active, highlight] = useState<number | null>(null)

  function position(value: number, index: number) {
    const angle = (index / data.length - 0.25) * 2 * Math.PI
    const distance = (66 * value) / 100
    return `${80 + distance * Math.cos(angle)},${80 + distance * Math.sin(angle)}`
  }

  return (
    <section className="bento-card bento-chart" data-bento-reveal="" aria-labelledby={heading}>
      <h3 id={heading}>{title}</h3>
      {data.length ? (
        <div className="bento-radar">
          <svg viewBox="0 0 160 160" aria-hidden="true">
            {[100, 75, 50, 25].map(level =>
              data.length >= 3 ? (
                <polygon
                  key={level}
                  points={data.map((_, index) => position(level, index)).join(' ')}
                  className="bento-radar-grid"
                />
              ) : (
                <circle key={level} cx="80" cy="80" r={(66 * level) / 100} className="bento-radar-grid" />
              ),
            )}
            {data.map((_, index) => (
              <polyline key={index} points={`80,80 ${position(100, index)}`} className="bento-radar-grid" />
            ))}
            <polygon
              points={data.map((point, index) => position(point.value, index)).join(' ')}
              fill={data.length >= 3 ? 'color-mix(in srgb, var(--accent) 20%, transparent)' : 'none'}
              className="bento-radar-value"
            />
            {data.map((point, index) => {
              const [x, y] = position(point.value, index).split(',')
              return (
                <g key={index} onPointerEnter={() => highlight(index)} onPointerLeave={() => highlight(null)}>
                  <circle cx={x} cy={y} r="12" fill="transparent" />
                  <circle
                    cx={x}
                    cy={y}
                    r={index === active ? 7 : 4}
                    fill={pointColor(point, index)}
                    className="bento-radar-value"
                  />
                </g>
              )
            })}
          </svg>
          <Legend points={data} active={active} highlight={highlight} />
        </div>
      ) : (
        <p className="empty">{emptyMessage}</p>
      )}
    </section>
  )
}

function circlePoint(fraction: number, radius: number) {
  const angle = (fraction - 0.25) * 2 * Math.PI
  return `${50 + radius * Math.cos(angle)} ${50 + radius * Math.sin(angle)}`
}

function DonutChart({ title, data, emptyMessage, totalLabel }: Series & { totalLabel: string }) {
  const heading = useId()
  const [active, highlight] = useState<number | null>(null)
  const activePoint = active === null ? undefined : data[active]
  const total = data.reduce((sum, point) => sum + point.value, 0)
  let start = 0

  return (
    <section className="bento-card bento-chart bento-chart-donut" data-bento-reveal="" aria-labelledby={heading}>
      <h3 id={heading}>{title}</h3>
      <div className="bento-donut">
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="36" fill="transparent" stroke="var(--surface-inset)" strokeWidth="18" />
          {total > 0 &&
            data.map((point, index) => {
              if (!point.value) return null
              const portion = point.value / total
              const end = start + portion
              const largeArc = Number(portion > 0.5)
              const path = `M ${circlePoint(start, 45)} A 45 45 0 ${largeArc} 1 ${circlePoint(end, 45)} L ${circlePoint(end, 27)} A 27 27 0 ${largeArc} 0 ${circlePoint(start, 27)} Z`
              start = end
              const color = pointColor(point, index)
              return (
                <g
                  key={point.label}
                  className="bento-donut-slice"
                  data-active={active === index}
                  data-muted={active !== null && active !== index}
                  onPointerEnter={() => highlight(index)}
                  onPointerLeave={() => highlight(null)}
                >
                  {portion === 1 ? (
                    <circle cx="50" cy="50" r="36" fill="none" stroke={color} strokeWidth="18" />
                  ) : (
                    <path d={path} fill={color} stroke="var(--surface-elevated)" strokeWidth="1.5" />
                  )}
                </g>
              )
            })}
        </svg>
        <div className="bento-donut-total">
          <strong>{total}</strong>
          <small>{totalLabel}</small>
        </div>
        {activePoint && (
          <div className="bento-donut-total bento-donut-active" aria-hidden="true">
            <strong>{activePoint.detail ?? activePoint.value}</strong>
            <small>{activePoint.label}</small>
          </div>
        )}
      </div>
      {emptyMessage && <p className="empty">{emptyMessage}</p>}
      <Legend points={data} active={active} highlight={highlight} />
    </section>
  )
}

export function BentoCharts({
  weekly,
  projects,
  status,
}: {
  weekly: Series
  projects: Series
  status: Series & { totalLabel: string }
}) {
  return (
    <BentoGrid
      stretch
      ratio="7-5"
      left={
        <>
          <BarChart {...weekly} />
          <RadarChart {...projects} />
        </>
      }
      right={<DonutChart {...status} />}
    />
  )
}

const previewSeries = {
  weekly: {
    title: 'Weekly Traffic',
    data: [
      { label: 'Mon', value: 40 },
      { label: 'Tue', value: 60 },
      { label: 'Wed', value: 25 },
      { label: 'Thu', value: 80 },
      { label: 'Fri', value: 65 },
    ].map(point => ({ ...point, detail: `${point.value}%` })),
  },
  projects: {
    title: 'System Health',
    data: [
      { label: 'Speed', value: 85 },
      { label: 'Uptime', value: 95 },
      { label: 'Security', value: 75 },
      { label: 'UX', value: 65 },
      { label: 'SEO', value: 80 },
    ].map(point => ({ ...point, detail: `${point.value}%` })),
  },
  status: {
    title: 'System Load',
    totalLabel: 'Percent',
    data: [
      { label: 'CPU', value: 35 },
      { label: 'Memory', value: 25 },
      { label: 'I/O', value: 25 },
      { label: 'Latency', value: 15 },
    ].map(point => ({ ...point, detail: `${point.value}%` })),
  },
}

export default function BentoDashboard() {
  return (
    <div className="bento-preview">
      <header>
        <h2>Analytics</h2>
        <p>Sample system metrics</p>
      </header>
      <BentoCharts {...previewSeries} />
    </div>
  )
}
