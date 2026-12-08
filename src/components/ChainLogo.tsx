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
 * @file ChainLogo.tsx
 * @copyright SKALE Labs 2022-Present
 */

import { useEffect, useState } from 'react'
import { metadata, type types } from '@/core'
import Avatar from 'boring-avatars'
import { AVATAR_COLORS } from '@/ui'

async function checkUrl(url: string): Promise<boolean> {
  try {
    const response = await fetch(url, { method: 'GET' })
    return response.status === 200
  } catch (error) {
    console.error(`Error checking URL: ${url}`, error)
    return false
  }
}

async function findRemoteLogo(
  network: types.SkaleNetwork,
  logoName: string
): Promise<string | null> {
  const baseUrl = metadata.getMetaLogoUrl(network, logoName)
  const pngPath = baseUrl + '.png'
  if (await checkUrl(pngPath)) return pngPath
  const svgPath = baseUrl + '.svg'
  if (await checkUrl(svgPath)) return svgPath
  return null
}

export default function ChainLogo(props: {
  network: types.SkaleNetwork
  chainName: string
  app?: string
  className?: string
  logos: any
}) {
  let logoName = props.chainName
  if (props.app) {
    logoName += `-${props.app}`
  }
  const baseLocalPath = logoName
    .replace(/^(_+)/, '$1')
    .replace(/-([a-z0-9])/gi, (_, g) => g.toUpperCase())

  const localLogo = props.logos[baseLocalPath]
  const [remoteLogo, setRemoteLogo] = useState<{ logoName: string; url: string } | null>(null)

  useEffect(() => {
    if (localLogo) return
    let cancelled = false
    findRemoteLogo(props.network, logoName).then((remoteUrl) => {
      if (!cancelled && remoteUrl) setRemoteLogo({ logoName, url: remoteUrl })
    })
    return () => {
      cancelled = true
    }
  }, [props.network, logoName, localLogo])

  const url = localLogo ?? (remoteLogo?.logoName === logoName ? remoteLogo.url : null)

  if (url) {
    return <img className={props.className} src={url.default ? url.default : url} />
  }
  return (
    <div className="br__tileDefaultLogo">
      <Avatar
        variant="marble"
        name={props.chainName + props.app}
        colors={AVATAR_COLORS}
        size="100%"
      />
    </div>
  )
}
