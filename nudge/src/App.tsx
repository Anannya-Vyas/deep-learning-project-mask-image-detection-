import { BrowserRouter } from 'react-router-dom'
import { GameStateProvider } from './context/GameStateContext'
import { AppRouter } from './router/AppRouter'
import { useEffect } from 'react'
import { preloadFoodIndex } from './food/foodSearch'

function AppInit() {
  useEffect(() => {
    // Preload food index on startup
    preloadFoodIndex().catch(console.error)

    // Register Service Worker
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(console.error)
    }
  }, [])

  return <AppRouter />
}

export default function App() {
  return (
    <BrowserRouter>
      <GameStateProvider>
        <AppInit />
      </GameStateProvider>
    </BrowserRouter>
  )
}
