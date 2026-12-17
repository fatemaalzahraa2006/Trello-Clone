import { useCallback, useEffect, useState } from "react";

const storageKey = (boardId) => `pinnedList:${boardId}`;

const readPinned = (boardId) => {
  try {
    return localStorage.getItem(storageKey(boardId)) || null;
  } catch {
    return null;
  }
};

// One pinned list per board, remembered in this browser.
export default function usePinnedList(boardId) {
  const [pinnedId, setPinnedId] = useState(() => readPinned(boardId));

  // Load the saved pin when another board opens
  useEffect(() => {
    setPinnedId(readPinned(boardId));
  }, [boardId]);

  const togglePinned = useCallback(
    (listId) => {
      setPinnedId((prev) => {
        const next = prev === listId ? null : listId;
        try {
          if (next) localStorage.setItem(storageKey(boardId), next);
          else localStorage.removeItem(storageKey(boardId));
        } catch {
          // Storage can be unavailable; the pin still works for this visit.
        }
        return next;
      });
    },
    [boardId]
  );

  return { pinnedId, togglePinned };
}