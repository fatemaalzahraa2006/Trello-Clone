import { useCallback, useEffect, useState } from "react";

//  per board so each board keeps its own pinned lists in this browser.
const storageKey = (boardId) => `pinnedLists:${boardId}`;

const readPinned = (boardId) => {
  try {
    // throws and falls back to [] when nothing is stored yet.
    const parsed = JSON.parse(localStorage.getItem(storageKey(boardId)));
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
};

// tracks multiple pinned list IDs for a board 1in localstorage
export default function usePinnedList(boardId) {
  // react to read localStorage only once on 1st mount skipping that work on later re-renders
  const [pinnedIds, setPinnedIds] = useState(() => readPinned(boardId));

  //reload pinned when switching to diff board
  useEffect(() => {
    setPinnedIds(readPinned(boardId));
  }, [boardId]);

  const togglePinned = useCallback(
    (listId) => {
      const id = String(listId);
      setPinnedIds((prev) => {
        const next = prev.includes(id)
          ? prev.filter((item) => item !== id)
          : [...prev, id];
        try {
          localStorage.setItem(storageKey(boardId), JSON.stringify(next));
        } catch {
          
        }
        return next;
      });
    },
    [boardId]
  );

  //checks if a list is pinned by id
  const isPinned = useCallback(
    (listId) => pinnedIds.includes(String(listId)),
    [pinnedIds]
  );

  return { pinnedIds, isPinned, togglePinned };
}