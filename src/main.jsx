import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import { initTheme } from './lib/theme.js'
import './index.css'

// Before the first paint, so the saved theme never flashes the wrong way.
initTheme()

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
