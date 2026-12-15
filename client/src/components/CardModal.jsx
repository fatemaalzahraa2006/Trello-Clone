import { useEffect, useState  } from "react";
import { useBoard } from "../context/BoardContext";
import { useAuth } from "../context/AuthContext";
import "./CardModal.css";
import Summarize from "./card-modal/Summarize";//m6
//import { boardMembers } from "../mockData";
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
 //const { cards } = useBoard();
  //const card = cards.find((c) => c.id === cardId);

  const { cards, updateCard, addComment, updateComment, deleteComment, labels, updateLabel, createLabel, deleteLabel, addLabelToCard, removeLabelFromCard, loadComments, members, addAssignee, removeAssignee, setDueDate } = useBoard();
  const card = cards.find((c) => c.id === cardId);
  const cardTitle = card ? card.title : "";
 // const [titleDraft, setTitleDraft] = useState(card.title);
  const [titleDraft, setTitleDraft] = useState(card ? card.title : "");
  const [descDraft, setDescDraft] = useState(card ? card.description : "");
  const [completed, setCompleted] = useState(card ? card.completed : false);
  const [newComment, setNewComment] = useState("");
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editingCommentText, setEditingCommentText] = useState("");
  const [editingLabelId, setEditingLabelId] = useState(null);
  const [editingLabelName, setEditingLabelName] = useState("");
  const [newLabelName, setNewLabelName] = useState("");
  const [newLabelColor, setNewLabelColor] = useState("#61bd4f");
  useEffect(() => {
    function onKey(e) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

    useEffect(() => {
    if (cardTitle) {
      setTitleDraft(cardTitle);
    }
  }, [cardTitle]);//3shan yeb2a updated if m4's editing was done

 // Load this card's comments from the backend when the modal opens
 useEffect(() => {
    if (cardId) {
      loadComments(cardId);
    }
  }, [cardId]);

  if (!card) return null;
 function getDueDateStatus() {
  if (!card.dueDate) return null;
  if (completed) return "complete";
  const today = new Date();
  const due = new Date(card.dueDate);
  const diffDays = (due - today) / (1000 * 60 * 60 * 24);
  if (diffDays < 0) return "overdue";
  if (diffDays <= 2) return "due-soon";
  return "upcoming";
}

const dueDateStatus = getDueDateStatus();
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>

        <button className="modal-close" onClick={onClose}>
          ×
        </button>

       <input
         className="modal-title"
         value={titleDraft}
         onChange={(e) => setTitleDraft(e.target.value)}
         onBlur={() => updateCard(card.id, { title: titleDraft })}
         onKeyDown={(e) => {
           if (e.key === "Enter") e.target.blur();
      }}
      />
      <div className="modal-section">
          <h3>Description</h3>
          <textarea
            className="modal-description"
            value={descDraft}
            placeholder="Add a description..."
            onChange={(e) => setDescDraft(e.target.value)}
            onBlur={() => updateCard(card.id, { description: descDraft })}
          />
      </div>
      <div className="modal-section">
        <h3>Due Date</h3>
        {card.dueDate && (
            <div className="modal-due">
              <input
                type="date"
                value={card.dueDate}
                onChange={(e) => {
                  if (e.target.value === "") {
                    setCompleted(false);
                    setDueDate(card.id, { dueDate: null });
                  } else {
                    setDueDate(card.id, { dueDate: e.target.value });
                  }
                }}
              />
              <button
                className={`due-badge due-badge--${dueDateStatus}`}
                onClick={() => {
                  const newCompleted = !completed;
                  setCompleted(newCompleted);
                  setDueDate(card.id, { completed: newCompleted });
                }}
              >
                {completed ? "Complete" : dueDateStatus === "overdue" ? "incomplete" : dueDateStatus === "due-soon" ? "Due Soon" : "Mark Complete"}
              </button>
              <button
                className="modal-add-btn"
                onClick={() => {
                  setCompleted(false);
                  setDueDate(card.id, { dueDate: null });
                }}
              >
                Remove
              </button>
            </div>
          )}
          {!card.dueDate && (
            <button
              className="modal-add-btn"
              onClick={() => setDueDate(card.id, { dueDate: new Date().toISOString().split("T")[0] })}
            >
              + Add due date
            </button>
          )}
    </div>
    <div className="modal-section">
      <h3>Assignees</h3>
      <div className="modal-assignees">
        {card.assignees.map((member) => (
         <div key={member.id} className="assignee-chip">
            <span>{member.name}</span>
            <button onClick={() => removeAssignee(card.id, member.id)}>×</button>
      </div>
    ))}
  </div>

   {members.filter((m) => !listHasId(card.assignees, m.id)).length > 0 && (
    <div className="modal-member-list">
      <p>Add member:</p>
      {members
        .filter((m) => !listHasId(card.assignees, m.id))
        .map((member) => (
          <button
            key={member.id}
            className="modal-add-btn"
            onClick={() => addAssignee(card.id, member)}
          >
            + {member.name}
          </button>
        ))}
    </div>
  )}
<div className="modal-section">
  <h3>Labels</h3>
  <div className="modal-labels">
    {card.labels.map((label) => (
      <div
        key={label.id}
        className="label-chip"
        style={{ backgroundColor: label.color }}
      >
        <span>{label.name}</span>
               <button onClick={() => removeLabelFromCard(card.id, label.id)}>×</button>
      </div>
    ))}
  </div>

    {labels.filter((l) => !listHasId(card.labels, l.id)).length > 0 && ( 
    <div className="modal-label-list">
      <p>Add label:</p>
      {labels
               .filter((l) => !listHasId(card.labels, l.id))
        .map((label) => (
          <div key={label.id}>
            {editingLabelId === label.id ? (
              <div className="label-edit-form">
                <input
                  value={editingLabelName}
                  onChange={(e) => setEditingLabelName(e.target.value)}
                />
                <input
                  type="color"
                  value={editingLabelColor}
                  onChange={(e) => setEditingLabelColor(e.target.value)}
                />
                <button onClick={() => {
                  updateLabel(label.id, { name: editingLabelName, color: editingLabelColor });
                  setEditingLabelId(null);
                }}>Save</button>
                <button onClick={() => setEditingLabelId(null)}>Cancel</button>
                <button onClick={() => {
                  deleteLabel(label.id);
                  setEditingLabelId(null);
                }}>Delete</button>
              </div>
            ) : (
              <div className="label-row">
                <button
                  className="modal-add-btn"
                  style={{ backgroundColor: label.color }}
                  onClick={() => addLabelToCard(card.id, label)}
                >
                  + {label.name}
                </button>
                <button
                  className="label-edit-btn"
                  onClick={() => {
                    setEditingLabelId(label.id);
                    setEditingLabelName(label.name);
                    setEditingLabelColor(label.color);
                  }}
                >
                  ✏️
                </button>
              </div>
            )}
          </div>
        ))}
    </div>
  )}
    <div className="label-create-form">
    <p>Create a new label:</p>
    <input
      value={newLabelName}
      placeholder="Label name (optional)"
      onChange={(e) => setNewLabelName(e.target.value)}
    />
    <input
      type="color"
      value={newLabelColor}
      onChange={(e) => setNewLabelColor(e.target.value)}
    />
    <button onClick={() => {
      createLabel(newLabelName, newLabelColor);
      setNewLabelName("");
    }}>Create</button>
  </div>
</div>
  </div>
     <div className="modal-section">
  <h3>Comments</h3>

  <div className="modal-comment-input">
    <textarea
      value={newComment}
      placeholder="Write a comment..."
      onChange={(e) => setNewComment(e.target.value)}
    />
    <button
      className="modal-add-btn"
      onClick={() => {
        if (newComment.trim() === "") return;
        addComment(card.id, newComment);
        setNewComment("");
      }}
    >
      Save
    </button>
  </div>

  <div className="modal-comments-list">
    {card.comments.map((comment) => (
      <div key={comment.id} className="comment-item">
        <div className="comment-header">
          <strong>{comment.authorName}</strong>
          <span>{new Date(comment.createdAt).toLocaleDateString()}</span>
        </div>

        {editingCommentId === comment.id ? (
          <div>
            <textarea
              value={editingCommentText}
              onChange={(e) => setEditingCommentText(e.target.value)}
            />
            <button onClick={() => {
              updateComment(card.id, comment.id, editingCommentText);
              setEditingCommentId(null);
            }}>Save</button>
            <button onClick={() => setEditingCommentId(null)}>Cancel</button>
          </div>
        ) : (
          <div>
            <p>{comment.text}</p>
                      {currentUser && comment.authorId === currentUser.id && (
              <div>
                <button onClick={() => {
                  setEditingCommentId(comment.id);
                  setEditingCommentText(comment.text);
                }}>Edit</button>
                <button onClick={() => deleteComment(card.id, comment.id)}>Delete</button>
              </div>
            )}
          </div>
        )}
      </div>
    ))}
  </div>
</div>
  <Summarize card={card} />


     </div>
    </div>
  );
}