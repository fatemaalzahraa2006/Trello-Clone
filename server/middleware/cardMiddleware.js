const Card = require('../models/Card');
const List = require('../models/List');
const Board = require('../models/Board');
const Comment = require('../models/Comment');

// Helper: is this user a member of the board that this card belongs to?
const isMemberOfCardBoard = async (cardId, userId) => {
   
    const cards = await Card.find({ _id: cardId });
    const card = cards[0];
    if (!card) {
        return false;
    }

    const lists = await List.find({ _id: card.list });
    const list = lists[0];
    if (!list) {
        return false;
    }

    const boards = await Board.find({ _id: list.board, members: userId });
    const board = boards[0];
    if (!board) {
        return false;
    }

    return board._id;
};

const requireCardMember = async (req, res, next) => {
    try {
        const cardId = req.params.cardId;
        const userId = req.user._id;

        const boardId = await isMemberOfCardBoard(cardId, userId);

        if (!boardId) {
            return res.status(404).json({ message: 'Card not found or you do not have access' });
        }
        req.boardId = boardId;
        next();
    } catch (error) {
        if (error.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid id' });
        }
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

const requireCommentMember = async (req, res, next) => {
    try {
        const commentId = req.params.commentId;
        const userId = req.user._id;

        
        const comments = await Comment.find({ _id: commentId });
        const comment = comments[0];

        if (!comment) {
            return res.status(404).json({ message: 'Comment not found' });
        }
        const boardId = await isMemberOfCardBoard(comment.card, userId);

        if (!boardId) {
            return res.status(404).json({ message: 'Comment not found or you do not have access' });
        }
        req.boardId = boardId;

        next();
    } catch (error) {
        if (error.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid id' });
        }
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

module.exports = { requireCardMember, requireCommentMember };