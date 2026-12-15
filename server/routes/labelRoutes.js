const express = require('express');
const protect = require('../middleware/authMiddleware');
const boardMiddleware = require('../middleware/boardMiddleware');
const labelMiddleware = require('../middleware/labelMiddleware');
const labelController = require('../controllers/labelController');
const cardMiddleware = require('../middleware/cardMiddleware');
const cardLabelController = require('../controllers/cardLabelController');
const router = express.Router();

// Labels of one board (M2's check: is the user a member of this board?)
router.get('/boards/:boardId/labels', protect, boardMiddleware.requireBoardMember, labelController.getLabels);
router.post('/boards/:boardId/labels', protect, boardMiddleware.requireBoardMember, labelController.createLabel);

// One label (our check: is the user a member of this label's board?)
router.put('/labels/:labelId', protect, labelMiddleware.requireLabelMember, labelController.updateLabel);
router.delete('/labels/:labelId', protect, labelMiddleware.requireLabelMember, labelController.deleteLabel);
// Labels on one card (  is the user a member of this card's board?)
router.post('/cards/:cardId/labels/:labelId', protect, cardMiddleware.requireCardMember, cardLabelController.addLabelToCard);
router.delete('/cards/:cardId/labels/:labelId', protect, cardMiddleware.requireCardMember, cardLabelController.removeLabelFromCard);
module.exports = router;