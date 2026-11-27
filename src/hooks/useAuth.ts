import { useState, useEffect } from 'react'
import { setAccessToken, clearAccessToken } from '../lib/sheets'

const TOKEN_KEY = 'gsheets_token'
const SCOPE = 'https://www.googleapis.com/auth/spreadsheets'

export function useAuth() {
  const [token, setToken] = useState<string | null>(() => {
    const stored = localStorage.getItem(TOKEN_KEY)
    if (stored) setAccessToken(stored)
    return stored
  })

  useEffect(() => {
    const handleExpired = () => {
      localStorage.removeItem(TOKEN_KEY)
      clearAccessToken()
      setToken(null)
    }
    window.addEventListener('auth:expired', handleExpired)
    return () => window.removeEventListener('auth:expired', handleExpired)
  }, [])

  useEffect(() => {
    // Leer token del hash de URL después del redirect OAuth
    const hash = window.location.hash
    if (hash.includes('access_token=')) {
      const params = new URLSearchParams(hash.substring(1))
      const accessToken = params.get('access_token')
      if (accessToken) {
        localStorage.setItem(TOKEN_KEY, accessToken)
        setAccessToken(accessToken)
        setToken(accessToken)
        window.history.replaceState(null, '', window.location.pathname)
      }
    }
  }, [])

  useEffect(() => {
    if (token) setAccessToken(token)
  }, [token])

  const signIn = () => {
    const params = new URLSearchParams({
      client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID as string,
      redirect_uri: window.location.origin,
      response_type: 'token',
      scope: SCOPE,
      prompt: 'select_account',
    })
    window.location.href = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`
  }

  const signOut = () => {
    localStorage.removeItem(TOKEN_KEY)
    clearAccessToken()
    setToken(null)
  }

  return {
    user: token ? { token } : null,
    loading: false,
    signIn,
    signOut,
  }
}
