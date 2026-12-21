
import { createContext, useContext, useEffect, useState } from 'react'
import api from '../services/api'
import { useAuth } from './AuthContext'
import { onBoardEvent, useSocketConnection } from '../hooks/useBoardSocket'
const BoardsContext = createContext()

export function BoardsProvider({ children }) {
  const [boards, setBoards] = useState([])
  const [loading, setLoading] = useState(true)

  const { currentUser } = useAuth()
  const userId = currentUser?._id || currentUser?.id
useSocketConnection(Boolean(userId))
useEffect(() => {
  if (!userId) {
    setBoards([])
    setLoading(false)
    return
  }

  let cancelled = false

  const fetchBoards = async () => {
    try {
      const response = await api.get('/boards')
      const { yourBoards = [], sharedBoards = [] } = response.data

      if (!cancelled) {
        setBoards([...yourBoards, ...sharedBoards])
      }
    } catch (error) {
      if (!cancelled) {
        console.error('Failed to fetch boards:', error)
        setBoards([])
      }
    } finally {
      if (!cancelled) {
        setLoading(false)
      }
    }
  }

  setLoading(true)
  setBoards([])

  // Initial fetch
  fetchBoards()

  // Refresh whenever the server tells this user that their boards changed
  const stopListening = onBoardEvent('boards:refresh', fetchBoards)

  return () => {
    cancelled = true
    stopListening()
  }
}, [userId])

  return (
    <BoardsContext.Provider value={{ boards, setBoards, loading }}>
      {children}
    </BoardsContext.Provider>
  )
}

export function useBoards() {
  return useContext(BoardsContext)
}
