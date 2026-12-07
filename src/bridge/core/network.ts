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
 * @file network.ts
 * @copyright SKALE Labs 2023-Present
 */

import { JsonRpcProvider, Provider } from 'ethers'
import { type types, constants, endpoints, notify } from '@/core'

import { WalletClient } from 'viem'
import { type Connector, type UseSwitchChainReturnType } from 'wagmi'
import {
  mainnet,
  hoodi,
  base,
  baseSepolia,
  arbitrum,
  arbitrumNova,
  polygon,
  optimism,
  avalanche,
  bsc,
  monad,
  gnosis,
  Chain
} from 'wagmi/chains'

import { constructWagmiChain } from './wagmi_network'

export const EXT_PREFIX = 'ext-'

export const EXT_CHAIN_RPC_OVERRIDES: Record<string, string> = {
  polygon: 'https://polygon-bor-rpc.publicnode.com',
  mainnet: 'https://ethereum-rpc.publicnode.com'
}

export function extChainRpcUrl(chainName: string): string {
  const name = getExtChainName(chainName)
  const override = EXT_CHAIN_RPC_OVERRIDES[name]
  if (override) return override
  return EXT_CHAINS[name].rpcUrls.default.http[0]
}

export const EXT_CHAINS: Record<string, Chain> = {
  arbitrum,
  'arbitrum-nova': arbitrumNova,
  polygon,
  'op-mainnet': optimism,
  avalanche,
  bsc,
  monad,
  gnosis,
  mainnet
}

export function isExtChain(chainName: string): boolean {
  return chainName.startsWith(EXT_PREFIX)
}

export function getExtChainName(chainName: string): string {
  return chainName.slice(EXT_PREFIX.length)
}

export function getExtChain(chainName: string): Chain {
  const name = getExtChainName(chainName)
  const chain = EXT_CHAINS[name]
  if (!chain) throw new Error(`Unknown ext chain: ${chainName}`)
  return chain
}

export const NETWORK_MAINNET_CHAINS: { [network in types.SkaleNetwork]: Chain } = {
  mainnet: mainnet,
  testnet: hoodi,
  regression: hoodi,
  legacy: baseSepolia,
  base: base,
  'base-sepolia-testnet': baseSepolia
}

export function isMainnetChainId(
  chainId: number | bigint,
  skaleNetwork: types.SkaleNetwork
): boolean {
  return Number(chainId) === NETWORK_MAINNET_CHAINS[skaleNetwork].id
}

const _chainIdToExtName: Record<number, string> = (() => {
  const map: Record<number, string> = {}
  for (const [key, chain] of Object.entries(EXT_CHAINS)) map[chain.id] = `${EXT_PREFIX}${key}`
  return map
})()

export function chainIdToName(chainId: number, skaleNetwork: types.SkaleNetwork): string {
  if (NETWORK_MAINNET_CHAINS[skaleNetwork].id === chainId) {
    return constants.MAINNET_CHAIN_NAME
  }
  return _chainIdToExtName[chainId] ?? constants.MAINNET_CHAIN_NAME
}

export function mainnetProvider(mainnetEndpoint: string | undefined): Provider {
  return new JsonRpcProvider(mainnetEndpoint)
}

export function sChainProvider(network: types.SkaleNetwork, chainName: string): Provider {
  if (isExtChain(chainName)) {
    return new JsonRpcProvider(extChainRpcUrl(chainName))
  }
  const endpoint = endpoints.get(undefined, network, chainName)
  return new JsonRpcProvider(endpoint)
}

export function targetChain(skaleNetwork: types.SkaleNetwork, chainName: string): Chain {
  if (isExtChain(chainName)) return getExtChain(chainName)
  if (chainName === constants.MAINNET_CHAIN_NAME) return NETWORK_MAINNET_CHAINS[skaleNetwork]
  return constructWagmiChain(skaleNetwork, chainName)
}

type WalletConnectProvider = {
  session?: { namespaces?: Record<string, { chains?: string[]; methods: string[] }> }
}

const UNSUPPORTED_METHOD_CODES = [4200, -32601]

function isUnsupportedChainMethod(error: unknown): boolean {
  for (let e = error; e; e = (e as { cause?: unknown }).cause) {
    if (UNSUPPORTED_METHOD_CODES.includes((e as { code?: number }).code as number)) return true
  }
  return false
}

export async function walletCanUseChain(
  connector: Connector | undefined,
  chainId: number
): Promise<boolean> {
  const provider = (await connector
    ?.getProvider()
    .catch(() => null)) as WalletConnectProvider | null
  const eip155 = provider?.session?.namespaces?.eip155
  if (!eip155) return true
  return (
    eip155.chains?.includes(`eip155:${chainId}`) === true ||
    eip155.methods.includes('wallet_addEthereumChain')
  )
}

const SWITCH_POLL_ATTEMPTS = 20
const SWITCH_POLL_INTERVAL_MS = 250

async function waitForChain(walletClient: WalletClient, chainId: number): Promise<boolean> {
  for (let i = 0; i < SWITCH_POLL_ATTEMPTS; i++) {
    if ((await walletClient.getChainId()) === chainId) return true
    await new Promise((resolve) => setTimeout(resolve, SWITCH_POLL_INTERVAL_MS))
  }
  return false
}

export async function enforceNetwork(
  walletClient: WalletClient,
  switchChain: UseSwitchChainReturnType['switchChainAsync'],
  skaleNetwork: types.SkaleNetwork,
  chainName: string
): Promise<number> {
  const { id } = targetChain(skaleNetwork, chainName)
  if ((await walletClient.getChainId()) === id) return id
  notify.temporaryInfo('Switching network...')
  try {
    await switchChain({ chainId: id })
  } catch (error) {
    if (isUnsupportedChainMethod(error)) {
      throw new Error(
        `Your wallet cannot add ${chainName}. Use a wallet that supports custom networks.`,
        { cause: error }
      )
    }
    throw error
  }
  if (!(await waitForChain(walletClient, id))) {
    throw new Error(
      `Wallet did not switch to ${chainName}. Switch network in your wallet and retry.`
    )
  }
  return id
}
