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
 * @file Button.tsx
 * @copyright SKALE Labs 2026-Present
 */

import { Button as MuiButton, type ButtonProps } from '@mui/material'
import { cn } from '.'

// hover-tint (theme.css) is the one hover style for every variant and for any bg a caller sets,
// so variants define only their resting colours
const BASE =
  'hover-tint normal-case! font-semibold! tracking-[0.02857em]! shadow-none! disabled:text-foreground/70! transition-all! duration-150! ease-in-out active:scale-97 disabled:active:scale-100'

const VARIANTS = {
  default: 'bg-primary! text-primary-foreground! disabled:bg-primary/15!',
  secondary: 'bg-muted! text-foreground!',
  outline: 'bg-transparent! text-foreground! border! border-border!',
  ghost: 'bg-transparent! text-foreground!',
  destructive: 'bg-destructive! text-white!'
} as const

const SIZES = {
  sm: 'rounded-lg! text-[0.7025rem]! leading-[1.5]! px-[1.5em]! py-[0.5em]!',
  md: 'rounded-lg! text-[0.8025rem]! leading-[2.5]! px-[2em]! py-[0.6em]!',
  lg: 'rounded-lg! text-[0.8025rem]! leading-[1.6]! px-[3.5em]! py-[0.9em]!',
  icon: 'rounded-full! min-w-0! p-2!',
  none: ''
} as const

export type ButtonVariant = keyof typeof VARIANTS
export type ButtonSize = keyof typeof SIZES

export default function Button({
  variant = 'default',
  size = 'md',
  className,
  ...props
}: Omit<ButtonProps, 'variant' | 'size' | 'color'> & {
  variant?: ButtonVariant
  size?: ButtonSize
  href?: string
  target?: string
  rel?: string
}) {
  return (
    <MuiButton
      variant="text"
      disableElevation
      className={cn(BASE, VARIANTS[variant], SIZES[size], className)}
      {...props}
    />
  )
}
