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
 * @file SFuelStore.ts
 * @copyright SKALE Labs 2023-Present
 */

import { create } from 'zustand'
import { Station, StationData } from '../core/sfuel'

interface SFuelState {
  loading: boolean
  setLoading: (loading: boolean) => void
  mining: boolean
  setMining: (loading: boolean) => void

  fromChainStation: Station | undefined
  setFromChainStation: (station: Station | undefined) => void

  toChainStation: Station | undefined
  setToChainStation: (station: Station | undefined) => void

  hubChainStation: Station | undefined
  setHubChainStation: (station: Station | undefined) => void

  fromChainData: StationData | undefined
  setFromChainData: (data: StationData | undefined) => void

  toChainData: StationData | undefined
  setToChainData: (data: StationData | undefined) => void

  hubChainData: StationData | undefined
  setHubChainData: (data: StationData | undefined) => void
}

export const useSFuelStore = create<SFuelState>()((set) => ({
  loading: true,
  setLoading: (loading: boolean) => set(() => ({ loading: loading })),
  mining: false,
  setMining: (mining: boolean) => set(() => ({ mining: mining })),

  fromChainStation: undefined,
  setFromChainStation: (station: Station | undefined) => set({ fromChainStation: station }),

  toChainStation: undefined,
  setToChainStation: (station: Station | undefined) => set({ toChainStation: station }),

  hubChainStation: undefined,
  setHubChainStation: (station: Station | undefined) => set({ hubChainStation: station }),

  fromChainData: undefined,
  setFromChainData: (data: StationData | undefined) => set({ fromChainData: data }),

  toChainData: undefined,
  setToChainData: (data: StationData | undefined) => set({ toChainData: data }),

  hubChainData: undefined,
  setHubChainData: (data: StationData | undefined) => set({ hubChainData: data })
}))
