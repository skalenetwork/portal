import { describe, expect, test } from 'bun:test'
import { makeError } from 'ethers'
import { BaseError, UserRejectedRequestError } from 'viem'
import { helper, constants } from '@/core'

const { toErrorMessage, isUserRejection, USER_REJECTED_MSG } = helper

const ethersRejection = () =>
  makeError('user rejected action', 'ACTION_REJECTED', {
    action: 'sendTransaction',
    reason: 'rejected',
    info: { error: { code: 4001, message: 'User rejected the request.' } }
  })

const ethersRevert = () =>
  makeError('execution reverted: "Not enough credits"', 'CALL_EXCEPTION', {
    action: 'estimateGas',
    data: '0x08c379a0',
    reason: 'Not enough credits',
    transaction: { to: '0x0000000000000000000000000000000000000001', data: '0x' },
    invocation: null,
    revert: null
  })

const ethersCoalesce = () =>
  makeError('could not coalesce error', 'UNKNOWN_ERROR', {
    error: { code: -32603, message: 'Internal JSON-RPC error.' },
    payload: { method: 'eth_sendTransaction', params: [{ to: '0x1' }] }
  })

// every output must be one short readable line: no JSON, stack or ethers details
function message(err: unknown, fallback?: string): string {
  const msg = toErrorMessage(err, fallback)
  expect(msg).not.toContain('\n')
  expect(msg).not.toMatch(/[{}[\]]/)
  expect(msg).not.toMatch(/\bat\s.*:\d+:\d+/)
  expect(msg).not.toMatch(/version=|code=/)
  expect(msg).toMatch(/\p{L}/u)
  expect(msg.length).toBeLessThanOrEqual(160)
  return msg
}

describe('isUserRejection', () => {
  test('detects ethers ACTION_REJECTED', () => {
    expect(isUserRejection(ethersRejection())).toBe(true)
  })

  test('detects EIP-1193 code 4001', () => {
    expect(isUserRejection({ code: 4001, message: 'Request rejected' })).toBe(true)
  })

  test('detects 4001 nested in info.error', () => {
    expect(isUserRejection({ code: 'UNKNOWN_ERROR', info: { error: { code: 4001 } } })).toBe(true)
  })

  test('detects a rejection in the cause chain', () => {
    const viemRejection = new UserRejectedRequestError(new Error('denied'))
    const wrapped = new Error('Transaction failed', { cause: viemRejection })
    expect(isUserRejection(new Error('outer', { cause: wrapped }))).toBe(true)
  })

  test('detects wallets that only say so in text', () => {
    expect(
      isUserRejection(new Error('MetaMask Tx Signature: User denied transaction signature.'))
    ).toBe(true)
    expect(isUserRejection('Request rejected by the user')).toBe(true)
    // a bare ethers message whose code was lost
    expect(message({ message: ethersRejection().message, code: 'OTHER' })).toBe(USER_REJECTED_MSG)
  })

  test('ignores other errors', () => {
    expect(isUserRejection(ethersRevert())).toBe(false)
    expect(isUserRejection(new Error('user balance too low'))).toBe(false)
    expect(isUserRejection(undefined)).toBe(false)
  })

  test('survives cyclic causes', () => {
    const err: { message: string; cause?: unknown } = { message: 'loop' }
    err.cause = err
    expect(isUserRejection(err)).toBe(false)
    expect(message(err)).toBe('Loop')
  })
})

describe('toErrorMessage', () => {
  test('rejections get a fixed message', () => {
    expect(message(ethersRejection())).toBe(USER_REJECTED_MSG)
    expect(message(new UserRejectedRequestError(new Error('denied')))).toBe(USER_REJECTED_MSG)
    expect(message({ code: 4001 })).toBe(USER_REJECTED_MSG)
  })

  test('prefers shortMessage over reason and message', () => {
    expect(message(ethersRevert())).toBe('Execution reverted: "Not enough credits"')
    expect(message(new BaseError('Something failed in viem', { details: 'x' }))).toBe(
      'Something failed in viem'
    )
  })

  test('falls back to reason, then message', () => {
    expect(message({ reason: 'Not enough credits', message: 'ignored' })).toBe('Not enough credits')
    expect(message({ shortMessage: '', reason: null, message: 'plain failure' })).toBe(
      'Plain failure'
    )
  })

  test('strips ethers details from a bare message', () => {
    expect(message({ message: ethersCoalesce().message })).toBe('Could not coalesce error')
  })

  test('keeps parentheses in shortMessage and reason', () => {
    expect(message({ shortMessage: 'execution reverted: "Slippage exceeded (min=5)"' })).toBe(
      'Execution reverted: "Slippage exceeded (min=5)"'
    )
    expect(message({ reason: 'Slippage exceeded (min=5)' })).toBe('Slippage exceeded (min=5)')
  })

  test('drops stack frames and extra lines', () => {
    expect(message({ message: 'Something broke\n    at foo (app.js:1:2)' })).toBe('Something broke')
    expect(message('Error: boom\n    at x (a.js:1:1)')).toBe('Boom')
    expect(message(new TypeError('Failed to fetch'))).toBe('Failed to fetch')
    expect(message({ message: '    at foo (app.js:1:2)' })).toBe(constants.DEFAULT_ERROR_MSG)
  })

  test('keeps ordinary text that starts with "at"', () => {
    expect(message({ message: 'at least 1 SKL required' })).toBe('At least 1 SKL required')
  })

  test('never returns JSON', () => {
    expect(message('{"jsonrpc":"2.0","error":{"code":-32000,"message":"x"}}')).toBe(
      constants.DEFAULT_ERROR_MSG
    )
    expect(message('[{"code":-32000}]')).toBe(constants.DEFAULT_ERROR_MSG)
    expect(message('[1,2,3]')).toBe(constants.DEFAULT_ERROR_MSG)
    expect(message(new Error('Request failed: {"code":-32603,"message":"internal"}'))).toBe(
      'Request failed'
    )
    expect(message(new Error('Bad response: [{"x":1}]'))).toBe('Bad response')
  })

  test('caps long messages', () => {
    const msg = message(new Error('a'.repeat(500)))
    expect(msg.length).toBeLessThanOrEqual(160)
    expect(msg.endsWith('…')).toBe(true)
  })

  test('uses the fallback when nothing is readable', () => {
    expect(message(undefined)).toBe(constants.DEFAULT_ERROR_MSG)
    expect(message(null)).toBe(constants.DEFAULT_ERROR_MSG)
    expect(message(42)).toBe(constants.DEFAULT_ERROR_MSG)
    expect(message({})).toBe(constants.DEFAULT_ERROR_MSG)
    expect(message({ message: { nested: true } })).toBe(constants.DEFAULT_ERROR_MSG)
    expect(message({ message: '[object Object]' })).toBe(constants.DEFAULT_ERROR_MSG)
    expect(message(new Error(''), 'Transaction failed')).toBe('Transaction failed')
  })
})
