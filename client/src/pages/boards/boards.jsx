
import { useAuth } from '../../context/AuthContext'
import { useBoards } from '../../context/BoardsContext'
import BoardCard from '../../components/boards/BoardCard'

function Boards() {
  const { boards, loading } = useBoards()
  const { currentUser } = useAuth()

  const currentUserId = currentUser?._id || currentUser?.id

  const getId = (value) => {
    return typeof value === 'object' ? value?._id : value
  }

  const yourBoards = boards.filter(
    (board) => getId(board.owner) === currentUserId
  )

  const sharedBoards = boards.filter(
    (board) =>
      getId(board.owner) !== currentUserId &&
      board.members?.some(
        (member) => getId(member) === currentUserId
      )
  )

  if (loading) {
    return <p>Loading boards...</p>
  }

  return (
    <div style={{ padding: '24px' }}>
      <h1>Your boards</h1>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
          gap: '16px'
        }}
      >
        {yourBoards.length === 0 ? (
          <p>You haven't created any boards yet.</p>
        ) : (
          yourBoards.map((board) => (
            <BoardCard
              key={board._id}
              id={board._id}
              title={board.title}
              background={board.background}
            />
          ))
        )}
      </div>

      <h2>Shared with you</h2>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
          gap: '16px'
        }}
      >
        {sharedBoards.length === 0 ? (
          <p>No boards have been shared with you yet.</p>
        ) : (
          sharedBoards.map((board) => (
            <BoardCard
              key={board._id}
              id={board._id}
              title={board.title}
              background={board.background}
            />
          ))
        )}
      </div>
    </div>
  )
}

export default Boards
