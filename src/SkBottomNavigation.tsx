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
 * @file SkBottomNavigation.tsx
 * @copyright SKALE Labs 2024-Present
 */

import { useLocation, useNavigate } from 'react-router-dom'

import Button from '@mui/material/Button'
import { Home, ArrowLeftRight, PieChart, BadgeDollarSign, Network, LayoutGrid } from 'lucide-react'
import { networks, types } from '@/core'
import { NETWORKS } from '@/lib/constants'

function activeIndex(pathname: string): number {
  if (pathname === '/credits' || pathname === '/credits/admin') return 5
  if (pathname.includes('/ecosystem') || pathname.includes('/app/')) return 4
  if (pathname.includes('/staking')) return 3
  if (pathname.includes('/chains') || pathname.includes('/admin')) return 2
  if (pathname === '/bridge' || pathname.includes('/transfer')) return 1
  if (pathname === '/') return 0
  return 500
}

export default function SkBottomNavigation() {
  const navigate = useNavigate()
  const location = useLocation()
  const value = activeIndex(location.pathname)

  const items = [
    {
      label: 'Home',
      path: '/',
      index: 0,
      Icon: Home,
      featureKey: null as types.NetworkFeature | null
    },
    {
      label: 'Bridge',
      path: '/bridge',
      index: 1,
      Icon: ArrowLeftRight,
      featureKey: 'bridge' as types.NetworkFeature
    },
    {
      label: 'Chains',
      path: '/chains',
      index: 2,
      Icon: Network,
      featureKey: 'chains' as types.NetworkFeature
    },
    {
      label: 'Staking',
      path: '/staking',
      index: 3,
      Icon: PieChart,
      featureKey: 'staking' as types.NetworkFeature
    },
    {
      label: 'Apps',
      path: '/ecosystem',
      index: 4,
      Icon: LayoutGrid,
      featureKey: 'ecosystem' as types.NetworkFeature
    },
    {
      label: 'Credits',
      path: '/credits',
      index: 5,
      Icon: BadgeDollarSign,
      featureKey: 'credits' as types.NetworkFeature
    }
  ] as const

  const visibleItems = items.filter((item) => {
    if (!item.featureKey) return true
    return networks.hasFeatureInAny(NETWORKS, item.featureKey)
  })

  return (
    <div className="br__bottomNav sm:hidden block">
      <nav className="bg-card/60! backdrop-blur-xs m-4 mb-1 border! border-foreground/10! rounded-full py-1! px-1!">
        <ul className="flex items-center justify-between">
          {visibleItems.map((item) => {
            const isActive = value === item.index
            const Icon = item.Icon
            return (
              <li key={item.label} className="flex-0 flex grow justify-center">
                <Button
                  className={`min-w-0 flex flex-col items-center gap-0 w-full text-[10px]! capitalize! font-medium shadow-none px-4! rounded-full! ${
                    isActive
                      ? 'text-foreground! bg-accent-foreground/10!'
                      : 'text-muted-foreground/80!'
                  }`}
                  onClick={() => navigate(item.path)}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Button>
              </li>
            )
          })}
        </ul>
      </nav>
    </div>
  )
}
