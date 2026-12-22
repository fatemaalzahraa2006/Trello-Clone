import { useCallback, useEffect, useState } from "react";

const storageKey = (boardId) => `collapsedLists:${boardId}`;

const readCollapsed = (boardId) => {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey(boardId)) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
};

export default function useCollapsedLists(boardId) {
  const [collapsedIds, setCollapsedIds] = useState(() => readCollapsed(boardId));

  // Load the saved state when another board opens
  useEffect(() => {
    setCollapsedIds(readCollapsed(boardId));
  }, [boardId]);

  const toggleCollapsed = useCallback(
    (listId) => {
      setCollapsedIds((prev) => {
        const next = prev.includes(listId)
          ? prev.filter((id) => id !== listId)
          : [...prev, listId];
        try {
          localStorage.setItem(storageKey(boardId), JSON.stringify(next));
        } catch {
          // Storage can be unavailable; the list still collapses for this visit.
        }
        return next;
      });
    },
    [boardId]
  );

  const isCollapsed = (listId) => collapsedIds.includes(listId);

  return { isCollapsed, toggleCollapsed };
}