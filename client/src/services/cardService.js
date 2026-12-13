import api from './api'

// Temporary: the board still uses fake list ids (l1, l2) but the backend
// needs real ids. We translate until the lists exist in the database.
const LIST_IDS = {
  l1: '507f1f77bcf86cd799439011',
  l2: '507f1f77bcf86cd799439012',
}
const toServerList = (id) => LIST_IDS[id] || id
const toFrontendList = (id) =>
  Object.keys(LIST_IDS).find((k) => LIST_IDS[k] === id) || id

// The backend uses _id and list; the frontend uses id and listId.
function toCard(c) {
  return {
    id: c._id,
    listId: toFrontendList(c.list),
    title: c.title,
    description: c.description,
    position: c.position,
    dueDate: c.dueDate ? c.dueDate.slice(0, 10) : null,
    completed: c.completed,
    // Labels, assignees and comments come from M5's backend later
    labels: [],
    assignees: [],
    commentCount: 0,
  }
}

export async function fetchCards(listId) {
  const { data } = await api.get('/cards', {
    params: { list: toServerList(listId) },
  })
  return data.map(toCard)
}

export async function createCard(listId, title) {
  const { data } = await api.post('/cards', {
    title,
    list: toServerList(listId),
  })
  return toCard(data)
}

export async function updateCard(id, changes) {
  const { data } = await api.put(`/cards/${id}`, changes)
  return toCard(data)
}

export async function deleteCard(id) {
  await api.delete(`/cards/${id}`)
}

export async function moveCard(id, toListId, newIndex) {
  const { data } = await api.put(`/cards/${id}/move`, {
    toList: toServerList(toListId),
    newIndex,
  })
  return toCard(data)
}