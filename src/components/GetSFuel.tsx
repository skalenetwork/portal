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
 * @file GetSFuel.tsx
 * @copyright SKALE Labs 2024-Present
 */

import { useState, useEffect, useCallback, useRef } from 'react'
import Button from '@/ui/Button'
import { Box, Tooltip } from '@mui/material'
import AutoModeRoundedIcon from '@mui/icons-material/AutoModeRounded'
import { useAccount } from 'wagmi'
import { type MetaportCore, Station, openWallet } from '@/bridge'
import { type types, notify } from '@/core'
import { usesFuel } from '../useSFuel'
import { Zap } from 'lucide-react'

function SingleChainSFuel({ chainName, mpc }: { chainName: string; mpc: MetaportCore }) {
  const { address } = useAccount()

  // balance result is keyed by address so a stale result for a previous account is never shown
  const [checked, setChecked] = useState<{ address: types.AddressType; ok: boolean } | null>(null)
  const [mining, setMining] = useState(false)
  const pendingMine = useRef(false)

  const faucetAvailable = new Station(chainName, mpc).isFaucetAvailable()
  const loading = !!address && checked?.address !== address
  const sFuelOk = !!address && checked?.address === address && checked.ok

  const doMine = useCallback(
    async (addr: types.AddressType) => {
      const station = new Station(chainName, mpc)
      setMining(true)
      const toastId = notify.loading('Getting sFUEL...')
      try {
        const { ok: mined } = await station.doPoW(addr)
        if (!mined) {
          notify.permanentError('Failed to get sFUEL', toastId)
          return
        }
        await new Promise((r) => setTimeout(r, 3000))
        const ok = (await station.getData(addr)).ok ?? false
        setChecked({ address: addr, ok })
        if (ok) {
          notify.temporarySuccess('sFUEL received', toastId)
        } else {
          notify.permanentError('Failed to get sFUEL', toastId)
        }
      } finally {
        setMining(false)
      }
    },
    [chainName, mpc]
  )

  useEffect(() => {
    if (!address) return
    let cancelled = false
    new Station(chainName, mpc).getData(address).then(({ ok }) => {
      if (cancelled) return
      const isOk = ok ?? false
      setChecked({ address, ok: isOk })
      const shouldMine = pendingMine.current && !isOk
      pendingMine.current = false
      if (shouldMine) doMine(address)
    })
    return () => {
      cancelled = true
    }
  }, [address, chainName, mpc, doMine])

  async function handleClick() {
    if (!address) {
      pendingMine.current = true
      openWallet()
      return
    }
    if (sFuelOk) return
    await doMine(address)
  }

  function btnText() {
    if (!address) return 'Get sFUEL'
    if (mining) return 'Getting sFUEL'
    if (loading) return 'Checking sFUEL'
    return sFuelOk ? 'sFUEL OK' : 'Get sFUEL'
  }

  if (!faucetAvailable) return null

  return (
    <Button
      variant="ghost"
      startIcon={
        sFuelOk ? (
          <Zap size={17} className="text-green-300 dark:text-green-600" />
        ) : (
          <Zap size={17} />
        )
      }
      className="w-full! md:w-fit! md:mr-3! capitalize! text-accent! bg-accent-foreground! disabled:text-foreground/70! disabled:bg-accent-foreground/15! text-xs! px-6! py-4! ease-in-out transition-transform duration-150 active:scale-[0.97]"
      onClick={handleClick}
      disabled={mining || loading}
    >
      {btnText()}
    </Button>
  )
}

function MultiChainSFuel({ mpc }: { mpc: MetaportCore }) {
  const { sFuelOk, isMining, mineSFuel, sFuelCompletionPercentage, loading } = usesFuel(mpc)
  const { address } = useAccount()
  if (!address) return null

  function btnText() {
    if (isMining) return `Getting sFUEL - ${sFuelCompletionPercentage}%`
    if (loading) return 'Checking sFUEL'
    return sFuelOk ? 'sFUEL OK' : 'Get sFUEL'
  }

  return (
    <Box sx={{ alignItems: 'center', textAlign: 'center', display: 'flex' }} className="ml-1.5">
      <Tooltip
        arrow
        placement="bottom"
        title={sFuelOk ? 'sFUEL balance is OK' : 'Click to get sFUEL for all chains'}
        slotProps={{
          popper: { sx: { zIndex: 99999 } }
        }}
      >
        <Button
          size="none"
          variant="secondary"
          onClick={sFuelOk ? undefined : mineSFuel}
          disabled={isMining || loading || sFuelOk}
          className="flex h-9 px-3 items-center bg-muted-foreground/10! text-xs! normal-case! rounded-full! min-w-0!"
        >
          {loading ? (
            <AutoModeRoundedIcon className="h-5 w-5 pr-1" />
          ) : (
            <Zap className="text-green-400 h-5 w-5 pr-1" />
          )}
          {btnText()}
        </Button>
      </Tooltip>
    </Box>
  )
}

export default function GetSFuel({ mpc, chainName }: { mpc: MetaportCore; chainName?: string }) {
  if (chainName) return <SingleChainSFuel chainName={chainName} mpc={mpc} />
  return <MultiChainSFuel mpc={mpc} />
}
