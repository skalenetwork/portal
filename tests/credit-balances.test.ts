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

import { expect, test } from 'bun:test'
import { QueryClient, QueryObserver } from '@tanstack/react-query'
import type { Contract } from 'ethers'
import { creditBalancesQuery, verifiedCreditBalances } from '@/lib/credit-balances'

const nativeUsdc = '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913'
const contracts = { base: { usdc: { target: nativeUsdc } as Contract } }
const firstOwner = '0x0000000000000000000000000000000000000001'
const secondOwner = '0x0000000000000000000000000000000000000002'

function pendingBalance() {
  let resolve!: (value: { usdc: bigint }) => void
  const promise = new Promise<{ usdc: bigint }>((done) => {
    resolve = done
  })
  return { promise, resolve }
}

test('a late response from another wallet cannot supply a funding shortfall', async () => {
  const client = new QueryClient()
  const first = pendingBalance()
  const second = pendingBalance()
  const read = (_: unknown, owner: string) =>
    owner === firstOwner ? first.promise : second.promise
  const a = creditBalancesQuery('base', firstOwner, contracts, read)
  const b = creditBalancesQuery('base', secondOwner, contracts, read)
  const observer = new QueryObserver(client, a)
  const unsubscribe = observer.subscribe(() => {})
  try {
    const requestA = client.fetchQuery(a)
    observer.setOptions(b)
    const requestB = client.fetchQuery(b)
    expect(verifiedCreditBalances(observer.getCurrentResult())).toEqual({})
    second.resolve({ usdc: 100000000n })
    await requestB
    expect(verifiedCreditBalances(observer.getCurrentResult())).toEqual({
      base: { usdc: 100000000n }
    })
    first.resolve({ usdc: 0n })
    await requestA
    expect(verifiedCreditBalances(observer.getCurrentResult())).toEqual({
      base: { usdc: 100000000n }
    })
    observer.setOptions(creditBalancesQuery('base', undefined, contracts, read))
    expect(verifiedCreditBalances(observer.getCurrentResult())).toEqual({})
  } finally {
    unsubscribe()
    client.clear()
  }
})

test('a refresh hides an old balance until the new read completes, and errors stay unknown', async () => {
  const client = new QueryClient()
  const next = pendingBalance()
  let readCount = 0
  const read = async () => {
    readCount++
    if (readCount === 1) return { usdc: 0n }
    if (readCount === 2) return next.promise
    throw new Error('RPC unavailable')
  }
  const options = creditBalancesQuery('base', firstOwner, contracts, read)
  const observer = new QueryObserver(client, options)
  const unsubscribe = observer.subscribe(() => {})
  try {
    await client.fetchQuery(options)
    expect(verifiedCreditBalances(observer.getCurrentResult())).toEqual({ base: { usdc: 0n } })
    const refresh = observer.refetch()
    expect(verifiedCreditBalances(observer.getCurrentResult())).toEqual({})
    next.resolve({ usdc: 250000n })
    await refresh
    expect(verifiedCreditBalances(observer.getCurrentResult())).toEqual({ base: { usdc: 250000n } })
    await observer.refetch()
    expect(verifiedCreditBalances(observer.getCurrentResult())).toEqual({ base: undefined })
  } finally {
    unsubscribe()
    client.clear()
  }
})

test('the query identity separates the exact token contract, network and source', () => {
  const read = async () => ({ usdc: 0n })
  const original = creditBalancesQuery('base', firstOwner, contracts, read).queryKey
  const otherToken = {
    base: { usdc: { target: '0x0000000000000000000000000000000000000003' } as Contract }
  }
  expect(creditBalancesQuery('base', firstOwner, otherToken, read).queryKey).not.toEqual(original)
  expect(
    creditBalancesQuery('base-sepolia-testnet', firstOwner, contracts, read).queryKey
  ).not.toEqual(original)
  expect(
    creditBalancesQuery('base', firstOwner, { other: contracts.base }, read).queryKey
  ).not.toEqual(original)
  expect(creditBalancesQuery('base', secondOwner, contracts, read).queryKey).not.toEqual(original)
})

test('paused or failed reads never turn cached funds into a verified shortfall', () => {
  const data = { base: { usdc: 0n } }
  expect(verifiedCreditBalances({ isSuccess: true, fetchStatus: 'paused', data })).toEqual({})
  expect(verifiedCreditBalances({ isSuccess: false, fetchStatus: 'idle', data })).toEqual({})
  expect(verifiedCreditBalances({ isSuccess: true, fetchStatus: 'idle', data })).toEqual(data)
})
