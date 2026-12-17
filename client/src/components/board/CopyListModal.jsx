import { useState } from "react";
import Modal from "../common/modal";
import Button from "../common/button";

// The form only exists while the dialog is open, so it starts fresh each time.
function CopyListForm({ list, onCancel, onConfirm }) {
  const [title, setTitle] = useState(list.title);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (title.trim()) onConfirm(title);
  };

  return (
    <form className="copy-list-form" onSubmit={handleSubmit}>
      <label htmlFor="copy-list-name">Name</label>
      <input
        id="copy-list-name"
        autoFocus
        maxLength={100}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onFocus={(e) => e.target.select()}
      />
      <div className="copy-list-actions">
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={!title.trim()}>Create list</Button>
      </div>
    </form>
  );
}

export default function CopyListModal({ list, isOpen, onCancel, onConfirm }) {
  return (
    <Modal isOpen={isOpen} onClose={onCancel} title="Copy list">
      {list && (
        <CopyListForm list={list} onCancel={onCancel} onConfirm={onConfirm} />
      )}
    </Modal>
  );
}