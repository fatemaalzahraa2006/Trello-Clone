import ListHeader from "./ListHeader";
import { ExpandIcon } from "./ListIcons";

// One list (column). M4's cards go in the children slot,
// and M4's "Add a card" composer goes in the footer slot.
export default function List({
  list,
  cardCount = 0,
  actions,
  dragHandle,
  collapsed = false,
  onToggleCollapse,
  children,
  footer,
}) {
  const colorClass = list.color ? " list-colored" : "";
  const colorStyle = list.color ? { "--list-color": list.color } : undefined;

  // Collapsed: a narrow bar with the title written sideways
  if (collapsed) {
    return (
      <section
        className={`list list-collapsed${colorClass}`}
        style={colorStyle}
        ref={dragHandle?.ref}
        {...dragHandle?.attributes}
        {...dragHandle?.listeners}
      >
        <button
          className="list-collapse-btn"
          onClick={onToggleCollapse}
          aria-label={`Expand ${list.title}`}
          title="Expand list"
        >
          <ExpandIcon />
        </button>
        <h2 className="list-collapsed-title">{list.title}</h2>
        <span className="list-count">{cardCount}</span>
      </section>
    );
  }

  return (
    <section className={`list${colorClass}`} style={colorStyle}>
      <ListHeader
        list={list}
        cardCount={cardCount}
        dragHandle={dragHandle}
        onToggleCollapse={onToggleCollapse}
        {...actions}
      />

      <div className="list-cards">{children}</div>

      <div className="list-footer">
        {footer ?? <button className="add-card-placeholder">+ Add a card</button>}
      </div>
    </section>
  );
}