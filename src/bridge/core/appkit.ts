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
 * @file appkit.ts
 * @copyright SKALE Labs 2026-Present
 */

import type { AppKit, CreateAppKit, Views } from '@reown/appkit/react'
import type { AppKitNetwork } from '@reown/appkit/networks'
import { WagmiAdapter } from '@reown/appkit-adapter-wagmi'
import { http, type Config } from 'wagmi'
import { mainnet, hoodi, base, baseSepolia } from 'wagmi/chains'

import { types } from '@/core'
import { constructWagmiChain } from './wagmi_network'
import { getOverlayZIndex, getWidgetTheme } from './themes'

const TERMS_URL = 'https://portal.skale.space/other/terms-of-service'

// explicit RPCs for L1s: viem's defaults are not whitelisted in the CSP (vercel.json)
const L1_RPC_URLS: Record<number | string, string> = {
  [mainnet.id]: 'https://ethereum-rpc.publicnode.com',
  [hoodi.id]: 'https://ethereum-hoodi-rpc.publicnode.com',
  [base.id]: 'https://base-rpc.publicnode.com',
  [baseSepolia.id]: 'https://base-sepolia-rpc.publicnode.com'
}

interface Wallet {
  adapter: WagmiAdapter
  options: CreateAppKit
  modal?: Promise<AppKit>
}

// one adapter per config object, so wagmi and the modal always share it (useMemo may run twice)
const wallets = new WeakMap<types.mp.Config, Wallet>()
let current: Wallet | undefined

function buildWallet(config: types.mp.Config): Wallet {
  const theme = getWidgetTheme(config.theme)
  const networks = [
    mainnet,
    hoodi,
    base,
    baseSepolia,
    ...config.chains.map((chain) => constructWagmiChain(config.skaleNetwork, chain))
  ] as [AppKitNetwork, ...AppKitNetwork[]]

  const adapter = new WagmiAdapter({
    networks,
    projectId: config.projectId as string,
    transports: Object.fromEntries(
      networks.map((chain) => [
        chain.id,
        http(L1_RPC_URLS[chain.id] ?? chain.rpcUrls.default.http[0])
      ])
    )
  })

  const origin = window.location.origin
  const options: CreateAppKit = {
    adapters: [adapter],
    networks,
    projectId: config.projectId as string,
    termsConditionsUrl: TERMS_URL,
    themeMode: theme.mode as 'light' | 'dark',
    themeVariables: { '--w3m-z-index': getOverlayZIndex(theme) },
    metadata: {
      name: 'SKALE Portal',
      description: 'The Entry Point to the SKALE Blockchain',
      // WalletConnect Verify requires url to match the serving origin (mainnet, testnet, base...)
      url: origin,
      icons: [`${origin}/favicon.ico`]
    },
    features: {
      analytics: false,
      email: false,
      socials: false,
      swaps: false,
      onramp: false,
      send: false,
      receive: false,
      history: false
    }
  }
  return { adapter, options }
}

function getWallet(config: types.mp.Config): Wallet {
  let wallet = wallets.get(config)
  if (!wallet) {
    wallet = buildWallet(config)
    wallets.set(config, wallet)
  }
  return wallet
}

function loadModal(wallet: Wallet): Promise<AppKit> {
  wallet.modal ??= import('@reown/appkit/react')
    .then(({ createAppKit }) => createAppKit(wallet.options))
    .catch((err: unknown) => {
      wallet.modal = undefined // allow a retry on the next openWallet()
      console.error('Failed to load the wallet modal', err)
      throw err
    })
  return wallet.modal
}

/** Pure for a given config object: safe to call during render. */
export function getWagmiConfig(config: types.mp.Config): Config {
  return getWallet(config).adapter.wagmiConfig
}

/**
 * Creates AppKit eagerly (call from an effect at app start): the adapter only registers the
 * WalletConnect/Coinbase connectors and restores their sessions inside createAppKit.
 */
export function initWallet(config: types.mp.Config): void {
  current = getWallet(config)
  loadModal(current).catch(() => {}) // logged in loadModal; openWallet() retries
}

export function openWallet(view?: Views): Promise<unknown> {
  if (!current) return Promise.reject(new Error('openWallet called before initWallet'))
  return loadModal(current).then((appKit) => appKit.open(view ? { view } : undefined))
}

export function setWalletTheme(themeMode: 'light' | 'dark'): void {
  if (!current) return
  current.options.themeMode = themeMode
  current.modal?.then((appKit) => appKit.setThemeMode(themeMode)).catch(() => {})
}
