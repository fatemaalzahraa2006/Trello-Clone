import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./SearchBar.css";
import { useDebounce } from "../../hooks/useDebounce";

import api from "../../services/api";

export default function SearchBar() {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState({ boards: [], cards: [] });
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const navigate = useNavigate();
  const wrapperRef = useRef(null);
  const debounced = useDebounce(query, 300);
  const q = debounced.trim();

  // Ask the server whenever the debounced text changes
  useEffect(() => {
    if (!q) {
      setResults({ boards: [], cards: [] });
      setFailed(false);
      return;
    }
    let cancelled = false; // ignore answers that arrive after a newer search started
    setLoading(true);
    setFailed(false);
    api
      .get("/search", { params: { q } })
      .then((res) => {
        if (!cancelled) setResults(res.data);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [q]);

  // go to a board (optionally with a card id), then close and clear the search
  const goToBoard = (boardId, cardId) => {
    if (boardId == null) return;
    const path = "/boards/" + boardId + (cardId != null ? "?card=" + cardId : "");
    navigate(path);
    setOpen(false);
    setQuery("");
  };

  // close when clicking anywhere outside the search
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const typing = query.trim() !== q; // still inside the debounce delay
  const busy = typing || loading;
  const noResults =
    q && !busy && !failed && results.boards.length === 0 && results.cards.length === 0;

  return (
    <div className="search-wrapper" ref={wrapperRef}>
      <svg className="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="11" cy="11" r="7" />
        <path d="M20 20l-3.5-3.5" />
      </svg>

      <input
        value={query}
        onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
        placeholder="Search boards and cards..."
      />

      {open && query.trim() && (
        <div className="search-dropdown">
          {busy && <div className="result-empty">Searching...</div>}
          {!busy && failed && <div className="result-empty">Search failed. Try again.</div>}

          {!busy && results.boards.length > 0 && <h4>Boards</h4>}
          {!busy && results.boards.map((b) => (
            <div key={b._id} className="result-row" onClick={() => goToBoard(b._id)}>
              {b.title}
            </div>
          ))}

          {!busy && results.cards.length > 0 && <h4>Cards</h4>}
          {!busy && results.cards.map((c) => (
            <div key={c._id} className="result-row" onClick={() => goToBoard(c.board, c._id)}>
              {c.title}
            </div>
          ))}

          {noResults && <div className="result-empty">No results</div>}
        </div>
      )}
    </div>
  );
}