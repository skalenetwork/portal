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
 * @file CountUp.tsx
 * @copyright SKALE Labs 2026-Present
 */

import { useEffect, useRef, useState } from 'react'
import { formatFull } from './statsData'

const DURATION_MS = 1400

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

/** Animates from the previously shown value (0 on first render) to `value`. */
export default function CountUp(props: {
  value: number
  format?: (n: number) => string
  className?: string
}) {
  const format = props.format ?? formatFull
  const [shown, setShown] = useState<number>(prefersReducedMotion() ? props.value : 0)
  const shownRef = useRef(shown)

  useEffect(() => {
    const from = shownRef.current
    const to = props.value
    if (from === to) return
    if (prefersReducedMotion()) {
      shownRef.current = to
      return
    }
    let frame = 0
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min((now - start) / DURATION_MS, 1)
      const eased = 1 - Math.pow(1 - t, 3)
      const next = from + (to - from) * eased
      shownRef.current = next
      setShown(next)
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [props.value])

  return (
    <span className={`tabular-nums ${props.className ?? ''}`} aria-label={format(props.value)}>
      {format(prefersReducedMotion() ? props.value : shown)}
    </span>
  )
}
