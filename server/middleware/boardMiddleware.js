
const mongoose = require('mongoose');
const Board = require('../models/Board');

// Check whether the logged-in user belongs to the board
const requireBoardMember = async (req, res, next) => {
    try {
        const { boardId } = req.params;

        // Validate board ID
        if (!mongoose.Types.ObjectId.isValid(boardId)) {
            return res.status(400).json({
                message: 'Invalid board ID'
            });
        }

        const board = await Board.findOne({
            _id: boardId,
            members: req.user._id
        });

        if (!board) {
            return res.status(404).json({
                message: 'Board not found or you do not have access'
            });
        }

        req.board = board;
        next();

    } catch (error) {
        next(error);
    }
};

// Check whether the logged-in user owns the board
const requireBoardOwner = async (req, res, next) => {
    try {
        const { boardId } = req.params;

        // Validate board ID
        if (!mongoose.Types.ObjectId.isValid(boardId)) {
            return res.status(400).json({
                message: 'Invalid board ID'
            });
        }

        const board = await Board.findOne({
            _id: boardId,
            owner: req.user._id
        });

        if (!board) {
            return res.status(404).json({
                message: 'Board not found or you are not the owner'
            });
        }

        req.board = board;
        next();

    } catch (error) {
        next(error);
    }
};

module.exports = {
    requireBoardMember,
    requireBoardOwner
};
