import { createContext, useContext, useEffect, useState } from 'react'
import api from '../services/api'
import { getToken, saveToken, clearToken } from '../utils/tokenStorage'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null)
  const [token, setToken] = useState(() => getToken())
  const [loading, setLoading] = useState(true)

  // Restore the session by verifying the saved token with the backend
  useEffect(() => {
    async function restoreSession() {
      const savedToken = getToken()

      if (!savedToken) {
        setLoading(false)
        return
      }

      try {
        const response = await api.get('/users/me')
        setCurrentUser(response.data.user)
        setToken(savedToken)
      } catch (error) {
        // Token may be invalid or expired
        clearToken()
        setToken(null)
        setCurrentUser(null)
      } finally {
        setLoading(false)
      }
    }

    restoreSession()
  }, [])

  // Register a new account through the backend (new accounts stay logged in)
  async function register(name, email, password) {
    const response = await api.post('/auth/register', {
      name,
      email,
      password,
    })

    const { user, token: authToken } = response.data

    saveToken(authToken, true)
    setToken(authToken)
    setCurrentUser(user)

    return user
  }

  // Log in through the backend.
  // remember = true  -> token in localStorage (persists after closing the browser)
  // remember = false -> token in sessionStorage (ends when the tab is closed)
  async function login(email, password, remember = false) {
    const response = await api.post('/auth/login', {
      email,
      password,
    })

    const { user, token: authToken } = response.data

    saveToken(authToken, remember)
    setToken(authToken)
    setCurrentUser(user)

    return user
  }

  // Log out (client-side only: the JWT is stateless, so no request is needed)
  function logout() {
    clearToken()
    setToken(null)
    setCurrentUser(null)
  }

  // Update the profile in MongoDB
  async function updateUser(updatedData) {
    const response = await api.put('/users/me', updatedData)

    const updatedUser = response.data.user

    setCurrentUser(updatedUser)

    return updatedUser
  }

  const value = {
    currentUser,
    token,
    isAuthenticated: Boolean(currentUser && token),
    loading,
    login,
    register,
    logout,
    updateUser,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}