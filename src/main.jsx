import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
const BlogsPage = React.lazy(() => import('./components/BlogsPage.jsx'))
const isBlogsRoute = /^\/blogs(?:\/|$)/.test(window.location.pathname)
import './index.css'
import './homepage.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {isBlogsRoute ? <React.Suspense fallback={<div style={{minHeight:'100vh',background:'#06131c',color:'#d5eaf4',padding:'120px 32px'}}>Loading blogs…</div>}><BlogsPage /></React.Suspense> : <App />}
  </React.StrictMode>,
)

import './full-theme.css'

import './flight-theme.css'
