
const Board = require('../models/Board');
const User = require('../models/User');
const List = require('../models/List');
const Card = require('../models/Card');
const mongoose = require('mongoose');
const Comment = require('../models/Comment');
const Label = require('../models/Label');

const {
    removeUserFromBoard,
    emitToBoard,
    emitToUsers
} = require('../socket');


// CREATE A BOARD
const createBoard = async (req, res) => {
    try {
        const { title, background } = req.body;

        if (!title || !title.trim()) {
            return res.status(400).json({
                message: 'Board title is required'
            });
        }

        if (title.trim().length > 100) {
            return res.status(400).json({
                message: 'Board title cannot exceed 100 characters'
            });
        }

        const board = await Board.create({
            title: title.trim(),
            background: background || '#0079bf',
            owner: req.user._id,
            members: [req.user._id]
        });

        // M3 - Create default lists
        await List.insertMany([
            { title: 'To Do', board: board._id, position: 1 },
            { title: 'Doing', board: board._id, position: 2 },
            { title: 'Done', board: board._id, position: 3 }
        ]);

        await board.populate('owner', 'name email avatar');
        await board.populate('members', 'name email avatar');

        // Notify the creator's other connected sessions
        const io = req.app.get('io');

        if (io) {
            emitToUsers(io, [req.user._id], 'boards:refresh');
        }

        res.status(201).json({
            message: 'Board created successfully',
            board
        });

    } catch (error) {
        console.error('Create board error:', error);

        res.status(500).json({
            message: 'Server error while creating board'
        });
    }
};


// GET THE LOGGED-IN USER'S BOARDS
const getBoards = async (req, res) => {
    try {
        const yourBoards = await Board.find({
            owner: req.user._id
        })
            .populate('owner', 'name email avatar')
            .populate('members', 'name email avatar');

        const sharedBoards = await Board.find({
            members: req.user._id,
            owner: { $ne: req.user._id }
        })
            .populate('owner', 'name email avatar')
            .populate('members', 'name email avatar');

        res.status(200).json({
            yourBoards,
            sharedBoards
        });

    } catch (error) {
        console.error('Get boards error:', error);

        res.status(500).json({
            message: 'Server error while retrieving boards'
        });
    }
};


// UPDATE BOARD
const updateBoard = async (req, res) => {
    try {
        const { title } = req.body;

        if (!title || !title.trim()) {
            return res.status(400).json({
                message: 'Board title is required'
            });
        }

        if (title.trim().length > 100) {
            return res.status(400).json({
                message: 'Board title cannot exceed 100 characters'
            });
        }

        req.board.title = title.trim();

        await req.board.save();

        const io = req.app.get('io');

        if (io) {
            emitToBoard(io, req.board._id, 'board:updated', {
                title: req.board.title
            });

            emitToUsers(
                io,
                req.board.members,
                'boards:refresh'
            );
        }

        res.status(200).json({
            message: 'Board updated successfully',
            board: req.board
        });

    } catch (error) {
        console.error('Update board error:', error);

        res.status(500).json({
            message: 'Server error while updating board'
        });
    }
};


// INVITE A MEMBER
const inviteMember = async (req, res) => {
    try {
        const { email } = req.body;
        const board = req.board;

        if (!email || !/^\S+@\S+\.\S+$/.test(email.trim())) {
            return res.status(400).json({
                message: 'Please provide a valid email address'
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const invitedUser = await User.findOne({
            email: normalizedEmail
        });

        if (!invitedUser) {
            return res.status(404).json({
                message: 'No user found with this email'
            });
        }

        if (invitedUser._id.equals(req.user._id)) {
            return res.status(400).json({
                message: 'You cannot invite yourself'
            });
        }

        if (board.members.some(member =>
            member.equals(invitedUser._id)
        )) {
            return res.status(409).json({
                message: 'User is already a member'
            });
        }

        board.members.push(invitedUser._id);

        await board.save();

        const io = req.app.get('io');

        if (io) {
            emitToBoard(io, board._id, 'board:members-updated');

            // Includes the newly invited user
            emitToUsers(
                io,
                board.members,
                'boards:refresh'
            );
        }

        res.status(200).json({
            message: 'Member invited successfully',
            board
        });

    } catch (error) {
        console.error('Invite member error:', error);

        res.status(500).json({
            message: 'Server error while inviting member'
        });
    }
};


// GET BOARD MEMBERS
const getBoardMembers = async (req, res) => {
    try {
        const board = req.board;

        await board.populate('members', 'name email avatar');
        await board.populate('owner', 'name email avatar');

        res.status(200).json({
            members: board.members,
            owner: board.owner
        });

    } catch (error) {
        console.error('Get members error:', error);

        res.status(500).json({
            message: 'Server error while retrieving members'
        });
    }
};


// REMOVE A MEMBER
const removeMember = async (req, res) => {
    try {
        const { memberId } = req.params;
        const board = req.board;

        if (!mongoose.Types.ObjectId.isValid(memberId)) {
            return res.status(400).json({
                message: 'Invalid member ID'
            });
        }

        if (String(board.owner) === String(memberId)) {
            return res.status(400).json({
                message: 'The board owner cannot be removed'
            });
        }

        const isMember = board.members.some(
            member => String(member) === String(memberId)
        );

        if (!isMember) {
            return res.status(404).json({
                message: 'Member not found in this board'
            });
        }

        board.members = board.members.filter(
            member => String(member) !== String(memberId)
        );

        await board.save();

        const io = req.app.get('io');

        if (io) {
            // Remove the user's access to the active board room
            await removeUserFromBoard(io, board._id, memberId);

            emitToBoard(io, board._id, 'board:members-updated');

            // Notify remaining members and the removed member
            emitToUsers(
                io,
                [...board.members, memberId],
                'boards:refresh'
            );
        }

        res.status(200).json({
            message: 'Member removed successfully'
        });

    } catch (error) {
        console.error('Remove member error:', error);

        res.status(500).json({
            message: 'Server error while removing member'
        });
    }
};


// DELETE BOARD
const deleteBoard = async (req, res) => {
    try {
        const board = req.board;

        // Keep member IDs before deleting the board
        const affectedUsers = [...board.members];

        // M3 - Delete the cards of the board's lists first, then the lists
        const boardLists = await List.find({
            board: board._id
        }).select('_id');

        const boardCards = await Card.find({
            list: { $in: boardLists.map(l => l._id) }
        });

        const boardCardIds = boardCards.map(c => c._id);

        await Comment.deleteMany({
            card: { $in: boardCardIds }
        });

        await Label.deleteMany({
            board: board._id
        });

        await Card.deleteMany({
            list: { $in: boardLists.map(l => l._id) }
        });

        await List.deleteMany({
            board: board._id
        });

        await board.deleteOne();

        const io = req.app.get('io');

        if (io) {
            emitToBoard(io, board._id, 'board:deleted');

            emitToUsers(
                io,
                affectedUsers,
                'boards:refresh'
            );
        }

        res.status(200).json({
            message: 'Board deleted successfully'
        });

    } catch (error) {
        console.error('Delete board error:', error);

        res.status(500).json({
            message: 'Server error while deleting board'
        });
    }
};


module.exports = {
    createBoard,
    getBoards,
    updateBoard,
    inviteMember,
    getBoardMembers,
    removeMember,
    deleteBoard
};
