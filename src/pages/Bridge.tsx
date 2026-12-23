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
 * @file Bridge.tsx
 * @copyright SKALE Labs 2023-Present
 */

import { useEffect, useRef, useState } from 'react'
import Button from '@/ui/Button'
import { useSearchParams, Link } from 'react-router-dom'

import { useAccount } from 'wagmi'
import {
  useMetaportStore,
  useMpc,
  SkPaper,
  TransactionData,
  History,
  walletCanUseChain,
  targetChain
} from '@/bridge'
import { type types, dc, networks, metadata } from '@/core'

import { Container, Stack } from '@mui/material'

import BridgeBody from '../components/BridgeBody'
import Headline from '../components/Headline'

import { META_TAGS } from '@/lib/meta'
import { NETWORKS } from '@/lib/constants'
import BridgeMenu from '../components/BridgeMenu'
import Message from '../components/Message'
import { CircleCheckBig, HistoryIcon, TriangleAlert } from 'lucide-react'

interface TokenParams {
  keyname: string | null
  type: dc.TokenType | null
}

function getEmptyTokenParams(): TokenParams {
  return { keyname: null, type: null }
}

export default function Bridge(props: { chainsMeta: types.ChainsMetadataMap }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const [tokenParams, setTokenParams] = useState<TokenParams>(getEmptyTokenParams())
  const appliedTokenParams = useRef<TokenParams | null>(null)

  const mpc = useMpc()

  const {
    chainName1,
    chainName2,
    setChainName1,
    setChainName2,
    appName1,
    appName2,
    setAppName1,
    setAppName2,
    token,
    tokens,
    setToken,
    transactionsHistory,
    transfersHistory,
    addressChanged
  } = useMetaportStore((state) => state)

  const { address, connector } = useAccount()
  const [unsupportedChain, setUnsupportedChain] = useState<string | null>(null)

  function validChainName(chainName: string | null): boolean {
    if (!chainName) return false
    return mpc.config.chains.includes(chainName)
  }

  function validAppName(chainName: string | null, appName: string | null): boolean {
    if (!chainName || !appName) return false
    const apps = props.chainsMeta?.[chainName]?.apps
    return !!apps?.[appName]
  }

  function validKeyname(keyname: string, type: string, from: string, to: string): boolean {
    return !!mpc.config.connections[from]?.[type]?.[keyname]?.chains?.[to]
  }

  function updateSearchParams() {
    const params: any = {
      from: chainName1,
      to: chainName2,
      token: token?.keyname,
      type: token?.type
    }
    if (appName1) params['from-app'] = appName1
    if (appName2) params['to-app'] = appName2
    setSearchParams(params)
  }

  useEffect(() => {
    updateSearchParams()
  }, [chainName1, chainName2, appName1, appName2, token])

  useEffect(() => {
    addressChanged()
  }, [address])

  useEffect(() => {
    let active = true
    const unusable = async () => {
      if (!connector) return null
      for (const chainName of [chainName1, chainName2].filter(Boolean)) {
        const { id } = targetChain(mpc.config.skaleNetwork, chainName)
        if (!(await walletCanUseChain(connector, id))) return chainName
      }
      return null
    }
    unusable()
      .catch(() => null)
      .then((chainName) => active && setUnsupportedChain(chainName))
    return () => {
      active = false
    }
  }, [connector, chainName1, chainName2])

  useEffect(() => {
    initBridge()
  }, [])

  async function initBridge() {
    if (chainName1 && chainName2 && token) return
    const from = searchParams.get('from')
    const to = searchParams.get('to')
    const fromApp = searchParams.get('from-app')
    const toApp = searchParams.get('to-app')
    const keyname = searchParams.get('token')
    const type = searchParams.get('type')

    const chain1 = validChainName(from) ? from! : mpc.config.chains[0]
    const chain2 = validChainName(to) ? to! : mpc.config.chains[1]

    await setChainName1(chain1)
    await setChainName2(chain2)
    setAppName1(validAppName(from, fromApp) ? fromApp! : undefined!)
    setAppName2(validAppName(to, toApp) ? toApp! : undefined!)

    if (keyname && type && validKeyname(keyname, type, chain1, chain2))
      setTokenParams({ keyname, type: type as dc.TokenType })
  }

  useEffect(() => {
    if (
      tokens &&
      appliedTokenParams.current !== tokenParams &&
      tokenParams.type != null &&
      tokenParams.keyname &&
      tokens[tokenParams.type] &&
      tokens[tokenParams.type][tokenParams.keyname] &&
      validKeyname(tokenParams.keyname, tokenParams.type, chainName1, chainName2)
    ) {
      setToken(tokens[tokenParams.type][tokenParams.keyname])
      appliedTokenParams.current = tokenParams
      return
    }

    if (tokens && !token) {
      if (tokens.erc20 && Object.values(tokens.erc20)[0]) {
        setToken(Object.values(tokens.erc20)[0])
        return
      }
      if (tokens.eth && tokens.eth.eth) {
        setToken(tokens.eth.eth)
      }
    }
  }, [tokenParams, tokens])

  return (
    <Container maxWidth="sm">
      <>
        <title>{META_TAGS.bridge.title}</title>
        <meta name="description" content={META_TAGS.bridge.description} />
        <meta property="og:title" content={META_TAGS.bridge.title} />
        <meta property="og:description" content={META_TAGS.bridge.description} />
      </>
      <Stack spacing={0}>
        <div className="flex items-center">
          <div className="grow">
            <h2 className="m-0 text-xl font-bold text-foreground">Bridge</h2>
            {networks.hasFeatureInAny(NETWORKS, 'sfuel') && (
              <p className="text-xs text-secondary-foreground font-semibold">
                Zero Gas Fees between SKALE Chains
              </p>
            )}
            {!networks.hasFeatureInAny(NETWORKS, 'sfuel') && (
              <p className="text-xs text-secondary-foreground font-semibold">
                Fast transfers via native SKALE Bridge.
              </p>
            )}
          </div>
          <div>
            <BridgeMenu />
          </div>
        </div>

        {unsupportedChain && (
          <Message
            className="mt-3.5"
            type="warning"
            closable={false}
            icon={<TriangleAlert size={17} />}
            text="Your wallet does not support this network"
            textLong={`This wallet cannot add ${metadata.getAlias(mpc.config.skaleNetwork, props.chainsMeta, unsupportedChain)}, so the bridge cannot be used with it. Reconnect with a wallet that supports custom networks.`}
          />
        )}

        <div className="mt-3.5">
          <BridgeBody chainsMeta={props.chainsMeta} />
          {address && transfersHistory && transfersHistory.length > 0 && (
            <div className="max-md:hidden mt-5">
              <div className="flex items-center mb-2.5 mt-5 pt-5">
                <Headline text="Past Transfers" icon={<HistoryIcon size={17} />} size="small" />
                <Link to="/bridge/history">
                  <Button variant="secondary" size="sm" className="bg-card!">
                    See all
                  </Button>
                </Link>
              </div>
              <History
                limit={2}
                summaryOnly
                hideCurrent
                className="gap-2.5"
                itemClassName="mb-0!"
              />
            </div>
          )}
          {transactionsHistory.length !== 0 ? (
            <div>
              <div className="flex items-center mb-2.5 mt-5 pt-5">
                <Headline
                  text="Completed Transactions"
                  icon={<CircleCheckBig size={17} />}
                  size="small"
                />
              </div>
              <SkPaper gray className="space-y-2">
                {transactionsHistory.map((transactionData: types.mp.TransactionHistory) => (
                  <TransactionData
                    key={transactionData.transactionHash}
                    transactionData={transactionData}
                    config={mpc.config}
                  />
                ))}
              </SkPaper>
            </div>
          ) : null}
        </div>
      </Stack>
    </Container>
  )
}
