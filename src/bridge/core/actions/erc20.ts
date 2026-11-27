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

import { findFirstWrapperChainName } from '../metaport'

import { Action } from '../actions/action'
import { checkERC20Balance, checkERC20Allowance } from './checks'
import { sendTransaction } from '../transactions'

const log = new Logger<ILogObj>({ name: 'metaport:core:actions:erc20' })

export class TransferERC20S2S extends Action {
  async execute() {
    this.updateState('init')
    const sChain1 = this.getSChain1()
    const sChain2 = this.getSChain2()
    const erc20S = await sChain1.erc20()
    const erc20SAddress = (await erc20S.getAddress()) as types.AddressType
    const checkResAllowance = await checkERC20Allowance(
      this.address,
      erc20SAddress,
      this.amount,
      this.token,
      this.sourceToken
    )
    const sChain = await this.connectedSChain(
      sChain1.provider,
      this.token.wrapper(this.chainName2) ? dc.CustomAbiTokenType.erc20wrap : undefined,
      this.token.wrapper(this.chainName2) ? this.chainName2 : undefined
    )
    const amountWei = units.toWei(this.amount, this.token.meta.decimals)

    const erc20SConnected = (await sChain.erc20()).connect(sChain1.signer ?? null) as Contract
    if (!checkResAllowance.res) {
      this.updateState('approve')

      const approveTx = await sChain.approve(
        this.token.type,
        this.token.keyname,
        erc20SAddress,
        amountWei
      )
      const txBlock = await helper.getBlockWithRetry(sChain.provider, approveTx.receipt.blockNumber)
      this.updateState('approveDone', approveTx.response.hash, txBlock.timestamp)
      log.info('ApproveERC20S:execute - tx completed: %O', approveTx)
    }

    // main transfer

    this.updateState('transfer')

    let balanceOnDestination

    const tokenConnection = this.token.connections[this.chainName2]

    const isDestinationSFuel = tokenConnection.wrapsSFuel && tokenConnection.clone // TODO!

    if (isDestinationSFuel) {
      balanceOnDestination = await sChain2.provider.getBalance(this.address)
    } else {
      balanceOnDestination = await sChain2.getERC20Balance(this.getDestToken(), this.address)
    }

    const tx = await sendTransaction(
      sChain.signer,
      erc20SConnected.transferToSchainERC20,
      [this.chainName2, this.getOriginAddress(), amountWei, { address: this.address }],
      `${this.chainName1}:erc20:transferToSchainERC20`
    )
    const block = await helper.getBlockWithRetry(sChain.provider, tx.receipt.blockNumber)
    this.updateState('transferDone', tx.response.hash, block.timestamp)
    if (isDestinationSFuel) {
      await sChain2.waitETHBalanceChange(this.address, balanceOnDestination)
    } else {
      await sChain2.waitERC20BalanceChange(this.getDestToken(), this.address, balanceOnDestination)
    }
    this.updateState('received')
  }

  async preAction() {
    const checkResBalance = await checkERC20Balance(
      this.address,
      this.amount,
      this.token,
      this.sourceToken
    )
    if (!checkResBalance.res) {
      this.setAmountErrorMessage(checkResBalance.msg)
      return
    }
    this.setAmountErrorMessage(null)
  }
}

export class WrapERC20S extends Action {
  async execute() {
    this.updateState('init')
    const sChain1 = this.getSChain1()
    const wrapperAddress = this.token.wrapper(this.chainName2)
    if (!wrapperAddress)
      throw new Error(`No wrapper for ${this.token.keyname} on ${this.chainName2}`)
    const checkResAllowance = await checkERC20Allowance(
      this.address,
      wrapperAddress,
      this.amount,
      this.token,
      this.unwrappedToken
    )
    const sChain = await this.connectedSChain(sChain1.provider)
    const wrapperToken = this.mpc.tokenContract(
      this.chainName1,
      this.token.keyname,
      this.token.type,
      sChain.provider,
      dc.CustomAbiTokenType.erc20wrap,
      this.chainName2
    )
    if (!wrapperToken) throw new Error(`No wrapper token contract for ${this.token.keyname}`)
    sChain.addToken(this.token.type, `wrap_${this.token.keyname}`, wrapperToken)
    const amountWei = units.toWei(this.amount, this.token.meta.decimals)
    if (!checkResAllowance.res) {
      this.updateState('approveWrap')
      const approveTx = await sChain.approve(
        this.token.type,
        this.token.keyname,
        wrapperAddress,
        amountWei
      )
      const txBlock = await helper.getBlockWithRetry(
        sChain1.provider,
        approveTx.receipt.blockNumber
      )
      this.updateState('approveWrapDone', approveTx.response.hash, txBlock.timestamp)
    }
    this.updateState('wrap')

    const tx = await sChain.wrap(
      this.token.type,
      `wrap_${this.token.keyname}`,
      this.address,
      amountWei
    )

    const block = await helper.getBlockWithRetry(sChain1.provider, tx.receipt.blockNumber)
    this.updateState('wrapDone', tx.response.hash, block.timestamp)
  }

  async preAction() {
    const checkResBalance = await checkERC20Balance(
      this.address,
      this.amount,
      this.token,
      this.unwrappedToken
    )
    if (!checkResBalance.res) {
      this.setAmountErrorMessage(checkResBalance.msg)
      return
    }
    this.setAmountErrorMessage(null)
  }
}

export class UnWrapERC20 extends Action {
  async execute() {
    const sChain = await this.connectedSChain(this.getSChain1().provider)
    this.updateState('unwrap')
    const tokenContract = this.mpc.tokenContract(
      this.chainName1,
      this.token.keyname,
      this.token.type,
      sChain.provider,
      dc.CustomAbiTokenType.erc20wrap,
      findFirstWrapperChainName(this.token)
    )
    if (!tokenContract) throw new Error(`No wrapper token contract for ${this.token.keyname}`)
    sChain.addToken(this.token.type, this.token.keyname, tokenContract)
    const amountWei = await tokenContract.balanceOf(this.address)
    const tx = await sChain.unwrap(this.token.type, this.token.keyname, this.address, amountWei)
    const block = await helper.getBlockWithRetry(sChain.provider, tx.receipt.blockNumber)
    this.updateState('unwrapDone', tx.response.hash, block.timestamp)
  }

  async preAction() {}
}

export class UnWrapERC20S extends Action {
  async execute() {
    const sChain = await this.connectedSChain(
      this.getSChain2().provider,
      dc.CustomAbiTokenType.erc20wrap,
      this.chainName1,
      this.chainName2
    )
    this.updateState('unwrap')

    const amountWei = units.toWei(this.amount, this.token.meta.decimals)
    const tx = await sChain.unwrap(this.token.type, this.token.keyname, this.address, amountWei)

    log.info('UnWrapERC20S:execute - tx completed %O', tx)
    const block = await helper.getBlockWithRetry(sChain.provider, tx.receipt.blockNumber)
    this.updateState('unwrapDone', tx.response.hash, block.timestamp)
  }

  async preAction() {
    log.info('preAction: UnWrapERC20S')
    const tokenContract = this.getSChain1().tokens[this.token.type][this.token.keyname]
    const checkResBalance = await checkERC20Balance(
      this.address,
      this.amount,
      this.token,
      tokenContract
    )
    if (!checkResBalance.res) {
      this.setAmountErrorMessage(checkResBalance.msg)
      return
    }
  }
}

export class TransferERC20M2S extends Action {
  async execute() {
    this.updateState('init')
    const mainnetChain = this.getMainnet()
    const sChain2 = this.getSChain2()
    const destToken = this.getDestToken()

    const erc20M = await mainnetChain.erc20()
    const erc20MAddress = (await erc20M.getAddress()) as types.AddressType

    // check approve + approve
    const checkResAllowance = await checkERC20Allowance(
      this.address,
      erc20MAddress,
      this.amount,
      this.token,
      this.sourceToken
    )
    const amountWei = units.toWei(this.amount, this.token.meta.decimals)

    const mainnet = await this.connectedMainnet(mainnetChain.provider)
    const erc20MConnected = await mainnet.erc20()
    if (!checkResAllowance.res) {
      this.updateState('approve')

      const approveTx = await mainnet.approve(
        this.token.type,
        this.token.keyname,
        erc20MAddress,
        amountWei
      )

      const txBlock = await helper.getBlockWithRetry(
        mainnet.provider,
        approveTx.receipt.blockNumber
      )
      this.updateState('approveDone', approveTx.response.hash, txBlock.timestamp)
    }
    this.updateState('transfer')
    const balanceOnDestination = await sChain2.getERC20Balance(destToken, this.address)

    const tx = await sendTransaction(
      mainnet.signer,
      erc20MConnected.depositERC20,
      [this.chainName2, this.token.address, amountWei, { address: this.address }],
      `${this.chainName1}:erc20:depositERC20`
    )

    const block = await helper.getBlockWithRetry(mainnet.provider, tx.receipt.blockNumber)
    this.updateState('transferDone', tx.response.hash, block.timestamp)
    log.info('TransferERC20M2S:execute - tx completed %O', tx)
    await sChain2.waitERC20BalanceChange(destToken, this.address, balanceOnDestination)
    this.updateState('received')
    log.info('TransferERC20M2S:execute - tokens received on destination chain')
  }

  async preAction() {
    const checkResBalance = await checkERC20Balance(
      this.address,
      this.amount,
      this.token,
      this.sourceToken
    )
    if (!checkResBalance.res) {
      this.setAmountErrorMessage(checkResBalance.msg)
      return
    }
    this.setAmountErrorMessage(null)
  }
}

export class TransferERC20S2M extends Action {
  async execute() {
    this.updateState('init')
    const sChain1 = this.getSChain1()
    const mainnetChain = this.getMainnet()
    const destToken = this.getDestToken()

    const communityLocker = await sChain1.communityLocker()
    const isActive = await communityLocker.activeUsers(this.address)
    log.info('TransferERC20S2M: bridge balance check', {
      address: this.address,
      chainName: this.chainName1,
      isActive
    })
    if (!isActive) {
      throw new Error('Wallet is not active on the SKALE chain. Please top up your bridge balance.')
    }

    const erc20S = await sChain1.erc20()
    const erc20SAddress = (await erc20S.getAddress()) as types.AddressType

    const checkResAllowance = await checkERC20Allowance(
      this.address,
      erc20SAddress,
      this.amount,
      this.token,
      this.sourceToken
    )
    const amountWei = units.toWei(this.amount, this.token.meta.decimals)
    const sChain = await this.connectedSChain(sChain1.provider)
    const erc20SConnected = await sChain.erc20()
    if (!checkResAllowance.res) {
      this.updateState('approve')
      const approveTx = await sChain.approve(
        this.token.type,
        this.token.keyname,
        erc20SAddress,
        amountWei
      )
      const txBlock = await helper.getBlockWithRetry(sChain.provider, approveTx.receipt.blockNumber)
      this.updateState('approveDone', approveTx.response.hash, txBlock.timestamp)
      log.info('ApproveERC20S:execute - tx completed: %O', approveTx)
    }
    this.updateState('transfer')
    const balanceOnDestination = await mainnetChain.getERC20Balance(destToken, this.address)

    const tx = await sendTransaction(
      sChain.signer,
      erc20SConnected.exitToMainERC20,
      [this.getOriginAddress(), amountWei, { address: this.address }],
      `${this.chainName1}:erc20:exitToMainERC20`
    )

    const block = await helper.getBlockWithRetry(sChain.provider, tx.receipt.blockNumber)
    this.updateState('transferDone', tx.response.hash, block.timestamp)
    log.info('TransferERC20S2M:execute - tx completed %O', tx)
    await mainnetChain.waitERC20BalanceChange(destToken, this.address, balanceOnDestination)
    this.updateState('received')
    log.info('TransferERC20S2M:execute - tokens received on destination chain')
  }

  async preAction() {
    const checkResBalance = await checkERC20Balance(
      this.address,
      this.amount,
      this.token,
      this.sourceToken
    )
    if (!checkResBalance.res) {
      this.setAmountErrorMessage(checkResBalance.msg)
      return
    }
    this.setAmountErrorMessage(null)
  }
}
