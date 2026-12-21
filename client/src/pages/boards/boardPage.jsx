import { useEffect } from 'react'
import { onBoardEvent } from '../../hooks/useBoardSocket'
import api from '../../services/api'
import BoardCanvas from '../../components/board/BoardCanvas'
import { useAuth } from '../../context/AuthContext'
import BoardHeader from '../../components/boards/BoardHeader'
import { useParams, useNavigate } from 'react-router-dom'
import { useBoards } from '../../context/BoardsContext'
import { BoardProvider } from '../../context/BoardContext'
import FilterBar from '../../components/board/FilterBar'

function BoardPage() {
  const { currentUser } = useAuth()
  const { boardId } = useParams()
  const navigate = useNavigate()

  const { boards, setBoards, loading } = useBoards()
  useEffect(() => {
  if (!boardId) return

  const isCurrentBoard = (payload) =>
    String(payload?.boardId) === String(boardId)

  // Another user renamed this board
  const stopUpdated = onBoardEvent('board:updated', (payload) => {
    if (!isCurrentBoard(payload)) return

    setBoards((prev) =>
      prev.map((b) =>
        String(b._id) === String(boardId)
          ? { ...b, title: payload.title }
          : b
      )
    )
  })

  // Someone invited or removed a member
  const stopMembersUpdated = onBoardEvent(
    'board:members-updated',
    async (payload) => {
      if (!isCurrentBoard(payload)) return

      try {
        const response = await api.get(`/boards/${boardId}/members`)

        setBoards((prev) =>
          prev.map((b) =>
            String(b._id) === String(boardId)
              ? { ...b, members: response.data.members }
              : b
          )
        )
      } catch (error) {
        console.error('Could not refresh board members:', error)
      }
    }
  )

  // The board was deleted
  const stopDeleted = onBoardEvent('board:deleted', (payload) => {
    if (!isCurrentBoard(payload)) return

    setBoards((prev) =>
      prev.filter((b) => String(b._id) !== String(boardId))
    )

    navigate('/boards')
  })

  // The current user was removed from this board
  const stopRevoked = onBoardEvent(
    'board-access-revoked',
    (payload) => {
      if (!isCurrentBoard(payload)) return

      setBoards((prev) =>
        prev.filter((b) => String(b._id) !== String(boardId))
      )

      navigate('/boards')
    }
  )

  return () => {
    stopUpdated()
    stopMembersUpdated()
    stopDeleted()
    stopRevoked()
  }
}, [boardId, setBoards, navigate])
  if (loading) {
    return <p>Loading board...</p>
  }

  // Find board using its MongoDB ID
  const board = boards.find(
  (board) => String(board._id) === String(boardId)
)

  if (!board) {
    return (
      <div style={{ padding: '40px', textAlign: 'center' }}>
        <h1>Board Not Found</h1>
        <p>This board doesn't exist or may have been deleted.</p>

        <button onClick={() => navigate('/boards')}>
          Back to Boards
        </button>
      </div>
    )
  }

  // Check whether the current user has access
  // Check whether the current user has access
const currentUserId = currentUser?._id || currentUser?.id

const getUserId = (user) =>
  typeof user === 'object' ? user?._id : user

const hasAccess =
  getUserId(board.owner) === currentUserId ||
  board.members?.some(
    (member) => getUserId(member) === currentUserId
  )

  if (!hasAccess) {
    return (
      <div style={{ padding: '40px', textAlign: 'center' }}>
        <h1>Access Denied</h1>
        <p>You don't have permission to view this board.</p>

        <button onClick={() => navigate('/boards')}>
          Back to Boards
        </button>
      </div>
    )
  }

  // Update board title
  const handleUpdateTitle = async (newTitle) => {
    try {
      await api.put(`/boards/${boardId}`, {
        title: newTitle
      })

      setBoards((prevBoards) =>
        prevBoards.map((b) =>
          b._id === boardId
            ? { ...b, title: newTitle }
            : b
        )
      )
    } catch (error) {
      console.error('Failed to update board title:', error)

      alert(
        error.response?.data?.message ||
        'Failed to update board title.'
      )
    }
  }

  // Invite a member
  const handleAddMember = async (email) => {
    try {
      await api.post(`/boards/${boardId}/members`, {
        email: email.trim()
      })

      const response = await api.get(
        `/boards/${boardId}/members`
      )

      const updatedMembers = response.data.members

      setBoards((prevBoards) =>
        prevBoards.map((b) =>
          b._id === boardId
            ? { ...b, members: updatedMembers }
            : b
        )
      )

      alert('Member invited successfully!')
    } catch (error) {
      console.error('Failed to invite member:', error)

      alert(
        error.response?.data?.message ||
        'Failed to invite member.'
      )
    }
  }

  // Remove a member
  const handleRemoveMember = async (memberId) => {
    try {
      await api.delete(
        `/boards/${boardId}/members/${memberId}`
      )

      const response = await api.get(
        `/boards/${boardId}/members`
      )

      const updatedMembers = response.data.members

      setBoards((prevBoards) =>
        prevBoards.map((b) =>
          b._id === boardId
            ? { ...b, members: updatedMembers }
            : b
        )
      )

      alert('Member removed successfully!')
    } catch (error) {
      console.error('Failed to remove member:', error)

      alert(
        error.response?.data?.message ||
        'Failed to remove member.'
      )
    }
  }

  // Delete board
  const handleDeleteBoard = async () => {
    try {
      await api.delete(`/boards/${boardId}`)

      setBoards((prevBoards) =>
        prevBoards.filter((b) => b._id !== boardId)
      )

      navigate('/boards')
    } catch (error) {
      console.error('Failed to delete board:', error)

      alert(
        error.response?.data?.message ||
        'Failed to delete board.'
      )
    }
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: board.background,
        padding: '24px',
        color: 'white'
      }}
    >
      <BoardHeader
        board={board}
        onUpdateTitle={handleUpdateTitle}
        onAddMember={handleAddMember}
        onRemoveMember={handleRemoveMember}
        onDeleteBoard={handleDeleteBoard}
      />

      <BoardProvider boardId={board._id}>
        <FilterBar />
        <BoardCanvas boardId={board._id} />
      </BoardProvider>
    </div>
  )
}

export default BoardPage
