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
 * @file StatCard.tsx
 * @copyright SKALE Labs 2026-Present
 */

import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

/** One hue per subject on the page: transactions teal, people pink, money amber, blocks sky. */
export type StatTone = 'teal' | 'pink' | 'amber' | 'sky'

const TONE_TILE: Record<StatTone, string> = {
  teal: 'bg-teal-500/15 text-teal-700 dark:text-teal-300',
  pink: 'bg-pink-500/15 text-pink-700 dark:text-pink-300',
  amber: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  sky: 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
}

export const TONE_SERIES: Record<StatTone, string> = {
  teal: 'text-teal-600 dark:text-teal-400',
  pink: 'text-pink-600 dark:text-pink-400',
  amber: 'text-amber-600 dark:text-amber-400',
  sky: 'text-sky-600 dark:text-sky-400'
}

function IconTile(props: { icon: LucideIcon; tone: StatTone }) {
  const Icon = props.icon
  return (
    <span
      aria-hidden="true"
      className={`inline-flex size-6 shrink-0 items-center justify-center rounded-md ${TONE_TILE[props.tone]}`}
    >
      <Icon size={14} strokeWidth={2.25} />
    </span>
  )
}

/** One card on the stats page: an icon tile and title, one figure (value, unit, sub line), then an optional body. */
/** The plain card surface the stats page is built from. */
export function StatSurface(props: { children: ReactNode }) {
  return (
    <div className="flex h-full min-w-0 flex-col gap-3 rounded-2xl bg-card p-5">
      {props.children}
    </div>
  )
}

export default function StatCard(props: {
  icon: LucideIcon
  tone: StatTone
  title: string
  value?: ReactNode
  unit?: string
  sub?: string
  children?: ReactNode
}) {
  return (
    <StatSurface>
      <div className="flex h-6 min-w-0 items-center gap-2 text-sm text-muted-foreground whitespace-nowrap">
        <IconTile icon={props.icon} tone={props.tone} />
        <h3 className="m-0 min-w-0 truncate text-sm font-medium">{props.title}</h3>
      </div>

      {props.value !== undefined && (
        <div className="flex min-w-0 flex-col gap-1">
          <p className="m-0 flex min-w-0 items-baseline gap-1.5 overflow-hidden whitespace-nowrap">
            <span className="shrink-0 text-3xl font-medium tracking-tight text-foreground tabular-nums">
              {props.value}
            </span>
            {props.unit && (
              <span className="min-w-0 truncate text-sm text-muted-foreground">{props.unit}</span>
            )}
          </p>
          {props.sub && <p className="m-0 text-sm text-muted-foreground">{props.sub}</p>}
        </div>
      )}

      {props.children}
    </StatSurface>
  )
}

/** Label-left, value-right rows under a chart, divided by hairlines. */
export function StatRows(props: { rows: { label: string; value: string }[] }) {
  return (
    <ul className="m-0 p-0 list-none divide-y divide-border">
      {props.rows.map((r) => (
        <li key={r.label} className="flex items-center justify-between gap-4 py-2.5 text-sm">
          <span className="text-muted-foreground">{r.label}</span>
          <span className="shrink-0 whitespace-nowrap font-medium text-foreground tabular-nums">
            {r.value}
          </span>
        </li>
      ))}
    </ul>
  )
}
