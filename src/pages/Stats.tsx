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
 * @file Stats.tsx
 * @copyright SKALE Labs 2023-Present
 */

import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Activity, ArrowLeftRight, Box, Fuel, TrendingUp, Users, Wallet } from 'lucide-react'

import CircularProgress from '@mui/material/CircularProgress'
import Container from '@mui/material/Container'
import Stack from '@mui/material/Stack'

import { type MetaportCore } from '@/bridge'
import { type types, networks } from '@/core'
import { STATS_API } from '@/lib/constants'
import { META_TAGS } from '@/lib/meta'

import SkPageInfoIcon from '../components/SkPageInfoIcon'
import CountUp from '../components/stats/CountUp'
import CumulativeChart from '../components/stats/CumulativeChart'
import StatCard, { StatRows, StatSurface } from '../components/stats/StatCard'
import {
  cumulativeSeries,
  formatCompact,
  formatFull,
  milestones,
  monthLabel,
  recentSeries,
  txThresholds
} from '../components/stats/statsData'

const LOADING_TIMEOUT_MS = 15000

const formatUsd = (n: number) => `$${formatFull(n)}`
const formatUsdCompact = (n: number) => `$${formatCompact(n)}`

export default function Stats(props: {
  mpc: MetaportCore
  stats: types.IStats | null
  loadData: () => Promise<void>
}) {
  const network = props.mpc.config.skaleNetwork
  const available = networks.hasFeature(network, 'stats') && STATS_API[network] !== null
  const [timedOut, setTimedOut] = useState(false)

  useEffect(() => {
    if (!available) return
    if (!props.stats) props.loadData()
    const id = setTimeout(() => setTimedOut(true), LOADING_TIMEOUT_MS)
    return () => clearTimeout(id)
  }, [])

  const summary = props.stats?.summary
  const txSeries = useMemo(
    () => (summary ? cumulativeSeries(summary, 'tx_count_total') : []),
    [summary]
  )
  const gasSeries = useMemo(
    () => (summary ? recentSeries(summary, 'gas_fees_total_usd', 12) : []),
    [summary]
  )
  const gasLastYear = gasSeries.length ? gasSeries[gasSeries.length - 1].value : 0
  const total = summary?.total
  const last30 = summary?.total_30d
  const since = txSeries.length ? monthLabel(txSeries[0].month) : ''
  const txMilestones = useMemo(
    () => milestones(txSeries, txThresholds(summary?.total.tx_count_total ?? 0)),
    [txSeries, summary]
  )
  const latestMilestone = txMilestones.length ? txMilestones[txMilestones.length - 1] : null

  return (
    <Container maxWidth="lg">
      <>
        <title>{META_TAGS.stats.title}</title>
        <meta name="description" content={META_TAGS.stats.description} />
        <meta property="og:title" content={META_TAGS.stats.title} />
        <meta property="og:description" content={META_TAGS.stats.description} />
      </>
      <Stack spacing={0}>
        <div className="flex items-center mb-5">
          <div className="grow">
            <h2 className="m-0 text-xl font-bold text-foreground">Stats</h2>
            <p className="text-xs text-secondary-foreground font-semibold">
              SKALE Network statistics
            </p>
          </div>
          <SkPageInfoIcon meta_tag={META_TAGS.stats} />
        </div>

        {!available ? (
          <Notice>Network statistics are available on SKALE mainnet.</Notice>
        ) : !summary || !total || !last30 ? (
          timedOut ? (
            <Notice>Couldn't load network statistics. Please try again later.</Notice>
          ) : (
            <Notice>
              <CircularProgress size={20} className="text-foreground!" />
              <span className="ml-4">Loading network statistics</span>
            </Notice>
          )
        ) : (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <StatCard
                icon={Wallet}
                tone="pink"
                title="Total unique wallets"
                value={<CountUp value={total.users_count_total} />}
                sub={`Since ${since}`}
              />
              <StatCard
                icon={ArrowLeftRight}
                tone="teal"
                title="Total transactions"
                value={<CountUp value={total.tx_count_total} />}
                sub={`Since ${since}`}
              />
              <StatCard
                icon={Fuel}
                tone="amber"
                title="Total gas fees saved"
                value={<CountUp value={total.gas_fees_total_usd} format={formatUsd} />}
                sub={`${formatFull(total.gas_fees_total_eth)} ETH since ${since}`}
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <StatCard
                icon={TrendingUp}
                tone="teal"
                title="Transactions since launch"
                value={formatCompact(total.tx_count_total)}
                unit="transactions"
              >
                <CumulativeChart
                  id="tx"
                  tone="teal"
                  points={txSeries}
                  format={formatCompact}
                  markers={txMilestones.map((m) => ({
                    index: m.index,
                    label: formatCompact(m.value)
                  }))}
                  label={`Transactions from ${since} to ${formatCompact(total.tx_count_total)} now`}
                />
                <StatRows
                  rows={[
                    { label: 'Since launch', value: formatFull(total.tx_count_total) },
                    ...(latestMilestone
                      ? [
                          {
                            label: 'Latest milestone',
                            value:
                              formatCompact(latestMilestone.value) +
                              ' · ' +
                              monthLabel(latestMilestone.month)
                          }
                        ]
                      : [])
                  ]}
                />
              </StatCard>
              <StatCard
                icon={TrendingUp}
                tone="amber"
                title="Gas fees saved, last 12 months"
                value={formatUsdCompact(gasLastYear)}
                unit="saved"
              >
                <CumulativeChart
                  id="gas"
                  tone="amber"
                  points={gasSeries}
                  format={formatUsdCompact}
                  label={`Gas fees saved over the last 12 months: ${formatUsdCompact(gasLastYear)}`}
                />
                <StatRows
                  rows={[
                    { label: 'Since launch', value: formatUsdCompact(total.gas_fees_total_usd) },
                    {
                      label: 'Since launch, in ETH',
                      value: `${formatFull(total.gas_fees_total_eth)} ETH`
                    }
                  ]}
                />
              </StatCard>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <StatCard
                icon={Users}
                tone="pink"
                title="Active wallets, last 30 days"
                value={<CountUp value={last30.users_count_total} />}
                sub="Unique addresses"
              />
              <StatCard
                icon={Activity}
                tone="teal"
                title="Transactions, last 30 days"
                value={<CountUp value={last30.tx_count_total} />}
                sub={`≈ ${formatCompact(last30.tx_count_total / 30, 0)} a day`}
              />
              <StatCard
                icon={Box}
                tone="sky"
                title="Total blocks"
                value={<CountUp value={total.block_count_total} />}
                sub={`Across all chains since ${since}`}
              />
            </div>
          </div>
        )}
      </Stack>
    </Container>
  )
}

function Notice(props: { children: ReactNode }) {
  return (
    <StatSurface>
      <div className="flex items-center text-sm text-muted-foreground">{props.children}</div>
    </StatSurface>
  )
}
