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
 * @file SkaleContract.ts
 * @copyright SKALE Labs 2024-Present
 */

import { type Contract } from 'ethers'

export type SkaleContractName =
  | 'delegationController'
  | 'skaleToken'
  | 'allocator'
  | 'distributor'
  | 'validatorService'
  | 'grantsAllocator'
  | 'tokenState'

// grantsAllocator is absent on networks without a grants deployment
export type ISkaleContractsMap = {
  [key in Exclude<SkaleContractName, 'grantsAllocator'>]: Contract
} & { grantsAllocator?: Contract }

export type ContractType = 'delegation' | 'distributor'
