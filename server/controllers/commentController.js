const Comment = require('../models/Comment');
const announceCardDetails = require('../announceCardDetails');

// returns all the comments of one card wa newest first
const getComments = async (req, res) => {
    try {
        const cardId = req.params.cardId;
        const comments = await Comment.find({ card: cardId });

        comments.sort((a, b) => b.createdAt - a.createdAt);

        res.json(comments);
    } catch (error) {
        if (error.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid id' });
        }
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};



const createComment = async (req, res) => {
    try {
        const cardId = req.params.cardId;

        let text;
        if (req.body) {
            text = req.body.text;
        }

        if (typeof text !== 'string' || text.trim() === '') {
           return res.status(400).json({ message: 'Comment cannot be empty' });
        }
        if (text.trim().length > 2000) {
           return res.status(400).json({ message: 'Comment cannot be longer than 2000 characters' });
        }

        const comment = await Comment.create({
            card: cardId,
            author: req.user._id,
            authorName: req.user.name,
            text: text
        });
        announceCardDetails(req, req.boardId, cardId);
        res.status(201).json(comment);
    } catch (error) {
        if (error.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid id' });
        }
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

const updateComment = async (req, res) => {
    try {
        const commentId = req.params.commentId;

        let text;
        if (req.body) {
            text = req.body.text;
        }

        if (typeof text !== 'string' || text.trim() === '') {
           return res.status(400).json({ message: 'Comment cannot be empty' });
        }
       if (text.trim().length > 2000) {
          return res.status(400).json({ message: 'Comment cannot be longer than 2000 characters' });
        }

        const results = await Comment.find({ _id: commentId });
        const comment = results[0];

        if (!comment) {
            return res.status(404).json({ message: 'Comment not found' });
        }
        const authorId = String(comment.author);
        const userId = String(req.user._id);

        if (authorId !== userId) {
            return res.status(403).json({ message: 'You can only edit your own comments' });
        }

        comment.text = text;
        await comment.save();
        announceCardDetails(req, req.boardId, comment.card);
        res.json(comment);
    } catch (error) {
        if (error.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid id' });
        }
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};


const deleteComment = async (req, res) => {
    try {
        const commentId = req.params.commentId;

      
        const results = await Comment.find({ _id: commentId });
        const comment = results[0];

        if (!comment) {
            return res.status(404).json({ message: 'Comment not found' });
        }

      
        const authorId = String(comment.author);
        const userId = String(req.user._id);

        if (authorId !== userId) {
            return res.status(403).json({ message: 'You can only delete your own comments' });
        }

       
        await Comment.deleteOne({ _id: commentId });
        announceCardDetails(req, req.boardId, comment.card);
        res.json({ message: 'Comment deleted' });
    } catch (error) {
        if (error.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid id' });
        }
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

module.exports = { getComments, createComment, updateComment, deleteComment };