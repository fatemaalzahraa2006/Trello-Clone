const express = require('express');
const protect = require('../middleware/authMiddleware');
const cardMiddleware = require('../middleware/cardMiddleware');
const cardDueDateController = require('../controllers/cardDueDateController');

const router = express.Router();

// Due date of one card ( is the user a member of this card's board?)
router.put('/cards/:cardId/due', protect, cardMiddleware.requireCardMember, cardDueDateController.updateDueDate);

module.exports = router;