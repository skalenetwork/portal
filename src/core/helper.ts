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
 * @file helper.ts
 * @copyright SKALE Labs 2022-Present
 */

import { formatUnits, getAddress, keccak256, toUtf8Bytes } from 'ethers'
import { types } from '.'
import * as constants from './constants'

export function isZeroAddr(address: types.AddressType): boolean {
  return address === constants.ZERO_ADDRESS
}

export function eqArrays(arr1: any[], arr2: any[]): boolean {
  return JSON.stringify(arr1) === JSON.stringify(arr2)
}

export function isMainnet(chainName: string): boolean {
  return chainName === constants.MAINNET_CHAIN_NAME
}

export function addressesEqual(address1: string, address2: string): boolean {
  return getAddress(address1) === getAddress(address2)
}

export function maxBigInt(a: bigint, b: bigint): bigint {
  return a > b ? a : b
}

export function shortAddress(address: types.AddressType | undefined): string {
  if (!address) return ''
  return `${address.slice(0, 4)}...${address.slice(-2)}`
}

function shortAmount(value: string): string {
  const [integerPart, decimalPart] = value.split('.')
  if (!decimalPart || decimalPart.length <= 5) return value
  return `${integerPart}.${decimalPart.slice(0, 2)}...${decimalPart.slice(-3)}`
}

export function shortBalance(balance: bigint | undefined, decimals?: number): string {
  if (balance === undefined) return ''
  if (balance === 0n) return '0'
  return shortAmount(formatUnits(balance, decimals ?? 18))
}

async function sleep(ms: number): Promise<any> {
  return await new Promise((resolve) => setTimeout(resolve, ms))
}

export function roundUp(num: number, decimals: number = constants.ROUNDING_DECIMALS): number {
  const factor = Math.pow(10, decimals)
  return Math.round(num * factor) / factor
}

export function divideBigInts(a: bigint, b: bigint): number {
  return Number((a * 10000n) / b) / 10000
}

type BlockProvider<TBlock extends { timestamp: number }> = {
  getBlock: (blockNumber: number) => Promise<TBlock | null>
}

export async function pollUntil<T>(
  probe: () => Promise<T>,
  done: (value: T) => boolean,
  timeoutMs: number,
  maxDelay: number = constants.DEFAULT_SLEEP,
  minDelay: number = constants.MIN_POLL_DELAY
): Promise<T | undefined> {
  const deadline = Date.now() + timeoutMs
  let delay = minDelay
  do {
    const value = await probe().catch(() => undefined)
    if (value !== undefined && done(value)) return value
    await sleep(delay)
    delay = Math.min(delay * 2, maxDelay)
  } while (Date.now() < deadline)
  return undefined
}

export async function getBlockWithRetry<TBlock extends { timestamp: number }>(
  provider: BlockProvider<TBlock>,
  blockNumber: number,
  timeoutMs = 5000
): Promise<TBlock> {
  const block = await pollUntil(
    () => provider.getBlock(blockNumber),
    (b): b is TBlock => !!b,
    timeoutMs,
    500
  )
  if (!block) throw new Error(`Failed to load block: ${blockNumber}`)
  return block
}

export function schainNameToHash(schainName: string): string {
  return keccak256(toUtf8Bytes(schainName))
}

/** Fields commonly present on errors thrown by ethers, viem and wallet providers. */
export interface ErrorLike {
  message?: string
  code?: string | number
  fault?: string
  shortMessage?: string
  reason?: string | null
  cause?: unknown
  error?: unknown
  info?: { error?: { code?: string | number; data?: { message?: string } } }
}

/** Narrows a caught `unknown` to an object whose error fields can be read safely. */
export function toErrorLike(err: unknown): ErrorLike {
  return typeof err === 'object' && err !== null ? (err as ErrorLike) : {}
}

export const USER_REJECTED_MSG = 'Transaction rejected in wallet'

const MAX_ERROR_MSG_LENGTH = 160
const MAX_ERROR_CHAIN = 10
// ethers ACTION_REJECTED, EIP-1193 userRejectedRequest
const USER_REJECTED_CODES: ReadonlyArray<string | number> = ['ACTION_REJECTED', 4001]
// some wallets (e.g. over WalletConnect) reject without code 4001
const USER_REJECTED_TEXT = /\buser (rejected|denied)\b|\b(rejected|denied) by (the )?user\b/i
// ethers appends " (action=..., info={...}, code=..., version=...)" to `message`
const ETHERS_DETAILS = /\s*\(\w+=[\s\S]*$/
const ERROR_NAME_PREFIX = /^(?:[A-Z]\w*)?Error:\s*/
// start of embedded JSON, e.g. `{"code"`, `[{"x"`, `[1,`
const JSON_START = /\s*(?:[[{]\s*)+["\d]/
const STACK_FRAME = /^at\s.*:\d+:\d+\)?$/
const HAS_LETTER = /\p{L}/u

/** The error and the errors it wraps (ethers `error`/`info.error`, `cause`), bounded and cycle-safe. */
function errorChain(err: unknown): ErrorLike[] {
  const chain: ErrorLike[] = []
  const seen = new Set<unknown>()
  const queue: unknown[] = [err]
  while (queue.length > 0 && chain.length < MAX_ERROR_CHAIN) {
    const current = queue.shift()
    if (typeof current !== 'object' || current === null || seen.has(current)) continue
    seen.add(current)
    const e = current as ErrorLike
    chain.push(e)
    queue.push(e.info?.error, e.error, e.cause)
  }
  return chain
}

/** True when the wallet user declined the request, however the wallet or library reports it. */
export function isUserRejection(err: unknown): boolean {
  if (typeof err === 'string') return USER_REJECTED_TEXT.test(err)
  return errorChain(err).some(
    (e) =>
      (e.code !== undefined && USER_REJECTED_CODES.includes(e.code)) ||
      [e.shortMessage, e.message].some((m) => typeof m === 'string' && USER_REJECTED_TEXT.test(m))
  )
}

/** One readable line from an error message: no ethers details, JSON, stack or second line. */
function cleanErrorText(raw: unknown, isFullMessage: boolean): string | undefined {
  if (typeof raw !== 'string') return undefined
  let text = isFullMessage ? raw.replace(ETHERS_DETAILS, '') : raw
  text = text.trim().split('\n')[0].trim().replace(ERROR_NAME_PREFIX, '')
  const jsonStart = text.search(JSON_START)
  if (jsonStart !== -1) text = text.slice(0, jsonStart)
  text = text.replace(/[\s:;,-]+$/, '')
  if (!HAS_LETTER.test(text) || text === '[object Object]' || STACK_FRAME.test(text)) {
    return undefined
  }
  if (text.length > MAX_ERROR_MSG_LENGTH) {
    text = text.slice(0, MAX_ERROR_MSG_LENGTH - 1).trimEnd() + '…'
  }
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/**
 * Turns a caught error into a short message to show users.
 * Wallet rejections get a fixed message; otherwise the first readable of
 * `shortMessage`, `reason` and `message`, else `fallback`.
 */
export function toErrorMessage(
  err: unknown,
  fallback: string = constants.DEFAULT_ERROR_MSG
): string {
  if (isUserRejection(err)) return USER_REJECTED_MSG
  const e = toErrorLike(err)
  // [text, isFullMessage]: only a full message carries the ethers details suffix
  const candidates: Array<[unknown, boolean]> =
    typeof err === 'string'
      ? [[err, true]]
      : [
          [e.shortMessage, false],
          [e.reason, false],
          [e.message, true]
        ]
  for (const [candidate, isFullMessage] of candidates) {
    const text = cleanErrorText(candidate, isFullMessage)
    if (text) return text
  }
  return fallback
}
