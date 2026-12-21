import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { mockCards, boardLabels } from "../mockData";
import * as cardApi from "../services/cardService";
import { useBoardSocket } from "../hooks/useBoardSocket";
import { useAuth } from "./AuthContext";
import * as commentApi from "../services/commentService";
import api from "../services/api";
import * as labelApi from "../services/labelService";
import * as assigneeApi from "../services/assigneeService";
import * as dueDateApi from "../services/dueDateService";
const BoardContext = createContext(null);



// Only these fields are stored by the backend. Labels, assignees and
// comments are still local until M5's backend exists.
const SERVER_FIELDS = ["title", "description", "dueDate", "completed"];
const SYNC_FIELDS = [...SERVER_FIELDS, "listId", "position"];
// Mock cards have ids like "c1". Real cards have a 24-character database id.
const isServerId = (id) => /^[a-f\d]{24}$/i.test(String(id));

// Give every card a position that matches its order inside its own list
function reindex(cards) {
  const counters = {};
  return cards.map((c) => {
    counters[c.listId] = (counters[c.listId] || 0) + 1;
    return { ...c, position: counters[c.listId] };
  });
}
//malak: is this id inside this list of ids?
function idsInclude(ids, id) {
  for (let i = 0; i < ids.length; i++) {
    if (ids[i] === id) {
      return true;
    }
  }
  return false;
}

export function BoardProvider({ children, boardId }) {
  const [cards, setCards] = useState(mockCards);
 
  const [filterLabelId, setFilterLabelId] = useState(null); //malak
  const [labels, setLabels] = useState([]); //malak
    // Reload the cards from the server, keeping local-only fields (M6)
  const reloadCards = useCallback(async () => {
    try {
      const { data } = await api.get("/boards/" + boardId + "/lists");
      const lists = await Promise.all(
        data.lists.map((list) => cardApi.fetchCards(list._id))
      );
      const fresh = lists.flat();
      setCards((prev) =>
        fresh.map((f) => {
          const old = prev.find((c) => c.id === f.id);
          if (!old) return f;
          const synced = {};
          SYNC_FIELDS.forEach((k) => {
            synced[k] = f[k];
          });
          return { ...old, ...synced };
        })
      );
    } catch (error) {
      console.error("Could not refresh cards", error);
    }
  }, [boardId]);
  const [members, setMembers] = useState([]); //malak

  // Join this board's room and refresh when someone else changes a card (M6)
  const { currentUser } = useAuth();
  const myId = currentUser?._id || currentUser?.id;
  const { subscribe } = useBoardSocket(boardId);

  useEffect(() => {
    const onChange = (payload) => {
      // My own action is already on my screen
      if (payload && payload.actorId && String(payload.actorId) === String(myId)) return;
      reloadCards();
    };
        const events = ["card:created", "card:updated", "card:deleted", "card:moved", "list:deleted"];
    const stops = events.map((e) => subscribe(e, onChange));
    return () => stops.forEach((stop) => stop());
  }, [subscribe, reloadCards, myId]);
    
  useEffect(() => {
    async function reloadCardDetails(payload) {
      // My own change is already on my screen
      if (payload.actorId === String(myId)) {
        return;
      }

      try {
        const newLabels = await labelApi.fetchLabels(boardId);
        const newMembers = await assigneeApi.fetchBoardMembers(boardId);
        const { data } = await api.get(`/boards/${boardId}/lists`);

        // Get the cards of every list, one list at a time
        let newCards = [];
        for (let i = 0; i < data.lists.length; i++) {
          const listCards = await cardApi.fetchCards(data.lists[i]._id);
          newCards = newCards.concat(listCards);
        }

        // If the change was on one card, get that card's comments again
        let newComments = [];
        if (payload.cardId) {
          newComments = await commentApi.fetchComments(payload.cardId);
        }

        setLabels(newLabels);
        setMembers(newMembers);
        setCards((oldCards) =>
          newCards.map((card) => {
            const oldCard = oldCards.find((c) => c.id === card.id);
            const cardLabels = newLabels.filter((label) => idsInclude(card.labels, label.id));
            const cardAssignees = newMembers.filter((member) => idsInclude(card.assignees, member.id));

            // Keep the comments we already had, unless this is the changed card
            let comments = [];
            if (oldCard && oldCard.comments) {
              comments = oldCard.comments;
            }
            if (card.id === payload.cardId) {
              comments = newComments;
            }

            return {
              ...card,
              labels: cardLabels,
              assignees: cardAssignees,
              comments: comments,
              commentCount: comments.length,
            };
          })
        );
      } catch (error) {
        console.error("Could not reload card details", error);
      }
    }

    const stop = subscribe("card:details", reloadCardDetails);
    return () => stop();
  }, [subscribe, boardId, myId]);
  // Load the cards from the backend. If it fails (server off, not logged in),
  // we keep the mock cards so the app still works.
useEffect(() => {
  let cancelled = false;

  async function load() {
    try {
    
      const boardLabelsFromServer = await labelApi.fetchLabels(boardId);
      const boardMembersFromServer = await assigneeApi.fetchBoardMembers(boardId);
      const { data } = await api.get(`/boards/${boardId}/lists`);
      const lists = await Promise.all(
        data.lists.map((list) => cardApi.fetchCards(list._id))
      );
      const allCards = lists.flat();

        const cardsWithLabels = allCards.map((card) => {
        const cardLabels = boardLabelsFromServer.filter((label) => idsInclude(card.labels, label.id));
        const cardAssignees = boardMembersFromServer.filter((member) => idsInclude(card.assignees, member.id));
        return { ...card, labels: cardLabels, assignees: cardAssignees };
      });

      if (!cancelled) {
        setLabels(boardLabelsFromServer);
        setMembers(boardMembersFromServer);
        setCards(cardsWithLabels);
      }
    } catch (error) {
      console.error("Could not load cards, using mock data", error);
    }
  }

  if (boardId) load();

  return () => {
    cancelled = true;
  };
}, [boardId]);

  //malak: does this card have the label we are filtering by?
  function cardHasLabel(card, labelId) {
    for (let i = 0; i < card.labels.length; i++) {
      if (card.labels[i].id === labelId) {
        return true;
      }
    }
    return false;
  }

  function getCardsByList(listId) {
    return cards
      .filter((c) => c.listId === listId)
      .filter((c) => !filterLabelId || cardHasLabel(c, filterLabelId)) //malak
      .sort((a, b) => a.position - b.position);
  }

  // Create: we wait for the server because it gives the card its real id
  async function addCard(listId, title) {
    try {
      const card = await cardApi.createCard(listId, title);
      setCards((prev) => [...prev, card]);
    } catch (error) {
      console.error("Could not create card", error);
    }
  }

  // Optimistic: change the screen first, undo if the server refuses
  async function updateCard(id, changes) {
    const snapshot = cards;
    setCards((prev) => prev.map((c) => (c.id === id ? { ...c, ...changes } : c)));

    const serverChanges = {};
    for (const key of SERVER_FIELDS) {
      if (changes[key] !== undefined) serverChanges[key] = changes[key];
    }
    if (!isServerId(id) || Object.keys(serverChanges).length === 0) return;

    try {
      await cardApi.updateCard(id, serverChanges);
    } catch (error) {
      console.error("Could not update card", error);
      setCards(snapshot);
    }
  }

  async function deleteCard(id) {
    const snapshot = cards;
    setCards((prev) => prev.filter((c) => c.id !== id));
    if (!isServerId(id)) return;

    try {
      await cardApi.deleteCard(id);
    } catch (error) {
      console.error("Could not delete card", error);
      setCards(snapshot);
    }
  }

  // The one function for every move: same list (reorder) or another list (move)
  async function moveCard(cardId, toListId, newIndex) {
    const snapshot = cards;

    setCards((prev) => {
      const card = prev.find((c) => c.id === cardId);
      if (!card) return prev;

      const others = prev.filter((c) => c.id !== cardId);
      const target = others
        .filter((c) => c.listId === toListId)
        .sort((a, b) => a.position - b.position);
      const rest = others.filter((c) => c.listId !== toListId);

      target.splice(newIndex, 0, { ...card, listId: toListId });
      return reindex([...rest, ...target]);
    });

    if (!isServerId(cardId)) return;

    try {
      await cardApi.moveCard(cardId, toListId, newIndex);
    } catch (error) {
      console.error("Could not move card", error);
      setCards(snapshot);
    }
  }

  //malak: comments now come from the backend

  // Load the comments of one card and put them inside that card
  async function loadComments(cardId) {
    try {
      const comments = await commentApi.fetchComments(cardId);

      setCards((prev) =>
        prev.map((c) => {
          if (c.id !== cardId) {
            return c;
          }
          return { ...c, comments: comments, commentCount: comments.length };
        })
      );
    } catch (error) {
      console.error("Could not load comments", error);
    }
  }

  async function addComment(cardId, text) {
    try {
      const newComment = await commentApi.createComment(cardId, text);

      setCards((prev) =>
        prev.map((c) => {
          if (c.id !== cardId) {
            return c;
          }
          
          const updatedComments = [newComment, ...c.comments];
          return { ...c, comments: updatedComments, commentCount: updatedComments.length };
        })
      );
    } catch (error) {
      console.error("Could not add comment", error);
    }
  }

  async function updateComment(cardId, commentId, newText) {
    try {
      const updatedComment = await commentApi.updateComment(commentId, newText);

      setCards((prev) =>
        prev.map((c) => {
          if (c.id !== cardId) {
            return c;
          }
          const updatedComments = c.comments.map((cm) => {
            if (cm.id === commentId) {
              return updatedComment;
            }
            return cm;
          });
          return { ...c, comments: updatedComments };
        })
      );
    } catch (error) {
      console.error("Could not update comment", error);
    }
  }

  async function deleteComment(cardId, commentId) {
    try {
      await commentApi.deleteComment(commentId);

      setCards((prev) =>
        prev.map((c) => {
          if (c.id !== cardId) {
            return c;
          }
          const updatedComments = c.comments.filter((cm) => cm.id !== commentId);
          return { ...c, comments: updatedComments, commentCount: updatedComments.length };
        })
      );
    } catch (error) {
      console.error("Could not delete comment", error);
    }
  }

 //malak: labels now come from the backend

  async function createLabel(name, color) {
    try {
      const newLabel = await labelApi.createLabel(boardId, name, color);
      setLabels((prev) => [...prev, newLabel]);
    } catch (error) {
      console.error("Could not create label", error);
    }
  }

  async function updateLabel(id, changes) {
    try {
      const updatedLabel = await labelApi.updateLabel(id, changes);
      setLabels((prev) =>
        prev.map((l) => {
          if (l.id === id) {
            return updatedLabel;
          }
          return l;
        })
      );
      setCards((prev) =>
        prev.map((c) => {
          const newCardLabels = c.labels.map((l) => {
            if (l.id === id) {
              return updatedLabel;
            }
            return l;
          });
          return { ...c, labels: newCardLabels };
        })
      );
    } catch (error) {
      console.error("Could not update label", error);
    }
  }

  async function deleteLabel(id) {
    try {
      await labelApi.deleteLabel(id);
      setLabels((prev) => prev.filter((l) => l.id !== id));
      setCards((prev) =>
        prev.map((c) => {
          const newCardLabels = c.labels.filter((l) => l.id !== id);
          return { ...c, labels: newCardLabels };
        })
      );

      if (filterLabelId === id) {
        setFilterLabelId(null);
      }
    } catch (error) {
      console.error("Could not delete label", error);
    }
  }

  async function addLabelToCard(cardId, label) {
    try {
      await labelApi.addLabelToCard(cardId, label.id);

      setCards((prev) =>
        prev.map((c) => {
          if (c.id !== cardId) {
            return c;
          }
          const alreadyThere = cardHasLabel(c, label.id);
          if (alreadyThere) {
            return c;
          }
          return { ...c, labels: [...c.labels, label] };
        })
      );
    } catch (error) {
      console.error("Could not add label to card", error);
    }
  }

  async function removeLabelFromCard(cardId, labelId) {
    try {
      await labelApi.removeLabelFromCard(cardId, labelId);

      setCards((prev) =>
        prev.map((c) => {
          if (c.id !== cardId) {
            return c;
          }
          const newCardLabels = c.labels.filter((l) => l.id !== labelId);
          return { ...c, labels: newCardLabels };
        })
      );
    } catch (error) {
      console.error("Could not remove label from card", error);
    }
  }
    //malak backend assignees

  // Is this person already assigned to this card?
  function cardHasAssignee(card, memberId) {
    for (let i = 0; i < card.assignees.length; i++) {
      if (card.assignees[i].id === memberId) {
        return true;
      }
    }
    return false;
  }

  async function addAssignee(cardId, member) {
    try {
      await assigneeApi.addAssignee(cardId, member.id);

      setCards((prev) =>
        prev.map((c) => {
          if (c.id !== cardId) {
            return c;
          }
          if (cardHasAssignee(c, member.id)) {
            return c;
          }
          return { ...c, assignees: [...c.assignees, member] };
        })
      );
    } catch (error) {
      console.error("Could not assign member", error);
    }
  }

  async function removeAssignee(cardId, memberId) {
    try {
      await assigneeApi.removeAssignee(cardId, memberId);

      setCards((prev) =>
        prev.map((c) => {
          if (c.id !== cardId) {
            return c;
          }
          const newAssignees = c.assignees.filter((a) => a.id !== memberId);
          return { ...c, assignees: newAssignees };
        })
      );
    } catch (error) {
      console.error("Could not unassign member", error);
    }
  }
    //malak: due dates go through their own endpoint
  async function setDueDate(cardId, changes) {
    try {
      await dueDateApi.updateDueDate(cardId, changes);

      setCards((prev) =>
        prev.map((c) => {
          if (c.id !== cardId) {
            return c;
          }
          const updatedCard = { ...c, ...changes };

          // Same rule as the backend: no date means not completed
          if (changes.dueDate === null) {
            updatedCard.completed = false;
          }
          return updatedCard;
        })
      );
    } catch (error) {
      console.error("Could not update due date", error);
    }
  }

  const value = { cards, getCardsByList, addCard, updateCard, deleteCard, moveCard, labels, updateLabel, createLabel, deleteLabel, addLabelToCard, removeLabelFromCard, filterLabelId, setFilterLabelId, addComment, updateComment, deleteComment,loadComments ,members, addAssignee, removeAssignee,setDueDate};
  return <BoardContext.Provider value={value}>{children}</BoardContext.Provider>;
}

export function useBoard() {
  return useContext(BoardContext);

}
