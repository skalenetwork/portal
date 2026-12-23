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
 * @file faucet.ts
 * @copyright SKALE Labs 2023-Present
 */

import { Wallet, JsonRpcProvider, AbiCoder, TransactionResponse } from 'ethers'
import { type types, constants, FAUCET_DATA } from '@/core'
import SkalePowMiner from './miner'
import MetaportCore from './metaport'

function faucetData(chainName: string, skaleNetwork: types.SkaleNetwork) {
  return FAUCET_DATA[skaleNetwork]?.[chainName]
}

function getAddress(chainName: string, skaleNetwork: types.SkaleNetwork) {
  return faucetData(chainName, skaleNetwork)?.address ?? constants.ZERO_ADDRESS
}

function getFunc(chainName: string, skaleNetwork: types.SkaleNetwork) {
  return faucetData(chainName, skaleNetwork)?.func ?? constants.ZERO_FUNCSIG_FAUCET
}

export function isFaucetAvailable(chainName: string, skaleNetwork: types.SkaleNetwork) {
  return faucetData(chainName, skaleNetwork) !== undefined
}

function getFuncData(chainName: string, address: string, skaleNetwork: types.SkaleNetwork) {
  const faucetAddress = getAddress(chainName, skaleNetwork)
  const functionSig = getFunc(chainName, skaleNetwork)
  const encoder = new AbiCoder()
  const functionParam = encoder.encode(['address'], [address])
  return { to: faucetAddress, data: functionSig + functionParam.slice(2) }
}

export async function getSFuel(
  chainName: string,
  address: types.AddressType,
  mpc: MetaportCore
): Promise<TransactionResponse> {
  const endpoint = mpc.endpoint(chainName)
  const miner = new SkalePowMiner()
  const provider = new JsonRpcProvider(endpoint)
  const wallet = Wallet.createRandom().connect(provider)
  let nonce: number = await wallet.getNonce()
  const mineFreeGasResult = await miner.mineGasForTransaction(nonce, 1000000, wallet.address)
  const { to, data } = getFuncData(chainName, address, mpc.config.skaleNetwork)
  return await wallet.sendTransaction({
    from: wallet.address,
    to,
    data,
    nonce,
    gasPrice: mineFreeGasResult
  })
}
