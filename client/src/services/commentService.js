import api from './api'

// The backend uses _id and author; the frontend uses id and authorId
function toComment(c) {
  return {
    id: c._id,
    cardId: c.card,
    authorId: c.author,
    authorName: c.authorName,
    text: c.text,
    createdAt: c.createdAt,
  }
}

export async function fetchComments(cardId) {
  const response = await api.get(`/cards/${cardId}/comments`)
  const comments = response.data.map(toComment)
  return comments
}

export async function createComment(cardId, text) {
  const response = await api.post(`/cards/${cardId}/comments`, { text: text })
  return toComment(response.data)
}

export async function updateComment(commentId, text) {
  const response = await api.put(`/comments/${commentId}`, { text: text })
  return toComment(response.data)
}

export async function deleteComment(commentId) {
  await api.delete(`/comments/${commentId}`)
}