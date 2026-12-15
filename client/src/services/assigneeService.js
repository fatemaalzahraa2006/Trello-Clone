import api from './api'


function toMember(m) {
  return {
    id: m._id,
    name: m.name,
    email: m.email,
    avatar: m.avatar,
  }
}

export async function fetchBoardMembers(boardId) {
  const response = await api.get(`/boards/${boardId}/members`)
  const members = response.data.members.map(toMember)
  return members
}

export async function addAssignee(cardId, userId) {
  await api.post(`/cards/${cardId}/assignees/${userId}`)
}

export async function removeAssignee(cardId, userId) {
  await api.delete(`/cards/${cardId}/assignees/${userId}`)
}