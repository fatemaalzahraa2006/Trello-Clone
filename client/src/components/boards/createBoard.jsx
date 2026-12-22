
import { useState } from 'react'
import api from '../../services/api'
import './createBoard.css'

function CreateBoardModal({ onClose, onCreate }) {
  const [title, setTitle] = useState('')
  const [background, setBackground] = useState('#0079BF')
  const [creating, setCreating] = useState(false)

  const colors = [
    '#0079BF',
    '#D29034',
    '#519839',
    '#B04632',
    '#89609E',
    '#CD5A91',
    '#00AECC',
    '#838C91'
  ]

  const handleCreate = async () => {
    if (!title.trim()) {
      alert('Please enter a board title')
      return
    }

    try {
      setCreating(true)

      const response = await api.post('/boards', {
        title: title.trim(),
        background
      })

      onCreate(response.data.board)
    } catch (error) {
      console.error('Failed to create board:', error)
      alert(
        error.response?.data?.message ||
        'Failed to create board. Please try again.'
      )
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="create-board-overlay" onClick={onClose}>
      <div
        className="create-board-panel"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="create-board-header">
          <h2>Create board</h2>
          <button
            className="create-board-close"
            onClick={onClose}
            disabled={creating}
          >
            ×
          </button>
        </div>

        <div
          className="board-preview"
          style={{ background }}
        >
          <div className="preview-column" />
          <div className="preview-column" />
          <div className="preview-column" />
        </div>

        <label className="create-board-label">Background</label>

        <div className="board-colors">
          {colors.map((color) => (
            <button
              key={color}
              type="button"
              className={`board-color ${background === color ? 'selected' : ''}`}
              style={{ backgroundColor: color }}
              onClick={() => setBackground(color)}
              aria-label={`Choose ${color}`}
            />
          ))}
        </div>

        <label className="create-board-label" htmlFor="board-title">
          Board title <span>*</span>
        </label>

        <input
          id="board-title"
          className="create-board-input"
          type="text"
          placeholder="Enter board title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleCreate()
          }}
          autoFocus
        />

        <button
          className="create-board-submit"
          onClick={handleCreate}
          disabled={creating || !title.trim()}
        >
          {creating ? 'Creating...' : 'Create'}
        </button>
      </div>
    </div>
  )
}

export default CreateBoardModal
