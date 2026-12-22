import api from './api'

// The backend uses _id; the frontend uses id
function toLabel(l) {
  return {
    id: l._id,
    name: l.name,
    color: l.color,
  }
}

export async function fetchLabels(boardId) {
  const response = await api.get(`/boards/${boardId}/labels`)
  const labels = response.data.map(toLabel)
  return labels
}

export async function createLabel(boardId, name, color) {
  const response = await api.post(`/boards/${boardId}/labels`, { name: name, color: color })
  return toLabel(response.data)
}

export async function updateLabel(labelId, changes) {
  const response = await api.put(`/labels/${labelId}`, changes)
  return toLabel(response.data)
}

export async function deleteLabel(labelId) {
  await api.delete(`/labels/${labelId}`)
}

export async function addLabelToCard(cardId, labelId) {
  await api.post(`/cards/${cardId}/labels/${labelId}`)
}

export async function removeLabelFromCard(cardId, labelId) {
  await api.delete(`/cards/${cardId}/labels/${labelId}`)
}