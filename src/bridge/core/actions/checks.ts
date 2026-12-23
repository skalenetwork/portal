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
 * @file erc20.ts
 * @copyright SKALE Labs 2022-Present
 */

import { Logger, type ILogObj } from 'tslog'
import { Contract } from 'ethers'
import { dc, type types, units, helper } from '@/core'

import { ETH_RESERVE_AMOUNT } from '../constants'
import { MainnetChain, SChain } from '../contracts'

const log = new Logger<ILogObj>({ name: 'metaport:core:actions:checks' })

export async function checkEthBalance( // TODO: optimize balance checks
  chain: MainnetChain | SChain,
  address: string,
  amount: string,
  tokenData: dc.TokenData,
  skaleNetwork: types.SkaleNetwork
): Promise<types.mp.CheckRes> {
  const checkRes: types.mp.CheckRes = { res: false }
  if (!amount || Number(amount) === 0) return checkRes
  try {
    units.toWei(amount, tokenData.meta.decimals)
  } catch (err) {
    if (helper.toErrorLike(err).fault === 'underflow') {
      checkRes.msg = 'The amount is too small'
    } else {
      checkRes.msg = 'Incorrect amount'
    }
    return checkRes
  }
  try {
    const balance = await chain.ethBalance(address)
    log.info(`address: ${address}, eth balance: ${balance}, amount: ${amount}`)
    const balanceEther = Number(units.fromWei(balance, tokenData.meta.decimals))
    let checkedAmount = Number(amount)
    let msg = `Current balance: ${balanceEther} ${tokenData.meta.symbol}.`
    if (chain instanceof MainnetChain) {
      const reserveAmount = ETH_RESERVE_AMOUNT[skaleNetwork]
      checkedAmount += reserveAmount
      msg += ` ${reserveAmount} ETH will be reserved to cover transfer costs.`
    }
    if (checkedAmount > balanceEther) {
      checkRes.msg = msg
    } else {
      checkRes.res = true
    }
    return checkRes
  } catch (err) {
    log.info('check failed', err)
    checkRes.msg = 'Something went wrong, check developer console'
    return checkRes
  }
}

export async function checkERC20Balance(
  address: string,
  amount: string,
  tokenData: dc.TokenData,
  tokenContract: Contract | undefined
): Promise<types.mp.CheckRes> {
  const checkRes: types.mp.CheckRes = { res: false }
  if (!amount || Number(amount) === 0) return checkRes
  try {
    units.toWei(amount, tokenData.meta.decimals)
  } catch (err) {
    if (helper.toErrorLike(err).fault === 'underflow') {
      checkRes.msg = 'The amount is too small'
    } else {
      checkRes.msg = 'Incorrect amount'
    }
    return checkRes
  }
  try {
    if (!tokenContract) throw new Error('token contract is not available')
    const balance = await tokenContract.balanceOf(address)
    log.info(`address: ${address}, balanceWei: ${balance}, amount: ${amount}`)
    const balanceEther = units.fromWei(balance, tokenData.meta.decimals)
    if (Number(amount) > Number(balanceEther)) {
      checkRes.msg = `Insufficient balance: ${balanceEther} ${tokenData.meta.symbol}`
    } else {
      checkRes.res = true
    }
    return checkRes
  } catch (err) {
    log.info('check failed', err)
    checkRes.msg = 'Something went wrong, check developer console'
    return checkRes
  }
}

export async function checkERC20Allowance(
  address: string,
  approvalAddress: string,
  amount: string,
  tokenData: dc.TokenData,
  tokenContract: Contract | undefined
): Promise<types.mp.CheckRes> {
  const checkRes: types.mp.CheckRes = { res: false }
  if (!amount || Number(amount) === 0) return checkRes
  try {
    if (!tokenContract) throw new Error('token contract is not available')
    const allowance = await tokenContract.allowance(address, approvalAddress)
    const allowanceEther = units.fromWei(allowance, tokenData.meta.decimals)
    log.info(`allowanceEther: ${allowanceEther}, amount: ${amount}`)
    checkRes.res = Number(allowanceEther) >= Number(amount)
    return checkRes
  } catch (err) {
    log.info('check failed', err)
    checkRes.msg = 'Something went wrong, check developer console'
    return checkRes
  }
}
