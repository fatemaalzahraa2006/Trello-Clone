
import { createContext, useContext, useEffect, useState } from 'react'
import api from '../services/api'

const BoardsContext = createContext()

export function BoardsProvider({ children }) {
  const [boards, setBoards] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchBoards() {
      try {
        const response = await api.get('/boards')

        const { yourBoards, sharedBoards } = response.data

        setBoards([...yourBoards, ...sharedBoards])
      } catch (error) {
        console.error('Failed to fetch boards:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchBoards()
  }, [])

  return (
    <BoardsContext.Provider value={{ boards, setBoards, loading }}>
      {children}
    </BoardsContext.Provider>
  )
}

export function useBoards() {
  return useContext(BoardsContext)
}
