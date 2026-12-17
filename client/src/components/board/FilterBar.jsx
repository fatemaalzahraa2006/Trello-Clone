import { useBoard } from "../../context/BoardContext";
import "./board.css";

export default function FilterBar() {
  const { labels, filterLabelId, setFilterLabelId } = useBoard();
  if (labels.length === 0) {
    return null;
  }

  return (
    <div className="filter-bar">
      <span>Filter by label:</span>
      {labels.map((label) => (
        <button
          key={label.id}
          className={`filter-btn ${filterLabelId === label.id ? "filter-btn--active" : ""}`}
          style={{ backgroundColor: label.color }}
          onClick={() => setFilterLabelId(filterLabelId === label.id ? null : label.id)}
        >
          {label.name}
        </button>
      ))}
      {filterLabelId && (
        <button className="filter-clear-btn" onClick={() => setFilterLabelId(null)}>
          ✕ Clear filter
        </button>
      )}
    </div>
  );
}