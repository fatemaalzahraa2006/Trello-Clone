import { useEffect, useState } from "react";
import { useBoard } from "../context/BoardContext";
import { useAuth } from "../context/AuthContext";
import Avatar from "./common/avatar";
import Summarize from "./card-modal/Summarize"; //m6
import "./CardModal.css";

// Does this list contain an item with this id?
function listHasId(list, id) {
  for (let i = 0; i < list.length; i++) {
    if (list[i].id === id) {
      return true;
    }
  }
  return false;
}

export default function CardModal({ cardId, onClose }) {
  const {
    cards,
    updateCard,
    addComment,
    updateComment,
    deleteComment,
    loadComments,
    labels,
    updateLabel,
    createLabel,
    deleteLabel,
    addLabelToCard,
    removeLabelFromCard,
    members,
    addAssignee,
    removeAssignee,
    setDueDate,
  } = useBoard();
  const { currentUser } = useAuth();

  const card = cards.find((c) => c.id === cardId);
  const cardTitle = card ? card.title : "";
  const cardCompleted = card ? card.completed : false;

  const [titleDraft, setTitleDraft] = useState(card ? card.title : "");
  const [descDraft, setDescDraft] = useState(card ? card.description : "");
  const [isEditingDesc, setIsEditingDesc] = useState(false);
  const [completed, setCompleted] = useState(card ? card.completed : false);

  // Which popup is open: "labels", "members", "dates" or non
  const [openPopup, setOpenPopup] = useState(null);
  // Comments
  const [newComment, setNewComment] = useState("");
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editingCommentText, setEditingCommentText] = useState("");
  // Labels popup
  const [editingLabelId, setEditingLabelId] = useState(null);
  const [editingLabelName, setEditingLabelName] = useState("");
  const [editingLabelColor, setEditingLabelColor] = useState("");
  const [newLabelName, setNewLabelName] = useState("");
  const [newLabelColor, setNewLabelColor] = useState("#61bd4f");

  // keep the title draft updated if the title changes from outside
  useEffect(() => {
    if (cardTitle) {
      setTitleDraft(cardTitle);
    }
  }, [cardTitle]);
    // keep the complete circle updated if it changes from outside
  useEffect(() => {
    setCompleted(cardCompleted);
  }, [cardCompleted]);

  // Load this card's comments from the backend when the modal opens
  useEffect(() => {
    if (cardId) {
      loadComments(cardId);
    }
  }, [cardId]);

  if (!card) {
    return null;
  }

  // ----- Popups -----

  // Open a popup, or close it if it is already open
  function togglePopup(name) {
    if (openPopup === name) {
      setOpenPopup(null);
    } else {
      setOpenPopup(name);
    }
  }

  // Labels

  function toggleLabel(label) {
    if (listHasId(card.labels, label.id)) {
      removeLabelFromCard(card.id, label.id);
    } else {
      addLabelToCard(card.id, label);
    }
  }

  function startEditingLabel(label) {
    setEditingLabelId(label.id);
    setEditingLabelName(label.name);
    setEditingLabelColor(label.color);
  }

  function saveLabel() {
    updateLabel(editingLabelId, { name: editingLabelName, color: editingLabelColor });
    setEditingLabelId(null);
  }

  function removeLabel() {
    deleteLabel(editingLabelId);
    setEditingLabelId(null);
  }

  function addNewLabel() {
    createLabel(newLabelName, newLabelColor);
    setNewLabelName("");
  }

  // Members 

  function toggleMember(member) {
    if (listHasId(card.assignees, member.id)) {
      removeAssignee(card.id, member.id);
    } else {
      addAssignee(card.id, member);
    }
  }

  //Due date

  function toggleCompleted() {
    const newCompleted = !completed;
    setCompleted(newCompleted);
    setDueDate(card.id, { completed: newCompleted });
  }

  function removeDueDate() {
    setCompleted(false);
    setDueDate(card.id, { dueDate: null });
    setOpenPopup(null);
  }

  function changeDueDate(value) {
    if (value === "") {
      removeDueDate();
    } else {
      setDueDate(card.id, { dueDate: value });
    }
  }

  function getDueDateStatus() {
    if (!card.dueDate) {
      return null;
    }
    if (completed) {
      return "complete";
    }
    const today = new Date();
    const due = new Date(card.dueDate);
    const diffDays = (due - today) / (1000 * 60 * 60 * 24);
    if (diffDays < 0) {
      return "overdue";
    }
    if (diffDays <= 1) {
      return "due-soon";
    }
    return "upcoming";
  }

  function getDueDateText(status) {
    if (status === "complete") {
      return "Complete";
    }
    if (status === "overdue") {
      return "Overdue";
    }
    if (status === "due-soon") {
      return "Due soon";
    }
    return "";
  }

  // "2026-12-20" -> "Dec 20, 2026"
  function formatDueDate() {
    const date = new Date(card.dueDate);
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }

  const dueDateStatus = getDueDateStatus();
  const dueDateText = getDueDateText(dueDateStatus);

  // Description

  function saveDescription() {
    updateCard(card.id, { description: descDraft });
    setIsEditingDesc(false);
  }

  function cancelDescription() {
    setDescDraft(card.description);
    setIsEditingDesc(false);
  }

  //Comments 

  function saveComment() {
    if (newComment.trim() === "") {
      return;
    }
    addComment(card.id, newComment);
    setNewComment("");
  }

  function startEditingComment(comment) {
    setEditingCommentId(comment.id);
    setEditingCommentText(comment.text);
  }

  function saveEditedComment() {
    updateComment(card.id, editingCommentId, editingCommentText);
    setEditingCommentId(null);
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>

        {/* Top bar with the close button */}
        <div className="modal-topbar">
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        <div className="modal-columns">

          {/* ===== Left column: card details ===== */}
          <div className="modal-main">

            {/* Title with the complete circle */}
            <div className="modal-title-row">
              <button
                className={completed ? "complete-circle complete-circle--done" : "complete-circle"}
                onClick={toggleCompleted}
                title="Mark complete"
              >
                {completed ? "✓" : ""}
              </button>
              <input
                className="modal-title"
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                onBlur={() => updateCard(card.id, { title: titleDraft })}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.target.blur();
                  }
                }}
              />
            </div>

            {/* Action buttons */}
            <div className="modal-actions">
              <button className="action-btn" onClick={() => togglePopup("labels")}>Labels</button>
              <button className="action-btn" onClick={() => togglePopup("dates")}>Dates</button>
              <button className="action-btn" onClick={() => togglePopup("members")}>Members</button>
            </div>

            {/* Labels popup */}
            {openPopup === "labels" && (
              <div className="popup">
                <div className="popup-header">
                  <span>Labels</span>
                  <button className="popup-close" onClick={() => setOpenPopup(null)}>×</button>
                </div>

                {labels.map((label) => (
                  <div key={label.id} className="popup-row">
                    {editingLabelId === label.id ? (
                      <div className="label-edit-form">
                        <input
                          className="popup-input"
                          value={editingLabelName}
                          placeholder="Label name"
                          onChange={(e) => setEditingLabelName(e.target.value)}
                        />
                        <input
                          type="color"
                          value={editingLabelColor}
                          onChange={(e) => setEditingLabelColor(e.target.value)}
                        />
                        <button className="primary-btn" onClick={saveLabel}>Save</button>
                        <button className="danger-btn" onClick={removeLabel}>Delete</button>
                        <button className="text-btn" onClick={() => setEditingLabelId(null)}>Cancel</button>
                      </div>
                    ) : (
                      <div className="label-option">
                        <button className="label-checkbox" onClick={() => toggleLabel(label)}>
                          {listHasId(card.labels, label.id) ? "✓" : ""}
                        </button>
                        <button
                          className="label-bar"
                          style={{ backgroundColor: label.color }}
                          onClick={() => toggleLabel(label)}
                        >
                          {label.name}
                        </button>
                        <button className="icon-btn" onClick={() => startEditingLabel(label)}>✎</button>
                      </div>
                    )}
                  </div>
                ))}

                <p className="popup-subtitle">Create a new label</p>
                <div className="label-create-form">
                  <input
                    className="popup-input"
                    value={newLabelName}
                    placeholder="Label name (optional)"
                    onChange={(e) => setNewLabelName(e.target.value)}
                  />
                  <input
                    type="color"
                    value={newLabelColor}
                    onChange={(e) => setNewLabelColor(e.target.value)}
                  />
                  <button className="primary-btn" onClick={addNewLabel}>Create</button>
                </div>
              </div>
            )}

            {/* Members popup */}
            {openPopup === "members" && (
              <div className="popup">
                <div className="popup-header">
                  <span>Members</span>
                  <button className="popup-close" onClick={() => setOpenPopup(null)}>×</button>
                </div>

                {members.length === 0 && (
                  <p className="popup-empty">No board members found.</p>
                )}

                {members.map((member) => (
                  <button key={member.id} className="member-option" onClick={() => toggleMember(member)}>
                    <Avatar name={member.name} imageUrl={member.avatar} size="small" />
                    <span className="member-name">{member.name}</span>
                    <span className="member-check">
                      {listHasId(card.assignees, member.id) ? "✓" : ""}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {/* Dates popup */}
            {openPopup === "dates" && (
              <div className="popup">
                <div className="popup-header">
                  <span>Dates</span>
                  <button className="popup-close" onClick={() => setOpenPopup(null)}>×</button>
                </div>

                <p className="popup-subtitle">Due date</p>
                <input
                  type="date"
                  className="popup-input"
                  value={card.dueDate ? card.dueDate : ""}
                  onChange={(e) => changeDueDate(e.target.value)}
                />

                {card.dueDate && (
                  <button className="danger-btn popup-full-btn" onClick={removeDueDate}>Remove</button>
                )}
              </div>
            )}

            {/* Members, labels and due date of this card */}
            <div className="modal-details">
              {card.assignees.length > 0 && (
                <div className="detail-group">
                  <h4>Members</h4>
                  <div className="detail-items">
                    {card.assignees.map((member) => (
                      <Avatar key={member.id} name={member.name} imageUrl={member.avatar} size="medium" />
                    ))}
                    <button className="round-add-btn" onClick={() => togglePopup("members")}>+</button>
                  </div>
                </div>
              )}

              {card.labels.length > 0 && (
                <div className="detail-group">
                  <h4>Labels</h4>
                  <div className="detail-items">
                    {card.labels.map((label) => (
                      <span
                        key={label.id}
                        className="label-block"
                        style={{ backgroundColor: label.color }}
                      >
                        {label.name}
                      </span>
                    ))}
                    <button className="square-add-btn" onClick={() => togglePopup("labels")}>+</button>
                  </div>
                </div>
              )}

              {card.dueDate && (
                <div className="detail-group">
                  <h4>Due date</h4>
                  <button className="due-box" onClick={() => togglePopup("dates")}>
                    <span>{formatDueDate()}</span>
                    {dueDateText !== "" && (
                      <span className={`due-pill due-pill--${dueDateStatus}`}>{dueDateText}</span>
                    )}
                    <span className="due-arrow">▾</span>
                  </button>
                </div>
              )}
            </div>

            {/* Description */}
            <div className="modal-section">
              <div className="section-header">
                <h3>Description</h3>
                {!isEditingDesc && (
                  <button className="action-btn" onClick={() => setIsEditingDesc(true)}>Edit</button>
                )}
              </div>

              {isEditingDesc ? (
                <div>
                  <textarea
                    className="modal-description"
                    value={descDraft}
                    placeholder="Add a more detailed description..."
                    onChange={(e) => setDescDraft(e.target.value)}
                  />
                  <div className="button-row">
                    <button className="primary-btn" onClick={saveDescription}>Save</button>
                    <button className="text-btn" onClick={cancelDescription}>Cancel</button>
                  </div>
                </div>
              ) : (
                <p className="description-text" onClick={() => setIsEditingDesc(true)}>
                  {card.description ? card.description : "Add a more detailed description..."}
                </p>
              )}
            </div>
          </div>

          {/* ===== Right column: comments ===== */}
          <div className="modal-side">
            <h3 className="side-title">Comments and activity</h3>

            <Summarize cardId={card.id} />

            <div className="comment-input">
              <textarea
                value={newComment}
                placeholder="Write a comment..."
                onChange={(e) => setNewComment(e.target.value)}
                maxLength={2000}
              />
              {newComment.trim() !== "" && (
                <button className="primary-btn" onClick={saveComment}>Save</button>
              )}
            </div>

            <div className="comments-list">
              {card.comments.map((comment) => (
                <div key={comment.id} className="comment">
                  <Avatar name={comment.authorName} size="small" />

                  <div className="comment-body">
                    <div className="comment-header">
                      <strong>{comment.authorName}</strong>
                      <span className="comment-time">
                        {new Date(comment.createdAt).toLocaleString()}
                      </span>
                    </div>

                    {editingCommentId === comment.id ? (
                      <div>
                        <textarea
                          className="comment-edit"
                          value={editingCommentText}
                          onChange={(e) => setEditingCommentText(e.target.value)}
                          maxLength={2000}
                        />
                        <div className="button-row">
                          <button className="primary-btn" onClick={saveEditedComment}>Save</button>
                          <button className="text-btn" onClick={() => setEditingCommentId(null)}>Cancel</button>
                        </div>
                      </div>
                    ) : (
                      <div>
                        <p className="comment-text">{comment.text}</p>
                        {currentUser && comment.authorId === currentUser.id && (
                          <div className="comment-links">
                            <button className="link-btn" onClick={() => startEditingComment(comment)}>Edit</button>
                            <span>•</span>
                            <button className="link-btn" onClick={() => deleteComment(card.id, comment.id)}>Delete</button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
