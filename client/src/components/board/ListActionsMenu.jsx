import { useEffect, useRef, useState } from "react";
import { LIST_COLORS } from './listColors';

export default function ListActionsMenu({
  onRename,
  onCopy,
  onTogglePin,
  isPinned,
  onMoveLeft,
  onMoveRight,
  onDelete,
  canMoveLeft,
  canMoveRight,
  color,
  onChangeColor,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  const run = (action) => () => {
    setIsOpen(false);
    action();
  };

  return (
    <div className="list-menu" ref={menuRef}>
      <button
        className="list-menu-trigger"
        aria-label="List actions"
        onClick={() => setIsOpen((open) => !open)}
      >
        ⋯
      </button>
      {isOpen && (
        <ul className="list-menu-dropdown">
          <li><button onClick={run(onRename)}>Rename</button></li>
          <li><button onClick={run(onCopy)}>Copy list</button></li>
          <li><button disabled={!canMoveLeft} onClick={run(onMoveLeft)}>Move left</button></li>
          <li><button disabled={!canMoveRight} onClick={run(onMoveRight)}>Move right</button></li>
          
          <li>
            <button onClick={run(onTogglePin)}>
              {isPinned ? "Unpin list" : "Pin list"}
            </button>
          </li>

          <li className="menu-colors">
            <p className="menu-colors-title">Change list color</p>
            <div className="color-swatches">
              {LIST_COLORS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  className={`color-swatch${color === c.value ? " is-selected" : ""}`}
                  style={{ backgroundColor: c.value }}
                  aria-label={c.name}
                  title={c.name}
                  onClick={run(() => onChangeColor(c.value))}
                />
              ))}
            </div>
            {color && (
              <button
                type="button"
                className="menu-remove-color"
                onClick={run(() => onChangeColor(""))}
              >
                Remove color
              </button>
            )}
          </li>

          <li><button className="menu-danger" onClick={run(onDelete)}>Delete list</button></li>
        </ul>
      )}
    </div>
  );
}