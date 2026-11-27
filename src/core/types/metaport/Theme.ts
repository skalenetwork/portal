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
 * @file Theme.ts
 * @copyright SKALE Labs 2022-Present
 */

export type PaletteMode = 'light' | 'dark'

export interface Theme {
  mode: PaletteMode | string
  primary?: string
  background?: string
  zIndex?: number
  vibrant?: boolean
}

/** Theme with all defaults applied, as returned by getWidgetTheme. */
export type ResolvedTheme = Theme & Required<Pick<Theme, 'primary' | 'background' | 'zIndex'>>
