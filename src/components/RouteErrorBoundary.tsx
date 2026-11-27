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
 * @file RouteErrorBoundary.tsx
 * @copyright SKALE Labs 2026-Present
 */

import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Logger, type ILogObj } from 'tslog'
import Button from '@/ui/Button'

const log = new Logger<ILogObj>({ name: 'RouteErrorBoundary' })

const RELOAD_KEY = 'portal:chunk-reload-at'
const RELOAD_COOLDOWN_MS = 10_000

/**
 * Reloads the page once when a lazily loaded chunk is gone (usually a tab left open across a
 * deploy). The cooldown stops a reload loop when the chunk is missing for another reason.
 */
export function reloadOnceForStaleChunk(): boolean {
  try {
    const last = Number(sessionStorage.getItem(RELOAD_KEY) ?? 0)
    if (Date.now() - last < RELOAD_COOLDOWN_MS) return false
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()))
  } catch {
    return false // no storage: show the error screen instead of risking a loop
  }
  window.location.reload()
  return true
}

function isChunkLoadError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error)
  return /dynamically imported module|Importing a module script failed|Loading chunk|error loading dynamically/i.test(
    message
  )
}

interface Props {
  children: ReactNode
}

interface State {
  error: unknown
}

/** Keeps a failed page (lazy chunk or render error) from unmounting the whole portal. */
export default class RouteErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: unknown): State {
    return { error }
  }

  componentDidCatch(error: unknown, info: ErrorInfo): void {
    log.error('Page failed to render', error, info.componentStack)
    if (isChunkLoadError(error)) reloadOnceForStaleChunk()
  }

  render() {
    if (this.state.error === null) return this.props.children
    return (
      <div className="fullscreen-msg">
        <div className="flex flex-col items-center gap-4 text-center">
          <h3 className="fullscreen-msg-text font-semibold text-foreground">
            This page failed to load
          </h3>
          <p className="text-sm text-muted-foreground">
            The portal may have been updated. Reload to get the latest version.
          </p>
          <Button onClick={() => window.location.reload()}>Reload page</Button>
        </div>
      </div>
    )
  }
}
