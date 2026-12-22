const express = require('express');
const protect = require('../middleware/authMiddleware');
const cardMiddleware = require('../middleware/cardMiddleware');
const cardAssigneeController = require('../controllers/cardAssigneeController');

const router = express.Router();

// Assignees of one card ( is the user a member of this card's board?)
router.post('/cards/:cardId/assignees/:userId', protect, cardMiddleware.requireCardMember, cardAssigneeController.addAssignee);
router.delete('/cards/:cardId/assignees/:userId', protect, cardMiddleware.requireCardMember, cardAssigneeController.removeAssignee);

module.exports = router;