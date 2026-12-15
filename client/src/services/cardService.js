import api from './api'



// The backend uses _id and list; the frontend uses id and listId.
function toCard(c) {
  return {
    id: c._id,
    listId: c.list,
    title: c.title,
    description: c.description,
    position: c.position,
    dueDate: c.dueDate ? c.dueDate.slice(0, 10) : null,
    completed: c.completed,
    // Labels, assignees and comments come from M5's backend later
    //labels: [],
    labels: c.labels, // label ids
    //assignees: [],
    assignees: c.assignees, 
    comments: [],
    commentCount: 0,
  }
}

export async function fetchCards(listId) {
  const { data } = await api.get('/cards', {
    params: { list: listId },
  })
  return data.map(toCard)
}

export async function createCard(listId, title) {
  const { data } = await api.post('/cards', {
    title,
    list: listId,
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
    toList: toListId,
    newIndex,
  })
  return toCard(data)
}