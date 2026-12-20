import { Fragment, useRef, useState } from "react";
//import FilterBar from "./FilterBar";

import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  horizontalListSortingStrategy,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import DragNDropList from "./DragNDropList";
import List from "./List";
import AddListForm from "./addListForm";
import DeleteListModal from "./DeleteListModal";
import useBoardLists from "../../hooks/useBoardLists";
import { useBoard } from "../../context/BoardContext";
import Card from "../Card";
import AddCard from "../AddCard";
import CardModal from "../CardModal";
import "./board.css";
import ListSkeleton from "./ListSkeleton";
import EmptyBoard from "./EmptyBoard";

import useCollapsedLists from "../../hooks/useCollapsedLists";
import CopyListModal from "./CopyListModal";
import usePinnedList from "../../hooks/usePinnedList";
import usePinnedOffsets from "../../hooks/usePinnedOffsets";

export default function BoardCanvas({ boardId, onSelectCard }) {
  /* m3*/
    /*const { lists, isLoading, error, clearError, addList, renameList, deleteList, reorderLists,setListColor,copyList } =
    useBoardLists(boardId);*/
    const boardListsApi = useBoardLists(boardId);
    console.log("boardListsApi keys:", Object.keys(boardListsApi));
    const {
    lists,
    isLoading,
    error,
    clearError,
    addList,
    renameList,
    deleteList, 
    reorderLists,
    setListColor,
    copyList,
    } = boardListsApi;
   
    const { isCollapsed, toggleCollapsed } = useCollapsedLists(boardId);
    const [listToCopy, setListToCopy] = useState(null);
    const { pinnedIds, isPinned, togglePinned } = usePinnedList(boardId);

    const canvasRef = useRef(null);      // <-- add
    usePinnedOffsets(canvasRef);  

    const pinnedLists = lists.filter((l) => isPinned(l.id)); // get pinned lists in order they appear in the lists array
    const unpinnedLists = lists.filter((l) => !isPinned(l.id));
    const lastPinnedId = unpinnedLists.length > 0 ? pinnedLists.at(-1)?.id : null;
    
  const { getCardsByList, addCard, updateCard, deleteCard, moveCard } = useBoard();

  const [listToDelete, setListToDelete] = useState(null);
  const [activeList, setActiveList] = useState(null);
  const [activeCard, setActiveCard] = useState(null);
  const [openComposerListId, setOpenComposerListId] = useState(null);
  const [selectedCardId, setSelectedCardId] = useState(null);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const confirmDelete = () => {
    deleteList(listToDelete.id);
    setListToDelete(null);
  };

  const handleDragStart = ({ active }) => {
    const type = active.data.current?.type;
    if (type === "list") {
      setActiveList(lists.find((l) => l.id === active.data.current.listId) ?? null);
    } else if (type === "card") {
      const sourceListId = active.data.current.listId;
      const found = getCardsByList(sourceListId).find(
        (c) => c.id === active.data.current.cardId
      );
      setActiveCard(found ?? null);
    }
  };

  const handleDragEnd = ({ active, over }) => {
    const activeType = active.data.current?.type;
    setActiveList(null);
    setActiveCard(null);
    if (!over || active.id === over.id) return;

    if (activeType === "list" && over.data.current?.type === "list") { //pinned lists cannot be moved to unpinned lists and vice versa
      const fromId = active.data.current.listId; // the list being dragged - - taba3 dnd/dragndrop
      const toId = over.data.current.listId; //target
      if (isPinned(fromId) !== isPinned(toId)) return; //if one is pinned and the other is not no reordering
      reorderLists(fromId, toId);
      return;
    }

    if (activeType === "card") {
      const cardId = active.data.current.cardId;
      const fromListId = active.data.current.listId;
      const overType = over.data.current?.type;

      let toListId = fromListId;
      let targetCards = [];
      let newIndex = 0;

      if (overType === "card") {
        toListId = over.data.current.listId;
        targetCards = getCardsByList(toListId);
        const overIndex = targetCards.findIndex((c) => c.id === over.data.current.cardId);
        newIndex = overIndex >= 0 ? overIndex : targetCards.length;
      } else if (overType === "list") {
        toListId = over.data.current.listId;
        targetCards = getCardsByList(toListId);
        newIndex = targetCards.length;
      } else {
        return;
      }

      moveCard(cardId, toListId, newIndex);
    } 
  };

  const actionsFor = (list, index) => ({
    onRename: renameList,
    onDeleteRequest: () => setListToDelete(list),
    onMoveLeft: () => reorderLists(list.id, lists[index - 1].id),
    onMoveRight: () => reorderLists(list.id, lists[index + 1].id),
    canMoveLeft: index > 0,
    canMoveRight: index < lists.length - 1,
    onChangeColor: (color) => setListColor(list.id, color),
    onCopyRequest: () => setListToCopy(list),
    onTogglePin: () => togglePinned(list.id),
    isPinned: isPinned(list.id),
  });

  

  if (isLoading) {
    return (
      <div className="board-canvas">
        <ListSkeleton />
        <ListSkeleton cards={3} />
        <ListSkeleton cards={1} />
      </div>
    );
  }

  return (
    <div className="board-canvas" ref={canvasRef}>
      {/* Show an error banner above the empty-board state if an action fails - m3*/}
      {error && (
        <div className="board-error" role="alert">
          <span>{error}</span>
          <button onClick={clearError} aria-label="Dismiss error">×</button>
        </div>
      )}

      {lists.length === 0 && <EmptyBoard />}
        

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={() => {
          setActiveList(null);
          setActiveCard(null);
        }}
      >
        <SortableContext
          items={lists.map((l) => `list-${l.id}`)}
          strategy={horizontalListSortingStrategy}
        >
          {lists.map((list, index) => {
            const listCards = getCardsByList(list.id);
            return (
             <Fragment key={list.id}> 
              <DragNDropList
                
                list={list}
                lastPinned={list.id === lastPinnedId}
                cardCount={listCards.length}
                actions={actionsFor(list, index)}
                collapsed={isCollapsed(list.id)}
                onToggleCollapse={() => toggleCollapsed(list.id)}
                pinned={isPinned(list.id)}
                
                footer={
                  <AddCard
                    isOpen={openComposerListId === list.id}
                    onOpen={() => setOpenComposerListId(list.id)}
                    onClose={() => setOpenComposerListId(null)}
                    onAdd={(title) => addCard(list.id, title)}
                  />
                }
              >
                <SortableContext
                  items={listCards.map((c) => c.id)}
                  strategy={verticalListSortingStrategy}
                >
                  {listCards.map((card) => (
                    <Card
                      key={card.id}
                      card={card}
                      onClick={() => setSelectedCardId(card.id)}
                      onUpdate={updateCard}
                      onDelete={deleteCard}
                    />
                  ))}
                </SortableContext>
              </DragNDropList>
              
             </Fragment>
              
              
            );
          })}
        </SortableContext>

        <DragOverlay>
          {activeList ? (

            <div className={`list-overlay${isCollapsed(activeList.id) ? " is-collapsed" : ""}`}>
              <List 
              list={activeList} 
              cardCount={getCardsByList(activeList.id).length}
              collapsed={isCollapsed(activeList.id)}
              >

                {getCardsByList(activeList.id).map((card) => (
                  <Card key={card.id} card={card} />
                ))}
              </List>
            </div>
          ) : activeCard ? (
            <div className="card-overlay">
              <Card card={activeCard} />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
      <CardModal cardId={selectedCardId} onClose={() => setSelectedCardId(null)} />

      <div className="add-list-slot">
        <AddListForm onAdd={addList} />
      </div>

      <DeleteListModal
        list={listToDelete}
        isOpen={listToDelete !== null}
        onCancel={() => setListToDelete(null)}
        onConfirm={confirmDelete}
      />
      <CopyListModal
        list={listToCopy}
        isOpen={listToCopy !== null}
        onCancel={() => setListToCopy(null)}
        onConfirm={(title) => {
          copyList(listToCopy.id, title);
          setListToCopy(null);
        }}

      
      />
    </div>
  );
}