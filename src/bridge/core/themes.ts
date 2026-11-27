/**
 * @license
 * SKALE Metaport
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Lesser General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Lesser General Public License for more details.
 *
 * You should have received a copy of the GNU Lesser General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
 */

/**
 * @file themes.ts
 * @copyright SKALE Labs 2022-Present
 */

import { types } from '@/core'
import { DEFAULT_MP_Z_INDEX } from './constants'

const defaultThemes = {
  dark: {
    primary: '#29FF94',
    background: '#000000',
    mode: 'dark',
    zIndex: DEFAULT_MP_Z_INDEX
  },
  light: {
    primary: '#173CFF',
    background: '#EFEFEF',
    mode: 'light',
    zIndex: DEFAULT_MP_Z_INDEX
  }
}

// warning: order is important here
const MUI_ELEMENTS = [
  'mobileStepper',
  'fab',
  'speedDial',
  'appBar',
  'drawer',
  'modal',
  'snackbar',
  'tooltip'
]

const INDEX_STEP = 50

function defaultTheme(mode: string): types.mp.ResolvedTheme {
  return mode === 'light' ? defaultThemes.light : defaultThemes.dark
}

export function getWidgetTheme(theme: types.mp.Theme | null | undefined): types.mp.ResolvedTheme {
  if (!theme) return defaultThemes.dark
  if (theme.mode && Object.keys(theme).length === 1) {
    return defaultTheme(theme.mode)
  }
  return {
    ...theme,
    zIndex: theme.zIndex ?? DEFAULT_MP_Z_INDEX,
    background: theme.background ?? defaultTheme(theme.mode).background,
    primary: theme.primary ?? defaultTheme(theme.mode).primary
  }
}

export function getOverlayZIndex(theme: types.mp.Theme): number {
  return (theme.zIndex ?? DEFAULT_MP_Z_INDEX) + (MUI_ELEMENTS.length + 1) * INDEX_STEP
}

export function getMuiZIndex(theme: types.mp.Theme): Record<string, number> {
  const zIndex = theme.zIndex ?? DEFAULT_MP_Z_INDEX
  return Object.fromEntries(MUI_ELEMENTS.map((name, i) => [name, zIndex + (i + 1) * INDEX_STEP]))
}
