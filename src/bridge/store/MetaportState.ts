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
 * @file IMetaportState.ts
 * @copyright SKALE Labs 2023-Present
 */

import { Contract } from 'ethers'
import { WalletClient } from 'viem'
import { dc, types } from '@/core'

import MetaportCore from '../core/metaport'
import { type SetAmountErrorMessage, type SwitchChain } from '../core/actions/action'
import { MainnetChain, SChain } from '../core/contracts'
import { type QuoteIntentResponse } from '../core/trails'
import { type MesonQuote, type MesonSwapStatus } from '../core/meson'

export interface MetaportState {
  ima1: MainnetChain | SChain | null
  setIma1: (ima: MainnetChain | SChain) => void

  ima2: MainnetChain | SChain | null
  setIma2: (ima: MainnetChain | SChain) => void

  _imaCache: Record<string, MainnetChain | SChain>

  mpc: MetaportCore | null
  setMpc: (mpc: MetaportCore) => void

  amount: string
  setAmount: (amount: string, address: types.AddressType | undefined) => void

  tokenId: number
  setTokenId: (tokenId: number) => void

  execute: (
    address: types.AddressType,
    switchChain: SwitchChain,
    walletClient: WalletClient
  ) => void

  unwrapAll: (
    address: types.AddressType,
    switchChain: SwitchChain,
    walletClient: WalletClient,
    tokens: types.mp.TokenDataMap
  ) => void

  check: (
    amount: string,
    address: types.AddressType | undefined,
    options?: { silent?: boolean }
  ) => void

  currentStep: number
  setCurrentStep: (currentStep: number) => void

  stepsMetadata: dc.StepMetadata[]
  setStepsMetadata: (steps: dc.StepMetadata[]) => void

  chainName1: string
  chainName2: string

  setChainName1: (name: string, customToken?: dc.TokenData) => void
  setChainName2: (name: string, customToken?: dc.TokenData) => void
  swapChains: () => Promise<void>

  addressChanged: () => void

  appName1: string | null
  appName2: string | null

  setAppName1: (name: string | null) => void
  setAppName2: (name: string | null) => void

  destChains: string[]

  tokens: types.mp.TokenDataTypesMap

  token: dc.TokenData | null
  setToken: (token: dc.TokenData | null) => void

  tokenContracts: types.mp.TokenContractsMap
  tokenBalances: types.mp.TokenBalancesMap
  updateTokenBalances: (address: types.AddressType | undefined) => Promise<void>

  wrappedTokens: types.mp.TokenDataTypesMap
  wrappedTokenContracts: types.mp.TokenContractsMap
  wrappedTokenBalances: types.mp.TokenBalancesMap
  updateWrappedTokenBalances: (address: types.AddressType | undefined) => Promise<void>

  destTokenContract: Contract | null
  destTokenBalance: bigint | null
  updateDestTokenBalance: (address: types.AddressType | undefined) => Promise<void>

  amountErrorMessage: string | null
  setAmountErrorMessage: SetAmountErrorMessage

  errorMessage: dc.ErrorMessage | null
  setErrorMessage: (errorMessage: dc.ErrorMessage | null) => void

  loading: boolean
  setLoading: (loading: boolean) => void

  transferInProgress: boolean
  setTransferInProgress: (loading: boolean) => void

  btnText: string | null
  setBtnText: (btnText: string) => void

  transactionsHistory: types.mp.TransactionHistory[]
  setTransactionsHistory: (transactionsHistory: types.mp.TransactionHistory[]) => void
  addTransaction: (transaction: types.mp.TransactionHistory) => void
  clearTransactionsHistory: () => void

  transfersHistory: types.mp.TransferHistory[]
  setTransfersHistory: (transfersHistory: types.mp.TransferHistory[]) => void

  trailsQuote: QuoteIntentResponse | null
  trailsQuoteError: string | null
  trailsIntentId: string | null
  trailsTrackerReady: boolean
  trailsImaCompleted: boolean

  mesonQuote: MesonQuote | null
  mesonQuoteError: string | null
  mesonSwapId: string | null
  mesonTrackerReady: boolean
  mesonSwapStatus: MesonSwapStatus | null

  cpData: types.mp.CommunityPoolData
  setCpData: (cpData: types.mp.CommunityPoolData) => void
  updateCPData: (address: string, chainName1: string, chainName2: string) => void
  _cpMainnet: MainnetChain | null
  _cpSChain: SChain | null
  _cpChainName: string | null

  errorMessageClosedFallback: () => void
  startOver: () => void
}
