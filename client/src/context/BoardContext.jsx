import { createContext, useContext, useState, useEffect } from "react";
import { mockCards, boardLabels } from "../mockData";
import * as cardApi from "../services/cardService";
import * as commentApi from "../services/commentService";
import api from "../services/api";
const BoardContext = createContext(null);



// Only these fields are stored by the backend. Labels, assignees and
// comments are still local until M5's backend exists.
const SERVER_FIELDS = ["title", "description", "dueDate", "completed"];

// Mock cards have ids like "c1". Real cards have a 24-character database id.
const isServerId = (id) => /^[a-f\d]{24}$/i.test(String(id));

// Give every card a position that matches its order inside its own list
function reindex(cards) {
  const counters = {};
  return cards.map((c) => {
    counters[c.listId] = (counters[c.listId] || 0) + 1;
    return { ...c, position: counters[c.listId] };
  });
}

export function BoardProvider({ children, boardId }) {
  const [cards, setCards] = useState(mockCards);
  const [filterLabelId, setFilterLabelId] = useState(null); //malak
  const [labels, setLabels] = useState(boardLabels); //malak

  // Load the cards from the backend. If it fails (server off, not logged in),
  // we keep the mock cards so the app still works.
useEffect(() => {
  let cancelled = false;

  async function load() {
    try {
      const { data } = await api.get(`/boards/${boardId}/lists`);
      const lists = await Promise.all(
        data.lists.map((list) => cardApi.fetchCards(list._id))
      );

      if (!cancelled) setCards(lists.flat());
    } catch (error) {
      console.error("Could not load cards, using mock data", error);
    }
  }

  if (boardId) load();

  return () => {
    cancelled = true;
  };
}, [boardId]);

  function getCardsByList(listId) {
    return cards
      .filter((c) => c.listId === listId)
      .filter((c) => !filterLabelId || c.labels.some((l) => l.id === filterLabelId)) //malak
      .sort((a, b) => a.position - b.position);
  }

  // Create: we wait for the server because it gives the card its real id
  async function addCard(listId, title) {
    try {
      const card = await cardApi.createCard(listId, title);
      setCards((prev) => [...prev, card]);
    } catch (error) {
      console.error("Could not create card", error);
    }
  }

  // Optimistic: change the screen first, undo if the server refuses
  async function updateCard(id, changes) {
    const snapshot = cards;
    setCards((prev) => prev.map((c) => (c.id === id ? { ...c, ...changes } : c)));

    const serverChanges = {};
    for (const key of SERVER_FIELDS) {
      if (changes[key] !== undefined) serverChanges[key] = changes[key];
    }
    if (!isServerId(id) || Object.keys(serverChanges).length === 0) return;

    try {
      await cardApi.updateCard(id, serverChanges);
    } catch (error) {
      console.error("Could not update card", error);
      setCards(snapshot);
    }
  }

  async function deleteCard(id) {
    const snapshot = cards;
    setCards((prev) => prev.filter((c) => c.id !== id));
    if (!isServerId(id)) return;

    try {
      await cardApi.deleteCard(id);
    } catch (error) {
      console.error("Could not delete card", error);
      setCards(snapshot);
    }
  }

  // The one function for every move: same list (reorder) or another list (move)
  async function moveCard(cardId, toListId, newIndex) {
    const snapshot = cards;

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

    if (!isServerId(cardId)) return;

    try {
      await cardApi.moveCard(cardId, toListId, newIndex);
    } catch (error) {
      console.error("Could not move card", error);
      setCards(snapshot);
    }
  }

  //malak: comments now come from the backend

  // Load the comments of one card and put them inside that card
  async function loadComments(cardId) {
    try {
      const comments = await commentApi.fetchComments(cardId);

      setCards((prev) =>
        prev.map((c) => {
          if (c.id !== cardId) {
            return c;
          }
          return { ...c, comments: comments, commentCount: comments.length };
        })
      );
    } catch (error) {
      console.error("Could not load comments", error);
    }
  }

  async function addComment(cardId, text) {
    try {
      const newComment = await commentApi.createComment(cardId, text);

      setCards((prev) =>
        prev.map((c) => {
          if (c.id !== cardId) {
            return c;
          }
          // Newest first, so the new comment goes at the start
          const updatedComments = [newComment, ...c.comments];
          return { ...c, comments: updatedComments, commentCount: updatedComments.length };
        })
      );
    } catch (error) {
      console.error("Could not add comment", error);
    }
  }

  async function updateComment(cardId, commentId, newText) {
    try {
      const updatedComment = await commentApi.updateComment(commentId, newText);

      setCards((prev) =>
        prev.map((c) => {
          if (c.id !== cardId) {
            return c;
          }
          const updatedComments = c.comments.map((cm) => {
            if (cm.id === commentId) {
              return updatedComment;
            }
            return cm;
          });
          return { ...c, comments: updatedComments };
        })
      );
    } catch (error) {
      console.error("Could not update comment", error);
    }
  }

  async function deleteComment(cardId, commentId) {
    try {
      await commentApi.deleteComment(commentId);

      setCards((prev) =>
        prev.map((c) => {
          if (c.id !== cardId) {
            return c;
          }
          const updatedComments = c.comments.filter((cm) => cm.id !== commentId);
          return { ...c, comments: updatedComments, commentCount: updatedComments.length };
        })
      );
    } catch (error) {
      console.error("Could not delete comment", error);
    }
  }

  function updateLabel(id, changes) {
    setLabels(labels.map((l) => (l.id === id ? { ...l, ...changes } : l)));
  }

  const value = { cards, getCardsByList, addCard, updateCard, deleteCard, moveCard, labels, updateLabel, filterLabelId, setFilterLabelId, addComment, updateComment, deleteComment,loadComments };
  return <BoardContext.Provider value={value}>{children}</BoardContext.Provider>;
}

export function useBoard() {
  return useContext(BoardContext);
}
