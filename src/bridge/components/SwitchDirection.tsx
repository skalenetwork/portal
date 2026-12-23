import { useRef, useState } from 'react'

import IconButton from '@mui/material/IconButton'
import { ArrowDown, ArrowDownUp } from 'lucide-react'

import { useMetaportTheme } from './MetaportProvider'
import { useMetaportStore } from '../store/MetaportStore'

export default function SwitchDirection() {
  const myElement = useRef<HTMLDivElement | null>(null)

  const metaportTheme = useMetaportTheme()

  const chainName1 = useMetaportStore((state) => state.chainName1)
  const chainName2 = useMetaportStore((state) => state.chainName2)
  const setChainName1 = useMetaportStore((state) => state.setChainName1)
  const setChainName2 = useMetaportStore((state) => state.setChainName2)

  const appName1 = useMetaportStore((state) => state.appName1)
  const appName2 = useMetaportStore((state) => state.appName2)
  const setAppName1 = useMetaportStore((state) => state.setAppName1)
  const setAppName2 = useMetaportStore((state) => state.setAppName2)

  const token = useMetaportStore((state) => state.token)

  const startOver = useMetaportStore((state) => state.startOver)
  const loading = useMetaportStore((state) => state.loading)
  const transferInProgress = useMetaportStore((state) => state.transferInProgress)
  const [hovered, setHovered] = useState(false)

  async function doSwitch() {
    const element = myElement.current
    const rotate = () => {
      if (element) {
        element.classList.add('spin')
        setTimeout(() => {
          element.classList.remove('spin')
        }, 400)
      }
    }
    rotate()
    const chain1 = chainName1
    const app1 = appName1
    await setChainName1(chainName2)
    setAppName1(appName2)
    await setChainName2(chain1, token ?? undefined)
    setAppName2(app1)
    startOver()
  }

  return (
    <div className="relative flex justify-center">
      <div className="flex grow"></div>
      <div
        className="flex justify-center items-center bg-background! p-2.5 -my-5 z-30 rounded-full"
        ref={myElement}
      >
        <IconButton
          size="medium"
          color="primary"
          className="bg-foreground! text-accent! hover-tint"
          style={{
            backgroundColor: metaportTheme.primary,
            borderColor: metaportTheme.background,
            zIndex: metaportTheme.zIndex
          }}
          disabled={loading || transferInProgress}
          onClick={doSwitch}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
        >
          {hovered ? (
            <ArrowDownUp className="text-accent" size={17} />
          ) : (
            <ArrowDown className="text-accent" size={17} />
          )}
        </IconButton>
      </div>
      <div className="flex grow"></div>
    </div>
  )
}
