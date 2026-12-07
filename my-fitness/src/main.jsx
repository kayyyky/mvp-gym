import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { loadTransparencyPreference } from './features/settings/transparencyPreference.js'
import { initGlobalHaptics } from './utils/haptics.js'

loadTransparencyPreference()
initGlobalHaptics()

// Garante resposta imediata de estados :active no Safari iOS
if (typeof document !== 'undefined') {
  document.addEventListener('touchstart', () => {}, { passive: true })
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
