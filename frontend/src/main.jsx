import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Poppins is served with the app (no Google Fonts request). Only the Latin letters
// are included, and the browser downloads a weight only when a page uses it.
import '@fontsource/poppins/latin-400.css'
import '@fontsource/poppins/latin-500.css'
import '@fontsource/poppins/latin-600.css'
import '@fontsource/poppins/latin-700.css'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
