import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Fonts ship with the game, so it looks right without reaching another site
import '@fontsource-variable/baloo-2'
import '@fontsource-variable/plus-jakarta-sans'
import './index.css'
import App from './App.tsx'
import { initAudio } from './game/audio/gameAudio'

initAudio()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
