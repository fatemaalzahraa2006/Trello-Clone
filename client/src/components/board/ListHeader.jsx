import { useRef, useState } from "react";
import ListActionsMenu from "./ListActionsMenu";
//
import { CollapseIcon, PinIcon } from "./ListIcons";
//

export default function ListHeader({
  list,
  cardCount,
  dragHandle,
  isPinned,
  onToggleCollapse,
  onRename,
  onDeleteRequest,
  onChangeColor,
  onMoveLeft,
  onMoveRight,
  canMoveLeft,
  canMoveRight,
  onCopyRequest,
  onTogglePin,


}) {
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState(list.title);
  const cancelled = useRef(false);

  const startEditing = () => {
    cancelled.current = false;
    setTitle(list.title);
    setIsEditing(true);
  };

  const save = () => {
    // An empty title is rejected by renameList, so the old title stays.
    if (!cancelled.current) onRename(list.id, title);
    setIsEditing(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") e.currentTarget.blur();
    if (e.key === "Escape") {
      cancelled.current = true;
      setIsEditing(false);
    }
  };

  return (
    <div className="list-header" 
      ref={dragHandle?.ref}
      {...dragHandle?.attributes}
      // No drag listeners while editing, so text can be selected with the mouse.
      {...(isEditing ? {} : dragHandle?.listeners)}>
        
      {isEditing ? (
        <input
          className="list-title-input"
          autoFocus
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onFocus={(e) => e.target.select()}
          onBlur={save}
          onKeyDown={handleKeyDown}
        />
      ) : (
        <h2 className="list-title" onClick={startEditing}>
          {list.title}
        </h2>
      )}

      {isPinned && (
        <span className="list-pin-badge" title="Pinned">
          <PinIcon />
        </span>
      )}
      <span className="list-count">{cardCount}</span>
      <button
        className="list-collapse-btn"
        onClick={onToggleCollapse}
        aria-label="Collapse list"
        title="Collapse list"
      >
        <CollapseIcon />
      </button>
      
      
      <ListActionsMenu
        onRename={startEditing}
        onCopy={onCopyRequest}
        onTogglePin={onTogglePin}
        isPinned={isPinned}
        onMoveLeft={onMoveLeft}
        onMoveRight={onMoveRight}
        onDelete={onDeleteRequest}
        canMoveLeft={canMoveLeft}
        canMoveRight={canMoveRight}
        color={list.color}
        onChangeColor={onChangeColor}
      />
    </div>
  );
}