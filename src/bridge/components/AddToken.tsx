/**
 * @license
 * SKALE Metaport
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
 * @file AddToken.ts
 * @copyright SKALE Labs 2023-Present
 */

import { useState } from 'react'
import Button from '@/ui/Button'
import { Provider } from 'ethers'
import { useWalletClient, useSwitchChain } from 'wagmi'
import { dc, constants, notify } from '@/core'

import IconButton from '@mui/material/IconButton'

import MetaportCore, { createTokenData } from '../core/metaport'
import { enforceNetwork } from '../core/network'
import { openWallet } from '../core/appkit'
import { ICONS_BASE_URL } from '../core/constants'
import { BadgePlus, Coins } from 'lucide-react'

export default function AddToken(props: {
  token: dc.TokenData
  destChainName: string
  mpc: MetaportCore
  provider: Provider
  iconOnly?: boolean
}) {
  const [loading, setLoading] = useState<boolean>(false)

  const { data: walletClient } = useWalletClient()
  const { switchChainAsync } = useSwitchChain()

  // loads the image the way the wallet will: an <img> request is allowed for any host by the
  // CSP (img-src *) and needs no CORS headers, unlike a fetch to third-party icon hosts
  function isIconAvailable(url: string, timeoutMs = 5000): Promise<boolean> {
    return new Promise((resolve) => {
      const img = new Image()
      const timer = setTimeout(() => resolve(false), timeoutMs)
      const settle = (ok: boolean) => () => {
        clearTimeout(timer)
        resolve(ok)
      }
      img.addEventListener('load', settle(true), { once: true })
      img.addEventListener('error', settle(false), { once: true })
      img.src = url
    })
  }

  // the token's own metadata icon (the one the portal shows), else spothq, whose names are lowercase
  async function getIconUrl(token: dc.TokenData): Promise<string | undefined> {
    const candidates = [
      token.meta.iconUrl,
      `${ICONS_BASE_URL}${token.meta.symbol.toLowerCase()}.png`
    ].filter((url): url is string => !!url)
    for (const url of candidates) {
      if (await isIconAvailable(url)) return url
    }
    return undefined
  }

  async function addToken() {
    if (!walletClient) {
      openWallet()
      return
    }
    setLoading(true)
    const destToken = createTokenData(
      props.token.keyname,
      props.destChainName,
      props.token.type,
      props.mpc.config
    )
    try {
      const { address } = destToken
      if (!address) throw new Error(`No ${props.destChainName} address for token`)
      await enforceNetwork(
        walletClient,
        switchChainAsync,
        props.mpc.config.skaleNetwork,
        props.destChainName
      )
      const wasAdded = await walletClient.watchAsset({
        type: 'ERC20',
        options: {
          address,
          symbol: destToken.meta.symbol.toUpperCase(),
          decimals: destToken.meta.decimals,
          image: await getIconUrl(props.token)
        }
      })
      if (wasAdded) {
        notify.temporarySuccess('Token added to wallet')
      } else {
        notify.permanentError('Token was not added')
      }
    } catch {
      notify.permanentError('Failed to add token')
    } finally {
      setLoading(false)
    }
  }

  if (props.destChainName === constants.MAINNET_CHAIN_NAME && props.token.type === dc.TokenType.eth)
    return

  if (props.iconOnly) {
    return (
      <span>
        <IconButton
          onClick={addToken}
          disabled={loading}
          className="md:hidden! hover-tint text-accent! bg-accent-foreground! disabled:text-foreground/70! disabled:bg-accent-foreground/15! p-2!"
        >
          <BadgePlus size={20} />
        </IconButton>
        <Button
          size="sm"
          onClick={addToken}
          disabled={loading}
          startIcon={<BadgePlus size={15} />}
          className="hidden! md:inline-flex! capitalize! text-xs! px-3.5! py-2.5!"
        >
          {loading ? 'Check wallet' : 'Add token'}
        </Button>
      </span>
    )
  }

  return (
    <Button
      size="md"
      onClick={addToken}
      disabled={loading}
      className="grow mb-2! md:mb-0! w-full! md:w-fit! md:mr-3! capitalize! text-xs! px-6! py-4!"
      startIcon={<Coins size={17} />}
    >
      {loading ? 'Check wallet' : 'Add token'}
    </Button>
  )
}
