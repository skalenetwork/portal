import { useEffect } from 'react'
import { useAccount } from 'wagmi'

import TokenBalance from './TokenBalance'
import { useMetaportStore } from '../store/MetaportStore'
import { useMpc } from './MetaportProvider'
import { BALANCE_UPDATE_INTERVAL_MS } from '../core/constants'

export default function DestTokenBalance() {
  const { address } = useAccount()

  const mpc = useMpc()
  const token = useMetaportStore((state) => state.token)
  const destTokenBalance = useMetaportStore((state) => state.destTokenBalance)
  const updateDestTokenBalance = useMetaportStore((state) => state.updateDestTokenBalance)

  useEffect(() => {
    updateDestTokenBalance(address)
    const intervalId = setInterval(() => {
      updateDestTokenBalance(address)
    }, BALANCE_UPDATE_INTERVAL_MS)
    return () => {
      clearInterval(intervalId)
    }
  }, [updateDestTokenBalance, token, address])

  if (!token) return

  return (
    <TokenBalance
      balance={destTokenBalance}
      symbol={token.meta.symbol}
      decimals={token.meta.decimals}
      mpc={mpc}
    />
  )
}
