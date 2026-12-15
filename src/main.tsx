import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { applyThemeClass, getInitialTheme } from './hooks/useTheme'
import './index.css'

applyThemeClass(getInitialTheme())

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
