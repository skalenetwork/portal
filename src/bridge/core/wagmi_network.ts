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
 * @file wagmi_network.ts
 * @copyright SKALE Labs 2023-Present
 */

import { Chain } from 'wagmi/chains'
import { types, metadata, endpoints, networks } from '@/core'

import { getExplorerUrl } from './explorer'
import { CHAINS_META } from './metadata'
import { isExtChain, getExtChain, extChainRpcUrl } from './network'

export function constructWagmiChain(network: types.SkaleNetwork, chainName: string): Chain {
  if (isExtChain(chainName)) {
    const chain = getExtChain(chainName)
    const rpcUrl = extChainRpcUrl(chainName)
    return { ...chain, rpcUrls: { default: { http: [rpcUrl] } } } as Chain
  }
  const endpointHttp = endpoints.schain(network, chainName)
  const endpointWs = endpoints.schain(network, chainName, 'ws')
  const chainsMeta = CHAINS_META[network]
  const explorerUrl = getExplorerUrl(chainsMeta[chainName], network, chainName)
  const name = metadata.getAlias(network, chainsMeta, chainName)
  const chainId = networks.schainChainId(chainName)
  return {
    id: chainId,
    name: name,
    nativeCurrency: {
      decimals: 18,
      name: networks.NATIVE_TOKEN_SYMBOLS[network],
      symbol: networks.NATIVE_TOKEN_SYMBOLS[network]
    },
    rpcUrls: {
      public: { http: [endpointHttp], webSocket: [endpointWs] },
      default: { http: [endpointHttp], webSocket: [endpointWs] }
    },
    ...(explorerUrl && {
      blockExplorers: {
        etherscan: { name: 'SKALE Explorer', url: explorerUrl },
        default: { name: 'SKALE Explorer', url: explorerUrl }
      }
    }),
    contracts: {}
  } as const satisfies Chain
}
