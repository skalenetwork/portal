import { type types } from '@/core'
import dschubbaConnections from './dschubba'
import vegaConnections from './vega'

// QA devnet on Base Sepolia (proxy: 120-proxy.skalenodes.com)
export const METAPORT_CONFIG: types.mp.Config = {
  skaleNetwork: 'legacy',
  mainnetEndpoint: 'https://base-sepolia-rpc.publicnode.com/',
  chains: ['mainnet', 'possible-medical-dschubba', 'skale-few-memorable-vega'],
  tokens: {
    eth: {
      symbol: 'ETH'
    },
    skl: {
      decimals: 18,
      name: 'SKALE',
      symbol: 'SKL'
    }
  },
  connections: {
    'possible-medical-dschubba': dschubbaConnections,
    'skale-few-memorable-vega': vegaConnections,
    mainnet: {
      eth: {
        eth: {
          chains: {
            'possible-medical-dschubba': {},
            'skale-few-memorable-vega': {
              hub: 'possible-medical-dschubba'
            }
          }
        }
      },
      erc20: {
        skl: {
          address: '0xbf9ECDf68ADac0FC1F5998aF63EE87B7ed4a9600',
          chains: {
            'possible-medical-dschubba': {},
            'skale-few-memorable-vega': {
              hub: 'possible-medical-dschubba'
            }
          }
        }
      }
    }
  },
  theme: {
    mode: 'dark',
    vibrant: false,
    primary: '#93B8EC',
    background: '#000000'
  }
}
