
const express = require('express');
const router = express.Router();

const protect = require('../middleware/authMiddleware');

const {
    requireBoardMember,
    requireBoardOwner
} = require('../middleware/boardMiddleware');

const {
    createBoard,
    getBoards,
    updateBoard,
    inviteMember,
    getBoardMembers,
    removeMember,
    deleteBoard
} = require('../controllers/boardController');

// Board creation and listing
router.post('/', protect, createBoard);
router.get('/', protect, getBoards);

// Board operations
router.put('/:boardId', protect, requireBoardOwner, updateBoard);
router.delete('/:boardId', protect, requireBoardOwner, deleteBoard);

// Membership operations
router.post('/:boardId/members', protect, requireBoardOwner, inviteMember);
router.get('/:boardId/members', protect, requireBoardMember, getBoardMembers);
router.delete('/:boardId/members/:memberId', protect, requireBoardOwner, removeMember);

module.exports = router;
