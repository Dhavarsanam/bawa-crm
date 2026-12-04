import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import 'bootstrap/dist/css/bootstrap.min.css'
import 'bootstrap-icons/font/bootstrap-icons.css'
import '@fontsource-variable/manrope'
import '@fontsource-variable/playfair-display'
import './styles.css'
import App from './App.jsx'
import { StoreProvider } from './store.jsx'

createRoot(document.getElementById('root')).render(
  <HashRouter><StoreProvider><App /></StoreProvider></HashRouter>
)

// Keep the splash up for about 2 seconds from page start, then fade it out.
const splash = document.getElementById('splash')
setTimeout(() => {
  splash?.classList.add('hide')
  setTimeout(() => splash?.remove(), 600)
}, Math.max(0, 2000 - performance.now()))
