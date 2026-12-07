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

import Container from '@mui/material/Container'
import Stack from '@mui/material/Stack'

import { DASHBOARD_URL } from '@/lib/constants'
import { META_TAGS } from '@/lib/meta'
import SkPageInfoIcon from '../components/SkPageInfoIcon'

export default function Stats() {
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
          <div className="grow" style={{ zIndex: '2' }}>
            <h2 className="m-0 text-xl font-bold text-foreground">Stats</h2>
            <p className="text-xs text-secondary-foreground font-semibold">
              SKALE Network statistics
            </p>
          </div>
          <SkPageInfoIcon meta_tag={META_TAGS.stats} />
        </div>

        <iframe
          style={{
            height: 'calc(100vh - 170px)',
            border: 'none',
            margin: '-15px -15px',
            zIndex: '1',
            borderRadius: '15px'
          }}
          className="invert-100 dark:invert-0"
          src={DASHBOARD_URL}
          sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
        ></iframe>
      </Stack>
    </Container>
  )
}
