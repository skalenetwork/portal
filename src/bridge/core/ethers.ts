/**
 * @license
 * SKALE Metaport
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Lesser General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Lesser General Public License for more details.
 *
 * You should have received a copy of the GNU Lesser General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
 */
/**
 * @file ethers.ts
 * @copyright SKALE Labs 2024-Present
 */

import { BrowserProvider, JsonRpcSigner, type Eip1193Provider } from 'ethers'
import { type WalletClient } from 'viem'

export function walletClientToSigner(walletClient: WalletClient) {
  const { account, transport } = walletClient
  if (!account) throw new Error('Wallet client has no account')
  const provider = new BrowserProvider(transport as Eip1193Provider, 'any')
  return new JsonRpcSigner(provider, account.address)
}
