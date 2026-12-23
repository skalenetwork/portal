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
 * @file useSFuel.tsx
 * @copyright SKALE Labs 2024-Present
 */

import { useState, useEffect, useCallback, useMemo } from 'react'
import { Logger, type ILogObj } from 'tslog'
import { useAccount } from 'wagmi'
import { type MetaportCore, Station } from '@/bridge'
import { DEFAULT_MIN_SFUEL_WEI, SFUEL_CHECK_INTERVAL } from '@/lib/constants'
import { type types, notify } from '@/core'

const log = new Logger<ILogObj>({ name: 'useSFuel' })

interface SFuelStatus {
  address: types.AddressType
  sFuelOk: boolean
  chainsWithEnoughSFuel: number
}

async function fetchSFuelStatus(
  address: types.AddressType,
  chains: string[],
  mpc: MetaportCore
): Promise<SFuelStatus> {
  let chainsWithEnoughSFuel = 0
  for (const chain of chains) {
    const { balance } = await new Station(chain, mpc).getData(address)
    if (balance !== undefined && balance >= DEFAULT_MIN_SFUEL_WEI) chainsWithEnoughSFuel++
  }
  return { address, sFuelOk: chainsWithEnoughSFuel === chains.length, chainsWithEnoughSFuel }
}

export function usesFuel(mpc: MetaportCore) {
  const { address } = useAccount()
  // status is keyed by address so a stale result for a previous account is never shown
  const [status, setStatus] = useState<SFuelStatus | null>(null)
  const [isMining, setIsMining] = useState(false)

  const chainsWithFaucet = useMemo(
    () => mpc.config.chains.filter((chain) => new Station(chain, mpc).isFaucetAvailable()),
    [mpc]
  )

  useEffect(() => {
    if (!address || chainsWithFaucet.length === 0) return
    let cancelled = false
    const check = async () => {
      const next = await fetchSFuelStatus(address, chainsWithFaucet, mpc)
      if (!cancelled) setStatus(next)
    }
    check()
    const intervalId = setInterval(check, SFUEL_CHECK_INTERVAL)
    return () => {
      cancelled = true
      clearInterval(intervalId)
    }
  }, [address, chainsWithFaucet, mpc])

  const mineSFuel = useCallback(async () => {
    if (!address) return
    setIsMining(true)
    const toastId = notify.loading('Recharging sFUEL...')
    let errorOccurred = false
    let chainsWithEnoughSFuel = 0

    for (const chain of chainsWithFaucet) {
      try {
        const station = new Station(chain, mpc)
        const { balance } = await station.getData(address)
        if (balance === undefined) {
          // balance unknown: don't mine blindly, and don't count the chain as ok
          log.error(`Failed to fetch sFuel balance on chain ${chain}`)
          errorOccurred = true
        } else if (balance >= DEFAULT_MIN_SFUEL_WEI) {
          chainsWithEnoughSFuel++
        } else {
          log.info(`Mining sFuel on chain ${chain}`)
          notify.loading(`Mining sFUEL on ${chain}...`, { id: toastId })
          const powResult = await station.doPoW(address)
          if (powResult.ok) {
            chainsWithEnoughSFuel++
          } else {
            log.error(`Failed to mine sFuel on chain ${chain}: ${powResult.message}`)
            errorOccurred = true
          }
        }
      } catch (error) {
        log.error(`Error processing chain ${chain}:`, error)
        errorOccurred = true
      }
      setStatus({ address, sFuelOk: false, chainsWithEnoughSFuel })
    }

    if (errorOccurred) {
      log.error('sFuel mining encountered errors on one or more chains')
      notify.permanentError('sFUEL mining failed on some chains', toastId)
    } else {
      log.info('sFuel mining completed successfully on all required chains')
      notify.temporarySuccess('sFUEL recharged on all chains', toastId)
    }

    setStatus({ address, sFuelOk: !errorOccurred, chainsWithEnoughSFuel })
    setIsMining(false)
  }, [address, chainsWithFaucet, mpc])

  const totalChainsWithStation = chainsWithFaucet.length
  const current = status !== null && status.address === address ? status : null
  const chainsWithEnoughSFuel = current?.chainsWithEnoughSFuel ?? 0
  const sFuelCompletionPercentage =
    totalChainsWithStation === 0
      ? 100
      : Math.round((chainsWithEnoughSFuel / totalChainsWithStation) * 100)

  return {
    sFuelOk: current?.sFuelOk ?? true,
    isMining,
    loading: !!address && totalChainsWithStation > 0 && current === null,
    chainsWithFaucet,
    totalChainsWithStation,
    chainsWithEnoughSFuel,
    sFuelCompletionPercentage,
    mineSFuel
  }
}
