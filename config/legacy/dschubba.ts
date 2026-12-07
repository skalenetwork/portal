import { type types } from '@/core'

// possible-medical-dschubba: hub between Base Sepolia and vega
const connections: types.mp.TokenTypeMap = {
  erc20: {
    skl: {
      address: '0x2E25d97e07F8CA1bF1206AEdb39D301f87c8D881',
      chains: {
        mainnet: {
          clone: true
        },
        'skale-few-memorable-vega': {
          wrapper: '0x67BC5017303e98f0bEC7B72bF49eD4aA70121D5f'
        }
      }
    }
  }
}

export default connections
