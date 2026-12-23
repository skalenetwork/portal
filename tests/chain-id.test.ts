import { expect, test } from 'bun:test'
import { networks } from '@/core'

test('schainChainId matches known SKALE chain ids', () => {
  expect(networks.schainChainId('elated-tan-skat')).toBe(2046399126) // Europa Hub
  expect(networks.schainChainId('honorable-steel-rasalhague')).toBe(1564830818) // Calypso Hub
})
