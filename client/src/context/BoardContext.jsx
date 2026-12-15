import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { mockCards, boardLabels } from "../mockData";
import * as cardApi from "../services/cardService";
import { useBoardSocket } from "../hooks/useBoardSocket";
import { useAuth } from "./AuthContext";
import api from "../services/api";
const BoardContext = createContext(null);



// Only these fields are stored by the backend. Labels, assignees and
// comments are still local until M5's backend exists.
const SERVER_FIELDS = ["title", "description", "dueDate", "completed"];
const SYNC_FIELDS = [...SERVER_FIELDS, "listId", "position"];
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
    // Reload the cards from the server, keeping local-only fields (M6)
  const reloadCards = useCallback(async () => {
    try {
      const { data } = await api.get("/boards/" + boardId + "/lists");
      const lists = await Promise.all(
        data.lists.map((list) => cardApi.fetchCards(list._id))
      );
      const fresh = lists.flat();
      setCards((prev) =>
        fresh.map((f) => {
          const old = prev.find((c) => c.id === f.id);
          if (!old) return f;
          const synced = {};
          SYNC_FIELDS.forEach((k) => {
            synced[k] = f[k];
          });
          return { ...old, ...synced };
        })
      );
    } catch (error) {
      console.error("Could not refresh cards", error);
    }
  }, [boardId]);

  // Join this board's room and refresh when someone else changes a card (M6)
  const { currentUser } = useAuth();
  const myId = currentUser?._id || currentUser?.id;
  const { subscribe } = useBoardSocket(boardId);

  useEffect(() => {
    const onChange = (payload) => {
      // My own action is already on my screen
      if (payload && payload.actorId && String(payload.actorId) === String(myId)) return;
      reloadCards();
    };
        const events = ["card:created", "card:updated", "card:deleted", "card:moved", "list:deleted"];
    const stops = events.map((e) => subscribe(e, onChange));
    return () => stops.forEach((stop) => stop());
  }, [subscribe, reloadCards, myId]);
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

  const value = { cards, getCardsByList, addCard, updateCard, deleteCard, moveCard, labels, updateLabel, filterLabelId, setFilterLabelId, addComment, updateComment, deleteComment };
  return <BoardContext.Provider value={value}>{children}</BoardContext.Provider>;
}

export function useBoard() {
  return useContext(BoardContext);
}