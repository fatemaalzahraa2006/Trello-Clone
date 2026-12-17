
import { useState } from 'react'
import { Outlet, useNavigate } from 'react-router-dom'
import Navbar from './navbar'
import CreateBoardModal from '../boards/createBoard'
import { useBoards } from '../../context/BoardsContext'

function AppLayout() {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const { setBoards } = useBoards()
  const navigate = useNavigate()

  const handleCreate = (newBoard) => {
    setBoards((prevBoards) => [...prevBoards, newBoard])
    setIsCreateModalOpen(false)
    navigate(`/boards/${newBoard._id}`)
  }

  return (
    <>
      <Navbar onCreateClick={() => setIsCreateModalOpen(true)} />

      <main>
        <Outlet />
      </main>

      {isCreateModalOpen && (
        <CreateBoardModal
          onClose={() => setIsCreateModalOpen(false)}
          onCreate={handleCreate}
        />
      )}
    </>
  )
}

export default AppLayout
