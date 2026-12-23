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
 * @file DisplayStore.ts
 * @copyright SKALE Labs 2023-Present
 */

import { type types } from '@/core'
import { useCollapseStore } from '../store/Store'
import { useMetaportStore } from '../store/MetaportStore'
import { useSFuelStore } from '../store/SFuelStore'

export type DisplayFunctions = {
  showFrom: () => boolean
  showTo: () => boolean
  showSwitch: () => boolean
  showInput: () => boolean
  showStepper: (address: types.AddressType | undefined) => boolean
  showWT: (address: types.AddressType | undefined) => boolean
}

export const useDisplayFunctions = (): DisplayFunctions => {
  const expandedFrom = useCollapseStore((state) => state.expandedFrom)
  const expandedTo = useCollapseStore((state) => state.expandedTo)
  const expandedTokens = useCollapseStore((state) => state.expandedTokens)
  const expandedWT = useCollapseStore((state) => state.expandedWT)

  const token = useMetaportStore((state) => state.token)
  const errorMessage = useMetaportStore((state) => state.errorMessage)

  const hubChainData = useSFuelStore((state) => state.hubChainData)
  const hubOk = (hubChainData && hubChainData.ok) || !hubChainData

  const showFrom = (): boolean => {
    return !expandedTo && !expandedTokens && !errorMessage
  }

  const showTo = (): boolean => {
    return !expandedFrom && !expandedTokens && !errorMessage && !expandedWT
  }

  const showInput = (): boolean => {
    return !expandedFrom && !expandedTo && !errorMessage && !expandedWT
  }

  const showSwitch = (): boolean => {
    return !expandedFrom && !expandedTo && !expandedTokens && !errorMessage && !expandedWT
  }

  const showStepper = (address: types.AddressType | undefined): boolean => {
    return (
      !expandedFrom &&
      !expandedTo &&
      !expandedTokens &&
      !errorMessage &&
      hubOk &&
      !expandedWT &&
      !!address
    )
  }

  const showWT = (address: types.AddressType | undefined): boolean => {
    return !expandedFrom && !expandedTo && !expandedTokens && !errorMessage && !!address && !!token
  }

  return {
    showFrom,
    showTo,
    showInput,
    showSwitch,
    showStepper,
    showWT
  }
}
