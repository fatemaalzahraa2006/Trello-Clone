
import { useAuth } from '../../context/AuthContext'
import { useState, useEffect } from 'react'
import './BoardHeader.css'

function BoardHeader({
  board,
  onUpdateTitle,
  onAddMember,
  onRemoveMember,
  onDeleteBoard
}) {
  const [isEditing, setIsEditing] = useState(false)
  const [title, setTitle] = useState(board.title)
  const [isShareOpen, setIsShareOpen] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [isCancelling, setIsCancelling] = useState(false)

  const { currentUser } = useAuth()

  const members = board.members || []

  const getId = (user) =>
    typeof user === 'object' ? user?._id : user

  const ownerId = getId(board.owner)
  const currentUserId = currentUser?._id || currentUser?.id
  const isOwner = ownerId === currentUserId

  useEffect(() => {
    setTitle(board.title)
  }, [board.title])

  const handleSave = () => {
    const trimmedTitle = title.trim()

    if (!trimmedTitle || trimmedTitle.length > 100) {
      setTitle(board.title)
      setIsEditing(false)
      return
    }

    if (trimmedTitle !== board.title) {
      onUpdateTitle(trimmedTitle)
    }

    setIsEditing(false)
  }

  const handleBlur = () => {
    if (isCancelling) {
      setIsCancelling(false)
      return
    }

    handleSave()
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleSave()
    }

    if (e.key === 'Escape') {
      setIsCancelling(true)
      setTitle(board.title)
      setIsEditing(false)
    }
  }

  const handleInvite = () => {
    const email = inviteEmail.trim().toLowerCase()

    if (!email) {
      alert('Please enter an email address')
      return
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      alert('Please enter a valid email address')
      return
    }

    if (
      members.some(
        (member) => member.email?.toLowerCase() === email
      )
    ) {
      alert('This person is already a member')
      return
    }

    onAddMember(email)
    setInviteEmail('')
  }

  return (
    <>
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}
      >
        {isEditing ? (
          <input
            autoFocus
            maxLength={100}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
          />
        ) : (
          <h1
            onClick={() => {
              if (isOwner) {
                setIsEditing(true)
              }
            }}
            style={{ cursor: isOwner ? 'pointer' : 'default' }}
          >
            {board.title}
          </h1>
        )}

        <div style={{ display: 'flex', gap: '8px' }}>
          {members.map((member) => (
            <div
              key={getId(member)}
              title={member.name}
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                backgroundColor: 'white',
                color: '#333',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 'bold'
              }}
            >
              {member.name?.[0]?.toUpperCase() || '?'}
            </div>
          ))}

          
<button
  className="board-action-button share-button"
  onClick={() => setIsShareOpen(true)}
>
  <span>＋</span> Share
</button>

{isOwner && (
  <button
    className="board-action-button"
    onClick={() => setIsSettingsOpen(true)}
  >
    <span>⚙</span> Settings
  </button>
)}

        </div>
      </header>

      
{isSettingsOpen && isOwner && (
  <div
    className="settings-overlay"
    onClick={() => setIsSettingsOpen(false)}
  >
    <div
      className="settings-modal"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="settings-header">
        <h2>Board settings</h2>
        <button
          className="settings-close"
          onClick={() => setIsSettingsOpen(false)}
        >
          ×
        </button>
      </div>

      <div className="settings-content">
        <h3>Board management</h3>
        <p>Manage your board and its settings.</p>

        <div className="settings-delete-row">
          <div>
            <strong>Delete board</strong>
            <p>This will permanently delete this board.</p>
          </div>

          <button
            className="settings-delete-button"
            onClick={() => {
              setIsSettingsOpen(false)
              setShowDeleteConfirm(true)
            }}
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  </div>
)}


      {showDeleteConfirm && isOwner && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            backgroundColor: 'rgba(0, 0, 0, 0.6)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 1000
          }}
        >
          <div
            style={{
              backgroundColor: 'white',
              color: '#172b4d',
              padding: '24px',
              borderRadius: '10px',
              width: '350px',
              maxWidth: '90%'
            }}
          >
            <h2>Delete this board?</h2>

            <p>
              This action cannot be undone.
              Are you sure you want to delete this board?
            </p>

            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: '10px',
                marginTop: '24px'
              }}
            >
              <button onClick={() => setShowDeleteConfirm(false)}>
                Cancel
              </button>

              <button
                onClick={onDeleteBoard}
                style={{
                  backgroundColor: '#d32f2f',
                  color: 'white',
                  border: 'none',
                  padding: '8px 12px',
                  borderRadius: '4px',
                  cursor: 'pointer'
                }}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {isShareOpen && (
        <div
          className="share-overlay"
          onClick={() => setIsShareOpen(false)}
        >
          <div
            className="share-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="share-header">
              <h2>Share board</h2>

              <button
                className="share-close"
                onClick={() => setIsShareOpen(false)}
                aria-label="Close share window"
              >
                ×
              </button>
            </div>

            {isOwner && (
              <div className="share-invite">
                <input
                  type="email"
                  placeholder="Email address"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      handleInvite()
                    }
                  }}
                />

                <button onClick={handleInvite}>
                  Share
                </button>
              </div>
            )}

            <div className="share-members-title">
              <h3>Board members</h3>
              <span>{members.length}</span>
            </div>

            <div className="share-members-list">
              {members.map((member) => {
                const memberId = getId(member)
                const isMemberOwner = memberId === ownerId

                return (
                  <div className="share-member" key={memberId}>
                    <div className="share-avatar">
                      {member.name?.[0]?.toUpperCase() || '?'}
                    </div>

                    <div className="share-member-info">
                      <strong>{member.name}</strong>
                      <span>{member.email}</span>
                    </div>

                    {isMemberOwner ? (
                      <span className="share-role">Owner</span>
                    ) : (
                      isOwner && (
                        <button
                          className="share-remove"
                          onClick={() => {
                            const confirmed = window.confirm(
                              `Are you sure you want to remove ${member.name}?`
                            )

                            if (confirmed) {
                              onRemoveMember(memberId)
                            }
                          }}
                        >
                          Remove
                        </button>
                      )
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default BoardHeader
