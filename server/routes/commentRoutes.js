const express = require('express');
const protect = require('../middleware/authMiddleware');
const cardMiddleware = require('../middleware/cardMiddleware');
const commentController = require('../controllers/commentController');
const router = express.Router();

router.get('/cards/:cardId/comments', protect, cardMiddleware.requireCardMember, commentController.getComments);
router.post('/cards/:cardId/comments', protect, cardMiddleware.requireCardMember, commentController.createComment);
router.put('/comments/:commentId', protect, cardMiddleware.requireCommentMember, commentController.updateComment);
router.delete('/comments/:commentId', protect, cardMiddleware.requireCommentMember, commentController.deleteComment);

module.exports = router;