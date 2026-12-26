import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import api from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('eventsphere_user')
      return saved ? JSON.parse(saved) : null
    } catch {
      return null
    }
  })
  const [loading, setLoading] = useState(true)

  const refreshProfile = useCallback(async () => {
    const token = localStorage.getItem('eventsphere_access')
    if (!token) {
      setUser(null)
      setLoading(false)
      return null
    }
    try {
      const res = await api.get('/auth/profile/')
      setUser(res.data.user)
      localStorage.setItem('eventsphere_user', JSON.stringify(res.data.user))
      return res.data.user
    } catch {
      localStorage.removeItem('eventsphere_access')
      localStorage.removeItem('eventsphere_refresh')
      localStorage.removeItem('eventsphere_user')
      setUser(null)
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refreshProfile()
  }, [refreshProfile])

  const login = async (email, password) => {
    const res = await api.post('/auth/login/', { email, password })
    const { tokens, user: userData } = res.data
    localStorage.setItem('eventsphere_access', tokens.access)
    localStorage.setItem('eventsphere_refresh', tokens.refresh)
    localStorage.setItem('eventsphere_user', JSON.stringify(userData))
    setUser(userData)
    return userData
  }

  const register = async (payload) => {
    const res = await api.post('/auth/register/', payload)
    const { tokens, user: userData } = res.data
    localStorage.setItem('eventsphere_access', tokens.access)
    localStorage.setItem('eventsphere_refresh', tokens.refresh)
    localStorage.setItem('eventsphere_user', JSON.stringify(userData))
    setUser(userData)
    return userData
  }

  const logout = async () => {
    const refresh = localStorage.getItem('eventsphere_refresh')
    try {
      if (refresh) {
        await api.post('/auth/logout/', { refresh })
      }
    } catch {
      // Ignore logout network error
    } finally {
      localStorage.removeItem('eventsphere_access')
      localStorage.removeItem('eventsphere_refresh')
      localStorage.removeItem('eventsphere_user')
      setUser(null)
    }
  }

  const updateUserState = (updatedUser) => {
    setUser(updatedUser)
    localStorage.setItem('eventsphere_user', JSON.stringify(updatedUser))
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: !!user,
        isStudent: user?.role === 'student',
        isOrganizer: user?.role === 'organizer',
        isAdmin: user?.role === 'admin',
        login,
        register,
        logout,
        refreshProfile,
        updateUserState,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
