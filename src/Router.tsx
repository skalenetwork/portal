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
 * @file Router.tsx
 * @copyright SKALE Labs 2024-Present
 */

import './App.scss'

import { useState, useEffect, lazy, Suspense } from 'react'

import { useLocation, Routes, Route, Navigate, useSearchParams } from 'react-router-dom'

import { CircularProgress } from '@mui/material'

import { isAddress } from 'ethers'
import { useAccount, useSwitchChain, useWalletClient } from 'wagmi'
import { useMetaportStore, useMpc, walletClientToSigner, enforceNetwork } from '@/bridge'

import { type types, metadata, constants, networks } from '@/core'

import TermsModal from './components/TermsModal'

const Bridge = lazy(() => import('./pages/Bridge'))
const Faq = lazy(() => import('./pages/Faq'))
const Terms = lazy(() => import('./pages/Terms'))
const Chains = lazy(() => import('./pages/Chains'))
const Chain = lazy(() => import('./pages/Chain'))
const Stats = lazy(() => import('./pages/Stats'))
const Ecosystem = lazy(() => import('./pages/Ecosystem'))
const App = lazy(() => import('./pages/App'))
const History = lazy(() => import('./pages/History'))
const Portfolio = lazy(() => import('./pages/Portfolio'))
const Admin = lazy(() => import('./pages/Admin'))
const Start = lazy(() => import('./pages/Home'))
const Staking = lazy(() => import('./pages/Staking'))
const StakeValidator = lazy(() => import('./pages/StakeValidator'))
const StakeAmount = lazy(() => import('./pages/StakeAmount'))
const Validators = lazy(() => import('./pages/Validators'))
const Validator = lazy(() => import('./pages/Validator'))
const Changelog = lazy(() => import('./pages/Changelog'))
const Credits = lazy(() => import('./pages/Credits'))
const CreditsAdmin = lazy(() => import('./pages/CreditsAdmin'))
const BridgeBalance = lazy(() => import('./pages/BridgeBalance'))

import MetricsWarning from './components/MetricsWarning'
import ScrollToTop from './components/ScrollToTop'
import RouteErrorBoundary from './components/RouteErrorBoundary'
import useScrollPosition from './useScrollPosition'
import { getHistoryFromStorage, setHistoryToStorage } from '@/lib/transferHistory'
import { BRIDGE_PAGES, NETWORKS, STAKING_PAGES } from '@/lib/constants'
import { getValidators } from '@/lib/delegation/validators'
import { getStakingInfoMap } from '@/lib/delegation/staking'

export default function Router(props: {
  loadData: () => Promise<void>
  customAddress?: types.AddressType
  setCustomAddress: (address: types.AddressType | undefined) => void
  schains: types.ISChain[]
  stats: types.IStats | null
  metrics: types.IMetrics | null
  validator: types.st.IValidator | null | undefined
  validatorDelegations: types.st.IDelegation[] | null
  sc: types.st.ISkaleContractsMap | null
  loadValidator: () => Promise<void>
}) {
  const location = useLocation()
  const bridgeEnabled = networks.hasFeatureInAny(NETWORKS, 'bridge')
  const currentUrl = `${window.location.origin}${location.pathname}${location.search}`

  const [chainsMeta, setChainsMeta] = useState<types.ChainsMetadataMap | null>(null)
  const [termsAccepted, setTermsAccepted] = useState<boolean>(false)
  const [stakingTermsAccepted, setStakingTermsAccepted] = useState<boolean>(false)

  const [validators, setValidators] = useState<types.st.IValidator[]>([])
  const [si, setSi] = useState<types.st.StakingInfoMap>({ 0: null, 1: null, 2: null })

  const mpc = useMpc()
  const transfersHistory = useMetaportStore((state) => state.transfersHistory)
  const setTransfersHistory = useMetaportStore((state) => state.setTransfersHistory)
  const [searchParams, _] = useSearchParams()

  const { address } = useAccount()
  const { data: walletClient } = useWalletClient()
  const { switchChainAsync } = useSwitchChain()

  useEffect(() => {
    setTransfersHistory(getHistoryFromStorage(mpc.config.skaleNetwork))
    loadMetadata()
  }, [])

  useEffect(() => {
    const customAddress = searchParams.get('_customAddress')
    props.setCustomAddress(
      customAddress && isAddress(customAddress) ? (customAddress as types.AddressType) : undefined
    )
  }, [location])

  useEffect(() => {
    if (transfersHistory.length !== 0) {
      setHistoryToStorage(transfersHistory, mpc.config.skaleNetwork)
    }
  }, [transfersHistory])

  useScrollPosition()

  async function getMainnetSigner() {
    // _customAddress is a read-only preview: refuse to sign anything while it is set,
    // so a crafted link can never make the wallet act on another address's data.
    if (props.customAddress !== undefined) {
      throw new Error('Transactions are disabled in preview mode')
    }
    await enforceNetwork(
      walletClient!,
      switchChainAsync!,
      mpc.config.skaleNetwork,
      constants.MAINNET_CHAIN_NAME
    )
    return walletClientToSigner(walletClient!)
  }

  async function loadMetadata() {
    setChainsMeta(await metadata.loadMeta(mpc.config.skaleNetwork))
  }

  async function loadValidators() {
    if (!props.sc) return
    const validatorsData = await getValidators(props.sc.validatorService)
    setValidators(validatorsData)
  }

  async function loadStakingInfo() {
    if (!props.sc) return
    setSi(await getStakingInfoMap(props.sc, props.customAddress ?? address))
  }

  function isToSPage(pages: any): boolean {
    return pages.some(
      (pathname: string) => location.pathname === pathname || location.pathname.includes(pathname)
    )
  }

  if (bridgeEnabled && !termsAccepted && isToSPage(BRIDGE_PAGES)) {
    return (
      <TermsModal
        mpc={mpc}
        termsAccepted={termsAccepted}
        setTermsAccepted={setTermsAccepted}
        type="bridge"
      />
    )
  }

  if (!stakingTermsAccepted && isToSPage(STAKING_PAGES)) {
    return (
      <TermsModal
        mpc={mpc}
        termsAccepted={stakingTermsAccepted}
        setTermsAccepted={setStakingTermsAccepted}
        type="staking"
      />
    )
  }

  if (!chainsMeta)
    return (
      <div className="fullscreen-msg">
        <div className="flex">
          <div className="flex items-center mr-5">
            <CircularProgress className="fullscreen-spin text-foreground" />
          </div>
          <div className="flex items-center">
            <h3 className="fullscreen-msg-text text-foreground! font-semibold">
              Loading SKALE Chains
            </h3>
          </div>
        </div>
      </div>
    )

  return (
    <div className="mb-0 sm:mb-[55px]">
      <meta property="og:url" content={currentUrl} />
      <MetricsWarning metrics={props.metrics} />
      <ScrollToTop />
      <RouteErrorBoundary key={location.pathname}>
        <Suspense
          fallback={
            <div className="fullscreen-msg">
              <div className="flex items-center justify-center">
                <CircularProgress className="fullscreen-spin text-foreground" />
              </div>
            </div>
          }
        >
          <Routes>
            <Route
              index
              element={
                <Start
                  skaleNetwork={mpc.config.skaleNetwork}
                  chainsMeta={chainsMeta}
                  metrics={props.metrics}
                  loadData={props.loadData}
                />
              }
            />
            {bridgeEnabled ? (
              <Route path="bridge">
                <Route index element={<Bridge chainsMeta={chainsMeta} />} />
                <Route path="history" element={<History />} />
                <Route path="balance" element={<BridgeBalance />} />
              </Route>
            ) : (
              <Route path="bridge/*" element={<Navigate to="/" replace />} />
            )}
            <Route path="portfolio" element={<Portfolio mpc={mpc} />} />
            <Route
              path="chains"
              element={
                <Chains
                  chainsMeta={chainsMeta}
                  loadData={props.loadData}
                  schains={props.schains}
                  metrics={props.metrics}
                  mpc={mpc}
                />
              }
            />
            <Route path="chains">
              <Route
                path=":name"
                element={
                  <Chain
                    loadData={props.loadData}
                    schains={props.schains}
                    stats={props.stats}
                    metrics={props.metrics}
                    mpc={mpc}
                    chainsMeta={chainsMeta}
                  />
                }
              />
            </Route>
            <Route
              path="/epicgames"
              element={<Navigate to="/ecosystem?categories=gaming_epic-games-store" replace />}
            />
            <Route
              path="ecosystem"
              element={
                <Ecosystem
                  mpc={mpc}
                  chainsMeta={chainsMeta}
                  metrics={props.metrics}
                  loadData={props.loadData}
                />
              }
            />
            <Route path="ecosystem">
              <Route
                path=":chain/:app"
                element={
                  <App
                    chainsMeta={chainsMeta}
                    mpc={mpc}
                    metrics={props.metrics}
                    loadData={props.loadData}
                  />
                }
              />
            </Route>
            <Route
              path="onramp"
              element={<Navigate to={bridgeEnabled ? '/bridge' : '/'} replace />}
            />
            <Route
              path="credits"
              element={
                <Credits
                  mpc={mpc}
                  address={address}
                  loadData={props.loadData}
                  schains={props.schains}
                  chainsMeta={chainsMeta}
                />
              }
            />
            <Route
              path="credits/admin"
              element={
                <CreditsAdmin
                  mpc={mpc}
                  address={address}
                  loadData={props.loadData}
                  schains={props.schains}
                  chainsMeta={chainsMeta}
                />
              }
            />
            <Route
              path="stats"
              element={<Stats mpc={mpc} stats={props.stats} loadData={props.loadData} />}
            />
            <Route path="other">
              <Route path="faq" element={<Faq />} />
              <Route path="terms-of-service" element={<Terms />} />
              <Route path="changelog" element={<Changelog />} />
            </Route>
            <Route path="chains/admin">
              <Route path=":name" element={<Admin chainsMeta={chainsMeta} mpc={mpc} />} />
            </Route>

            <Route
              path="staking"
              element={
                <Staking
                  mpc={mpc}
                  validators={validators}
                  loadValidators={loadValidators}
                  loadStakingInfo={loadStakingInfo}
                  sc={props.sc}
                  si={si}
                  address={props.customAddress ?? address}
                  customAddress={props.customAddress}
                  getMainnetSigner={getMainnetSigner}
                />
              }
            />
            <Route
              path="validators"
              element={
                <Validators
                  mpc={mpc}
                  validators={validators}
                  loadValidators={loadValidators}
                  sc={props.sc}
                  validatorDelegations={props.validatorDelegations}
                />
              }
            />
            <Route
              path="validator"
              element={
                <Validator
                  mpc={mpc}
                  address={address}
                  customAddress={props.customAddress}
                  loadValidator={props.loadValidator}
                  sc={props.sc}
                  validator={props.validator}
                  delegations={props.validatorDelegations}
                  getMainnetSigner={getMainnetSigner}
                  chainsMeta={chainsMeta}
                />
              }
            />
            <Route path="staking">
              <Route
                path="new/:delType/:id"
                element={
                  <StakeAmount
                    mpc={mpc}
                    validators={validators}
                    loadValidators={loadValidators}
                    loadStakingInfo={loadStakingInfo}
                    sc={props.sc}
                    si={si}
                    address={address}
                    getMainnetSigner={getMainnetSigner}
                  />
                }
              />
              <Route
                path="new"
                element={
                  <StakeValidator
                    mpc={mpc}
                    validators={validators}
                    loadValidators={loadValidators}
                    loadStakingInfo={loadStakingInfo}
                    sc={props.sc}
                    si={si}
                  />
                }
              />
            </Route>
          </Routes>
        </Suspense>
      </RouteErrorBoundary>
    </div>
  )
}
