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
 * @file statsData.ts
 * @copyright SKALE Labs 2026-Present
 */

import { type types } from '@/core'

export interface CumulativePoint {
  month: string // YYYY-MM
  value: number
}

type AdditiveKey = 'tx_count_total' | 'gas_fees_total_usd' | 'block_count_total'

const MONTH_KEY = /^\d{4}-\d{2}$/
const FIRST_VALID_YEAR = 2020 // the API also returns a placeholder 1970-01 month

/** The API's real months, oldest first. */
function sortedMonths(stats: types.IStatsMap): string[] {
  return Object.keys(stats.group_by_month ?? {})
    .filter((m) => MONTH_KEY.test(m) && Number(m.slice(0, 4)) >= FIRST_VALID_YEAR)
    .sort()
}

/**
 * Running total of a monthly metric, anchored so the last point equals the all-time total.
 * Only additive metrics (transactions, blocks, gas fees) make sense here; unique wallets do not.
 */
export function cumulativeSeries(stats: types.IStatsMap, key: AdditiveKey): CumulativePoint[] {
  const months = sortedMonths(stats)
  const monthly = months.map((m) => stats.group_by_month[m][key] ?? 0)
  let running = stats.total[key] - monthly.reduce((sum, v) => sum + v, 0)
  return months.map((month, i) => {
    running += monthly[i]
    return { month, value: Math.max(running, 0) }
  })
}

/** Running total over the last `months` months only, starting from zero. */
export function recentSeries(
  stats: types.IStatsMap,
  key: AdditiveKey,
  months: number
): CumulativePoint[] {
  const keys = sortedMonths(stats).slice(-months)
  let running = 0
  return keys.map((month) => {
    running += stats.group_by_month[month][key] ?? 0
    return { month, value: running }
  })
}

export function formatFull(num: number): string {
  return Math.round(num).toLocaleString('en-US')
}

export function formatCompact(num: number, maxDigits: number = 2): string {
  return new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: maxDigits
  }).format(num)
}

export function monthLabel(month: string): string {
  const [y, m] = month.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleString('en-US', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC'
  })
}

export interface Milestone {
  value: number
  index: number // into the series
  month: string
}

/** The first month the running total reached each threshold. */
export function milestones(series: CumulativePoint[], thresholds: number[]): Milestone[] {
  const out: Milestone[] = []
  for (const value of thresholds) {
    const index = series.findIndex((p) => p.value >= value)
    if (index >= 0) out.push({ value, index, month: series[index].month })
  }
  return out
}

/** The transaction milestones worth marking: 500M, then every billion passed. */
export function txThresholds(total: number): number[] {
  const billions = Array.from({ length: Math.floor(total / 1e9) }, (_, i) => (i + 1) * 1e9)
  return [5e8, ...billions]
}
