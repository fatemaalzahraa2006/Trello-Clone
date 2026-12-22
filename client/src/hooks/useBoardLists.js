import { useCallback, useEffect, useRef, useState } from "react";
import api from "../services/api";
import { onBoardEvent } from "./useBoardSocket";
import { useAuth } from "../context/AuthContext";

// The server uses MongoDB's "_id"; the list components read "id".
const toList = (serverList) => ({
  id: serverList._id,
  boardId: serverList.board,
  title: serverList.title,
  position: serverList.position,
  color: serverList.color || "",
});

const getErrorMessage = (error, fallback) =>
  error.response?.data?.message || fallback;

export default function useBoardLists(boardId) {
  const [lists, setLists] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Always holds the latest lists, so the functions below never read an old copy.
  const listsRef = useRef([]);

  const applyLists = useCallback((nextLists) => {
    listsRef.current = nextLists;
    setLists(nextLists);
  }, []);

  const fetchLists = useCallback(async () => {
    const response = await api.get(`/boards/${boardId}/lists`);
    return response.data.lists.map(toList);
  }, [boardId]);

  // Load the board's lists when the board opens
  useEffect(() => {
    let cancelled = false;

    async function loadLists() {
      setIsLoading(true);
      setError(null);
      applyLists([]);

      try {
        const loaded = await fetchLists();
        if (!cancelled) applyLists(loaded);
      } catch (err) {
        console.error("Failed to load lists:", err);
        if (!cancelled) setError(getErrorMessage(err, "Failed to load lists."));
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    loadLists();

    return () => {
      cancelled = true;
    };
  }, [fetchLists, applyLists]);

  // Refresh when another user changes the lists (M6)
  const { currentUser } = useAuth();
  const myId = currentUser?._id || currentUser?.id;

  useEffect(() => {
    let cancelled = false;

    const onChange = async (payload) => {
      // My own action is already on my screen
      if (payload && payload.actorId && String(payload.actorId) === String(myId)) return;
      try {
        const fresh = await fetchLists();
        if (!cancelled) applyLists(fresh);
      } catch (err) {
        console.error("Could not refresh lists", err);
      }
    };

    const events = ["list:created", "list:updated", "list:deleted"];
    const stops = events.map((e) => onBoardEvent(e, onChange));
    return () => {
      cancelled = true;
      stops.forEach((stop) => stop());
    };
  }, [fetchLists, applyLists, myId]);

  // When a request fails: show the message, then reload the real lists from the server.
  const resync = useCallback(
    async (err, fallback) => {
      console.error(fallback, err);
      setError(getErrorMessage(err, fallback));
      try {
        applyLists(await fetchLists());
      } catch {
        // Keep what is on screen if even the reload fails.
      }
    },
    [applyLists, fetchLists]
  );

  // Returns true if the title is valid (the form clears itself), false if it is empty.
  const addList = (title) => {
    const cleanTitle = title.trim();
    if (!cleanTitle) return false;

    setError(null);
    api
      .post(`/boards/${boardId}/lists`, { title: cleanTitle })
      .then((response) => {
        applyLists([...listsRef.current, toList(response.data.list)]);
      })
      .catch((err) => {
        console.error("Failed to add list:", err);
        setError(getErrorMessage(err, "Failed to add list."));
      });

    return true;
  };

  const renameList = (id, title) => {
    const cleanTitle = title.trim();
    if (!cleanTitle) return false;

    // Update the screen first, then tell the server.
    applyLists(
      listsRef.current.map((l) =>
        l.id === id ? { ...l, title: cleanTitle } : l
      )
    );
    api
      .put(`/boards/${boardId}/lists/${id}`, { title: cleanTitle })
      .catch((err) => resync(err, "Failed to rename list."));

    return true;
  };

  const deleteList = (id) => {
    applyLists(listsRef.current.filter((l) => l.id !== id));
    api
      .delete(`/boards/${boardId}/lists/${id}`)
      .catch((err) => resync(err, "Failed to delete list."));
  };

  // Moves a list to the place of another one, then renumbers positions 1..n.
  const reorderLists = (activeId, overId) => {
    const sorted = [...listsRef.current].sort((a, b) => a.position - b.position);
    const from = sorted.findIndex((l) => l.id === activeId);
    const to = sorted.findIndex((l) => l.id === overId);
    if (from < 0 || to < 0 || from === to) return;

    const [moved] = sorted.splice(from, 1);
    sorted.splice(to, 0, moved);
    const reordered = sorted.map((l, index) => ({ ...l, position: index + 1 }));

    applyLists(reordered);
    api
      .put(`/boards/${boardId}/lists/order`, { order: reordered.map((l) => l.id) })
      .catch((err) => resync(err, "Failed to reorder lists."));
  };

  // Pass "" to remove the color.
  const setListColor = (id, color) => {
    applyLists(
      listsRef.current.map((l) => (l.id === id ? { ...l, color } : l))
    );
    api
      .put(`/boards/${boardId}/lists/${id}`, { color })
      .catch((err) => resync(err, "Failed to change list color."));
  };

  // Copy a list. The server puts the copy right after the original.
  const copyList = (id, title) => {
    const cleanTitle = title.trim();
    if (!cleanTitle) return false;

    setError(null);
    api
      .post(`/boards/${boardId}/lists/${id}/copy`, { title: cleanTitle })
      .then((response) => applyLists(response.data.lists.map(toList)))
      .catch((err) => {
        console.error("Failed to copy list:", err);
        setError(getErrorMessage(err, "Failed to copy list."));
      });

    return true;
  };

  const clearError = () => setError(null);

  const sortedLists = [...lists].sort((a, b) => a.position - b.position);

  return {
    lists: sortedLists,
    isLoading,
    error,
    clearError,
    addList,
    renameList,
    deleteList,
    reorderLists,
    setListColor,
    copyList,
  };
}






  