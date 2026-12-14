const express = require('express');
const router = express.Router();

const protect = require('../middleware/authMiddleware');
const { requireBoardMember } = require('../middleware/boardMiddleware');

const {
    getLists,
    createList,
    renameList,
    reorderLists,
    deleteList
} = require('../controllers/listController');

// Every list operation needs a logged-in member of the board
router.get('/:boardId/lists', protect, requireBoardMember, getLists);
router.post('/:boardId/lists', protect, requireBoardMember, createList);

// Must come before '/:boardId/lists/:listId', so "order" is not read as a list ID
router.put('/:boardId/lists/order', protect, requireBoardMember, reorderLists);

router.put('/:boardId/lists/:listId', protect, requireBoardMember, renameList);
router.delete('/:boardId/lists/:listId', protect, requireBoardMember, deleteList);

module.exports = router;