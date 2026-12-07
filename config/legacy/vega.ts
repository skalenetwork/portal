import { type types } from '@/core'

// skale-few-memorable-vega: SKL is a clone of dschubba's wrapped SKL
const connections: types.mp.TokenTypeMap = {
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
