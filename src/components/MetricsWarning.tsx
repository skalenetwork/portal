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
 * @file MetricsWarning.tsx
 * @copyright SKALE Labs 2024-Present
 */

import { type types, timeUtils } from '@/core'
import { useState } from 'react'
import { Container } from '@mui/material'
import RestoreRoundedIcon from '@mui/icons-material/RestoreRounded'

import Message from './Message'

const MAX_DELAY_SECONDS = 48 * 60 * 60

export default function MetricsWarning(props: { metrics: types.IMetrics | null }) {
  const [now] = useState(() => Date.now())
  if (!props.metrics || now / 1000 - props.metrics.last_updated < MAX_DELAY_SECONDS) return
  return (
    <Container maxWidth="md">
      <Message
        className="mb-5"
        icon={<RestoreRoundedIcon />}
        text={`Apps metrics may be outdated. Last updated: ${timeUtils.timestampToDate(
          props.metrics.last_updated,
          true
        )}`}
        type="warning"
      />
    </Container>
  )
}
