import { createContext, useContext, useState } from "react";
//import { mockCards } from "../mockData";
import { mockCards, boardLabels } from "../mockData";
const BoardContext = createContext(null);

// Give every card a position that matches its order inside its own list
function reindex(cards) {
  const counters = {};
  return cards.map((c) => {
    counters[c.listId] = (counters[c.listId] || 0) + 1;
    return { ...c, position: counters[c.listId] };
  });
}

export function BoardProvider({ children }) {
  const [cards, setCards] = useState(mockCards);
  const [filterLabelId, setFilterLabelId] = useState(null);//malak
  const [labels, setLabels] = useState(boardLabels);//malak


  function getCardsByList(listId) {
    return cards
      .filter((c) => c.listId === listId)
      .filter((c) => !filterLabelId || c.labels.some((l) => l.id === filterLabelId))//malak 
      .sort((a, b) => a.position - b.position);
  }

  function addCard(listId, title) {
    const newCard = {
      id: "c" + Date.now(),
      listId,
      title,
      position: cards.filter((c) => c.listId === listId).length + 1,
      labels: [],
      dueDate: null,
      assignees: [],
      commentCount: 0,
    };
    setCards([...cards, newCard]);
  }

  function updateCard(id, changes) {
    setCards(cards.map((c) => (c.id === id ? { ...c, ...changes } : c)));
  }

  function deleteCard(id) {
    setCards(cards.filter((c) => c.id !== id));
  }

  // The one function for every move: same list (reorder) or another list (move)
  function moveCard(cardId, toListId, newIndex) {
    setCards((prev) => {
      const card = prev.find((c) => c.id === cardId);
      if (!card) return prev;

      const others = prev.filter((c) => c.id !== cardId);
      const target = others
        .filter((c) => c.listId === toListId)
        .sort((a, b) => a.position - b.position);
      const rest = others.filter((c) => c.listId !== toListId);

      target.splice(newIndex, 0, { ...card, listId: toListId });
      return reindex([...rest, ...target]);
    });
  }
  //malak
  function addComment(cardId, text) {
  const newComment = {
    id: "cm" + Date.now(),
    authorId: "u3",
    authorName: "Mal",
    text,
    createdAt: new Date().toISOString(),
  };
  setCards(cards.map((c) =>
    c.id === cardId
      ? { ...c, comments: [...(c.comments || []), newComment], commentCount: (c.commentCount || 0) + 1 }
      : c
  ));
}

function updateComment(cardId, commentId, newText) {
  setCards(cards.map((c) =>
    c.id === cardId
      ? { ...c, comments: c.comments.map((cm) => cm.id === commentId ? { ...cm, text: newText } : cm) }
      : c
  ));
}

function deleteComment(cardId, commentId) {
  setCards(cards.map((c) =>
    c.id === cardId
      ? { ...c, comments: c.comments.filter((cm) => cm.id !== commentId), commentCount: Math.max(0, (c.commentCount || 0) - 1) }
      : c
  ));
}
function updateLabel(id, changes) {
  setLabels(labels.map((l) => (l.id === id ? { ...l, ...changes } : l)));
}

  //const value = { cards, getCardsByList, addCard, updateCard, deleteCard, moveCard };
  const value = { cards, getCardsByList, addCard, updateCard, deleteCard, moveCard, labels, updateLabel, filterLabelId, setFilterLabelId, addComment, updateComment, deleteComment };
  return <BoardContext.Provider value={value}>{children}</BoardContext.Provider>;
}


export function useBoard() {
  return useContext(BoardContext);
}