import { expect, test } from 'bun:test'
import { mesonSigningPayload } from '@/bridge/core/meson'

// shape captured from relayer.meson.fi /api/v1/swap (arb:usdc -> skale-europa:usdc)
const ENCODED = '0x0100009896809800000000007fde4d570000000000006b24a2e8929601232909'
const RECIPIENT = '0x000000000000000000000000000000000000dEaD'
const HEADER = '19457468657265756d205369676e6564204d6573736167653a0a3532'
const MESSAGE = `0x${HEADER}${ENCODED.slice(2)}000000000000000000000000000000000000dead`

test('returns the encoded swap and recipient without the signed-message prefix', () => {
  expect(mesonSigningPayload(MESSAGE, ENCODED, RECIPIENT)).toBe(
    `0x${ENCODED.slice(2)}000000000000000000000000000000000000dead`
  )
})

test('rejects a signing request for a different recipient', () => {
  const attacker = '1111111111111111111111111111111111111111'
  const message = `0x${HEADER}${ENCODED.slice(2)}${attacker}`
  expect(() => mesonSigningPayload(message, ENCODED, RECIPIENT)).toThrow()
})

test('rejects a signing request for a different swap', () => {
  const other = ENCODED.slice(0, -2) + 'ff'
  expect(() => mesonSigningPayload(MESSAGE, other, RECIPIENT)).toThrow()
})

test('rejects a message without the expected prefix', () => {
  const message = `0x${ENCODED.slice(2)}000000000000000000000000000000000000dead`
  expect(() => mesonSigningPayload(message, ENCODED, RECIPIENT)).toThrow()
})
