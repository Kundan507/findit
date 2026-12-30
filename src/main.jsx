import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { AuthProvider } from './context/AuthContext'
import { isConfigured } from './lib/supabase'
import './index.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {isConfigured ? (
      <AuthProvider><App /></AuthProvider>
    ) : (
      <main className="mx-auto max-w-lg p-8">
        <h1 className="text-2xl font-extrabold">Connect Supabase to start</h1>
        <p className="mt-3">Copy <code>.env.example</code> to <code>.env</code>, add your project URL and public key, then restart the dev server. See README.md.</p>
      </main>
    )}
  </StrictMode>,
)
