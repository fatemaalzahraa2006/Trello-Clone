import api from './api'

// changes: { dueDate } and/or { completed }   (dueDate: null clears it)
export async function updateDueDate(cardId, changes) {
  await api.put(`/cards/${cardId}/due`, changes)
}