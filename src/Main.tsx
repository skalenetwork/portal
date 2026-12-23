import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import './index.css'

import { BrowserRouter } from 'react-router-dom'
import { inject } from '@vercel/analytics'
import { MetaportThemeProvider } from '@/bridge'
import { reloadOnceForStaleChunk } from './components/RouteErrorBoundary'

inject()

// a chunk from the previous deploy is gone: reload once instead of failing the navigation
window.addEventListener('vite:preloadError', (event) => {
  if (reloadOnceForStaleChunk()) event.preventDefault()
})

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <MetaportThemeProvider>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </MetaportThemeProvider>
  </React.StrictMode>
)
