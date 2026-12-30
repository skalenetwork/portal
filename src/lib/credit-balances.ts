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

import { queryOptions } from '@tanstack/react-query'
import type { types } from '@/core'

type BalancesBySource = Record<string, types.mp.TokenBalancesMap | undefined>
type ContractsBySource = Record<string, types.mp.TokenContractsMap>
type ReadBalances = (
  contracts: types.mp.TokenContractsMap,
  address: string
) => Promise<types.mp.TokenBalancesMap>

export function creditBalancesQuery(
  network: string,
  address: string | undefined,
  contractsBySource: ContractsBySource,
  readBalances: ReadBalances
) {
  const tokens = Object.fromEntries(
    Object.entries(contractsBySource).map(([source, contracts]) => [
      source,
      Object.fromEntries(
        Object.entries(contracts).map(([token, contract]) => [token, contract.target])
      )
    ])
  )
  return queryOptions({
    queryKey: ['credit-balances', network, address?.toLowerCase(), tokens],
    enabled: address !== undefined,
    refetchOnWindowFocus: 'always',
    retry: false,
    queryFn: async (): Promise<BalancesBySource> => {
      if (!address) return {}
      const entries = await Promise.all(
        Object.entries(contractsBySource).map(async ([source, contracts]) => {
          try {
            return [source, await readBalances(contracts, address)] as const
          } catch {
            return [source, undefined] as const
          }
        })
      )
      return Object.fromEntries(entries)
    }
  })
}

export function verifiedCreditBalances(query: {
  isSuccess: boolean
  fetchStatus: 'fetching' | 'paused' | 'idle'
  data: BalancesBySource | undefined
}): BalancesBySource {
  return query.isSuccess && query.fetchStatus === 'idle' && query.data ? query.data : {}
}
