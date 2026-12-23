/**
 * @license
 * SKALE portal
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
 */

/**
 * @file CumulativeChart.tsx
 * @copyright SKALE Labs 2026-Present
 *
 * One running total over time: a 2px line over an area that fades to nothing, an end dot on a halo, three dates
 * under it. No gridlines, no axis numbers: the card's figure carries the value. Hovering picks the nearest month.
 */

import { useMemo, useRef, useState } from 'react'
import { type CumulativePoint, monthLabel } from './statsData'
import { type StatTone, TONE_SERIES } from './StatCard'

const W = 1000
const H = 1000
const TOP_PAD = 0.08 // keeps the end dot off the top edge

export default function CumulativeChart(props: {
  id: string
  points: CumulativePoint[]
  tone: StatTone
  format: (n: number) => string
  label: string
  /** Points worth a label on the line ("1B"), by index into points. */
  markers?: { index: number; label: string }[]
}) {
  const { points } = props
  const [hover, setHover] = useState<number | null>(null)
  const plotRef = useRef<HTMLDivElement>(null)
  const last = points.length - 1
  const max = last >= 0 ? points[last].value : 0

  const coords = useMemo(
    () =>
      points.map((p, i) => ({
        x: last > 0 ? i / last : 1,
        y: max > 0 ? 1 - (p.value / max) * (1 - TOP_PAD) : 1
      })),
    [points, last, max]
  )

  const { line, area } = useMemo(() => {
    if (coords.length < 2) return { line: '', area: '' }
    const path = coords
      .map((c, i) => `${i === 0 ? 'M' : 'L'}${(c.x * W).toFixed(1)},${(c.y * H).toFixed(1)}`)
      .join(' ')
    return { line: path, area: `${path} L${W},${H} L0,${H} Z` }
  }, [coords])

  if (coords.length < 2) return null

  const axis = [monthLabel(points[0].month), monthLabel(points[Math.floor(last / 2)].month), 'Now']

  function onMove(e: React.PointerEvent<HTMLDivElement>) {
    const rect = plotRef.current?.getBoundingClientRect()
    if (!rect) return
    const ratio = Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1)
    setHover(Math.round(ratio * last))
  }

  const end = coords[last]
  const h = hover !== null ? coords[hover] : null
  const edge = h === null ? 'mid' : h.x < 0.2 ? 'left' : h.x > 0.8 ? 'right' : 'mid'
  const fadeId = `stats-fade-${props.id}`

  return (
    <div className="flex grow flex-col gap-2">
      <div
        ref={plotRef}
        role="img"
        aria-label={props.label}
        className={`relative h-36 sm:h-44 touch-none ${TONE_SERIES[props.tone]}`}
        onPointerMove={onMove}
        onPointerDown={onMove}
        onPointerLeave={() => setHover(null)}
      >
        <svg
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          className="absolute inset-0 size-full overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={fadeId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="currentColor" stopOpacity={0.22} />
              <stop offset="1" stopColor="currentColor" stopOpacity={0} />
            </linearGradient>
          </defs>
          <path d={area} fill={`url(#${fadeId})`} />
          <path
            d={line}
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        {props.markers?.map((m) => {
          const c = coords[m.index]
          if (!c || m.index === last) return null
          return (
            <span
              key={m.label}
              className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"
              style={{ left: `${c.x * 100}%`, top: `${c.y * 100}%` }}
            >
              <span className="block size-2 rounded-full bg-card ring-2 ring-current" />
              <span className="absolute right-full bottom-full mr-0.5 mb-0.5 rounded-sm bg-card px-1 text-xs font-medium text-foreground tabular-nums">
                {m.label}
              </span>
            </span>
          )
        })}

        {/* Dots are HTML so they stay round on the stretched plot. */}
        {h === null ? (
          <Dot x={end.x} y={end.y} />
        ) : (
          hover !== null && (
            <>
              <div
                className="absolute top-0 bottom-0 border-l border-current opacity-40 pointer-events-none"
                style={{ left: `${h.x * 100}%` }}
              />
              <Dot x={h.x} y={h.y} />
              <div
                className={`absolute -top-2 -translate-y-full whitespace-nowrap rounded-md bg-popover px-2.5 py-1.5 text-xs text-popover-foreground shadow-md tabular-nums pointer-events-none ${
                  edge === 'left' ? 'left-0' : edge === 'right' ? 'right-0' : '-translate-x-1/2'
                }`}
                style={edge === 'mid' ? { left: `${h.x * 100}%` } : undefined}
              >
                <span className="text-muted-foreground">{monthLabel(points[hover].month)} · </span>
                <span className="font-medium">{props.format(points[hover].value)}</span>
              </div>
            </>
          )
        )}
      </div>
      <p
        className="m-0 flex justify-between gap-2 text-xs text-muted-foreground tabular-nums"
        aria-hidden="true"
      >
        {axis.map((a, i) => (
          <span key={i}>{a}</span>
        ))}
      </p>
    </div>
  )
}

function Dot(props: { x: number; y: number }) {
  return (
    <span
      className="absolute flex size-4 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-current/20 pointer-events-none"
      style={{ left: `${props.x * 100}%`, top: `${props.y * 100}%` }}
    >
      <span className="size-2 rounded-full bg-current ring-2 ring-card" />
    </span>
  )
}
