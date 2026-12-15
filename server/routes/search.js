const express = require('express');
const router = express.Router();
const protect = require('../middleware/authMiddleware');
const Board = require('../models/Board');
const List = require('../models/List');
const Card = require('../models/Card');

// GET /api/search?q=word  ->  { boards: [...], cards: [...] }
// ACCESS RULE: only look inside boards the user is a member of.
router.get('/search', protect, async (req, res) => {
    try {
        const q = String(req.query.q || '').trim();
        if (!q) return res.json({ boards: [], cards: [] });

        // Escape regex symbols so the user's text is matched literally
        const safe = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(safe, 'i'); // case-insensitive "contains"

        // 1) Boards this user belongs to (same rule as M2's "my boards")
        const myBoards = await Board.find({ members: req.user._id })
            .select('title background');
        const boards = myBoards.filter((b) => regex.test(b.title)).slice(0, 10);

        // 2) Lists on those boards, remembering which board each list is on
        const lists = await List.find({
            board: { $in: myBoards.map((b) => b._id) }
        }).select('board');
        const boardOfList = {};
        lists.forEach((l) => {
            boardOfList[String(l._id)] = String(l.board);
        });

        // 3) Cards in those lists whose title matches
        const cards = await Card.find({
            list: { $in: lists.map((l) => l._id) },
            title: regex
        })
            .limit(20)
            .select('title list');

        // 4) Send each card with its board id, so the frontend can open it
        res.json({
            boards,
            cards: cards.map((c) => ({
                _id: c._id,
                title: c.title,
                list: c.list,
                board: boardOfList[String(c.list)]
            }))
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Search failed' });
    }
});

module.exports = router;