
import { useState } from 'react'
import api from '../../services/api'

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
    <div>
      <h2>Create board</h2>

      <input
        type="text"
        placeholder="Enter board title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />

      <div>
        <h3>Background</h3>

        <div style={{ display: 'flex', gap: '10px' }}>
          {colors.map((color) => (
            <button
              key={color}
              onClick={() => setBackground(color)}
              style={{
                backgroundColor: color,
                width: '40px',
                height: '40px',
                border: background === color ? '3px solid black' : 'none',
                cursor: 'pointer'
              }}
            />
          ))}
        </div>
      </div>

      <button onClick={handleCreate} disabled={creating}>
        {creating ? 'Creating...' : 'Create'}
      </button>

      <button onClick={onClose} disabled={creating}>
        Cancel
      </button>
    </div>
  )
}

export default CreateBoardModal
