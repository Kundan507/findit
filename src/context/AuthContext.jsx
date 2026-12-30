import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(undefined) // undefined = still checking
  const [profile, setProfile] = useState(null)
  const [error, setError] = useState('')
  const userId = session?.user?.id

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next))
    return () => data.subscription.unsubscribe()
  }, [])

  const loadProfile = useCallback(async () => {
    if (!userId) return setProfile(null)
    const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).single()
    setError(error?.message ?? '')
    setProfile(data)
  }, [userId])

  useEffect(() => { loadProfile() }, [loadProfile])

  const mine = profile?.id === userId ? profile : null
  const value = {
    user: session?.user ?? null,
    profile: mine,
    isAdmin: mine?.role === 'admin' && !mine.is_blocked,
    loading: session === undefined || Boolean(userId && !mine && !error),
    profileError: error,
    reloadProfile: loadProfile,
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
