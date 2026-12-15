import { useEffect, useState  } from "react";
import { X } from "lucide-react";
import { useBoard } from "../context/BoardContext";
import { useAuth } from "../context/AuthContext";
import "./CardModal.css";
import Summarize from "./card-modal/Summarize";//m6
//import { boardMembers } from "../mockData";
import { boardMembers, boardLabels } from "../mockData";
export default function CardModal({ cardId, onClose }) {
 //const { cards } = useBoard();
  //const card = cards.find((c) => c.id === cardId);
  const { cards, updateCard, addComment, updateComment, deleteComment, labels, updateLabel, loadComments } = useBoard();
  const { currentUser } = useAuth();
  const card = cards.find((c) => c.id === cardId);
 // const [titleDraft, setTitleDraft] = useState(card.title);
  const [titleDraft, setTitleDraft] = useState(card?.title ?? "");
  const [descDraft, setDescDraft] = useState(card?.description ?? "");
  const [completed, setCompleted] = useState(card?.completed ?? false);
  const [newComment, setNewComment] = useState("");
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editingCommentText, setEditingCommentText] = useState("");
  const [editingLabelId, setEditingLabelId] = useState(null);
  const [editingLabelName, setEditingLabelName] = useState("");
  const [editingLabelColor, setEditingLabelColor] = useState("");
  useEffect(() => {
    function onKey(e) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

   useEffect(() => {
  if (card?.title) setTitleDraft(card.title);
}, [card?.title]);//3shan yeb2a updated if m4's editing was done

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
          <X size={18} />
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
                 onChange={(e) => updateCard(card.id, { dueDate: e.target.value })}
             />
        <button
          className={`due-badge due-badge--${dueDateStatus}`}
          onClick={() => {
            const newCompleted = !completed;
            setCompleted(newCompleted);
            updateCard(card.id, { completed: newCompleted });
        }}
      >
        {completed ? "Complete" : dueDateStatus === "overdue" ? "incomplete" : dueDateStatus === "due-soon" ? "Due Soon" : "Mark Complete"}
      </button>
    </div>
   )}
  {!card.dueDate && (
    <button
      className="modal-add-btn"
      onClick={() => updateCard(card.id, { dueDate: new Date().toISOString().split("T")[0] })}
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
            <button onClick={() =>
              updateCard(card.id, {
               assignees: card.assignees.filter((a) => a.id !== member.id),
              })
        }>×</button>
      </div>
    ))}
  </div>

  {boardMembers.filter((m) => !card.assignees.some((a) => a.id === m.id)).length > 0 && (
    <div className="modal-member-list">
      <p>Add member:</p>
      {boardMembers
        .filter((m) => !card.assignees.some((a) => a.id === m.id))
        .map((member) => (
          <button
            key={member.id}
            className="modal-add-btn"
            onClick={() =>
              updateCard(card.id, {
                assignees: [...card.assignees, member],
              })
            }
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
        <button onClick={() =>
          updateCard(card.id, {
            labels: card.labels.filter((l) => l.id !== label.id),
          })
        }>×</button>
      </div>
    ))}
  </div>

  {labels.filter((l) => !card.labels.some((cl) => cl.id === l.id)).length > 0 && (
    <div className="modal-label-list">
      <p>Add label:</p>
      {labels
        .filter((l) => !card.labels.some((cl) => cl.id === l.id))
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
              </div>
            ) : (
              <div className="label-row">
                <button
                  className="modal-add-btn"
                  style={{ backgroundColor: label.color }}
                  onClick={() =>
                    updateCard(card.id, {
                      labels: [...card.labels, label],
                    })
                  }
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