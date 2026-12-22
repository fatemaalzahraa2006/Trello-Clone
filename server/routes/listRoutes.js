const express = require('express');
const router = express.Router();

const protect = require('../middleware/authMiddleware');
const { requireBoardMember } = require('../middleware/boardMiddleware');

const {
    getLists,
    createList,
    updateList,
    reorderLists,
    deleteList,
    copyList
} = require('../controllers/listController');

// Every list operation needs a logged-in member of the board
router.get('/:boardId/lists', protect, requireBoardMember, getLists);
router.post('/:boardId/lists', protect, requireBoardMember, createList);

// Must come before '/:boardId/lists/:listId', so "order" is not read as a list ID
router.put('/:boardId/lists/order', protect, requireBoardMember, reorderLists);
router.post('/:boardId/lists/:listId/copy', protect, requireBoardMember, copyList);

router.put('/:boardId/lists/:listId', protect, requireBoardMember, updateList);
router.delete('/:boardId/lists/:listId', protect, requireBoardMember, deleteList);

module.exports = router;