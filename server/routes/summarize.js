const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const protect = require('../middleware/authMiddleware');
const Card = require('../models/Card');
const List = require('../models/List');
const Comment = require('../models/Comment');
const { isBoardMember } = require('../socket');
const { generateSummary } = require('../services/aiSummary');

// POST /api/cards/:cardId/summarize -> { summary }
router.post('/cards/:cardId/summarize', protect, async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.cardId)) {
            return res.status(404).json({ message: 'Card not found' });
        }
        const card = await Card.findById(req.params.cardId).select('list');
        if (!card) return res.status(404).json({ message: 'Card not found' });

        // card -> list -> board, then the same members-only rule as everywhere else
        const list = await List.findById(card.list).select('board');
        if (!list || !(await isBoardMember(req.user._id, list.board))) {
            return res.status(403).json({ message: 'Not allowed' });
        }

        const comments = await Comment.find({ card: card._id })
            .sort({ createdAt: 1 }) // oldest first, so the AI reads the thread in order
            .select('authorName text');
        if (comments.length === 0) {
            return res.status(400).json({ message: 'No comments to summarize' });
        }

        const thread = comments.map((c) => c.authorName + ': ' + c.text).join('\n');
        const summary = await generateSummary(thread);
        res.json({ summary });
    } catch (err) {
        console.error(err.message); // never log the API key
        res.status(502).json({ message: 'AI service failed' });
    }
});

module.exports = router;