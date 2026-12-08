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
 * @file TokenData.ts
 * @copyright SKALE Labs 2022-Present
 */

import { DEFAULT_ERC20_DECIMALS } from '../constants'
import { TokenMetadata, ConnectedChainMap } from '../types/metaport'
import { AddressType } from '../types'
import { TokenType } from './TokenType'

export class TokenData {
  // undefined for native tokens that have no contract on this chain (e.g. ETH on mainnet)
  address: AddressType | undefined
  keyname: string
  type: TokenType
  meta: TokenMetadata & { decimals: number }
  connections: ConnectedChainMap
  chain: string

  constructor(
    address: AddressType | undefined,
    type: TokenType,
    tokenKeyname: string,
    metadata: TokenMetadata,
    connections: ConnectedChainMap,
    chain: string,
    decimalsOverride?: number
  ) {
    this.address = address
    this.meta = {
      ...metadata,
      decimals: decimalsOverride ?? metadata.decimals ?? DEFAULT_ERC20_DECIMALS
    }
    this.connections = connections
    this.type = type
    this.keyname = tokenKeyname
    this.chain = chain
  }

  wrapper(destChain: string): AddressType | undefined {
    return this.connections[destChain].wrapper
  }

  isClone(destChain: string): boolean | undefined {
    return this.connections[destChain].clone
  }

  wrapsSFuel(destChain: string): boolean | undefined {
    return this.connections[destChain].wrapsSFuel
  }
}
