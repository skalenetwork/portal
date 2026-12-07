import { type types } from '@/core'

// skale-few-memorable-vega: SKL and ETH are clones of dschubba's wrapped tokens
const connections: types.mp.TokenTypeMap = {
  eth: {
    eth: {
      address: '0xFff9Bf3ECe72187D80E834B4e9F06D64c876A48f',
      chains: {
        'possible-medical-dschubba': {
          clone: true
        },
        mainnet: {
          clone: true,
          hub: 'possible-medical-dschubba'
        }
      }
    }
  },
  erc20: {
    skl: {
      address: '0x5F8A1999Ca0558F79dad2886338C1983674dBccA',
      chains: {
        'possible-medical-dschubba': {
          clone: true
        },
        mainnet: {
          hub: 'possible-medical-dschubba',
          clone: true
        }
      }
    }
  }
}

export default connections
