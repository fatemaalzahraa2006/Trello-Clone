
const Board = require('../models/Board');
const User = require('../models/User');
//m3
const List = require('../models/List');
const Card = require('../models/Card');
const mongoose = require('mongoose');
const { removeUserFromBoard } = require('../socket');
const Comment = require('../models/Comment');
const Label = require('../models/Label');
// CREATE A BOARD
const createBoard = async (req, res) => {
    try {
        const { title, background } = req.body;

        // Check that the board title is provided
        if (!title || !title.trim()) {
            return res.status(400).json({
                message: 'Board title is required'
            });
        }

        // Check maximum title length
        if (title.trim().length > 100) {
            return res.status(400).json({
                message: 'Board title cannot exceed 100 characters'
            });
        }

        // Create the board in MongoDB
        const board = await Board.create({
    title: title.trim(),
    background: background || '#0079bf',
    owner: req.user._id,
    members: [req.user._id]
});

//m3 - default lists for the new board
        
await List.insertMany([
            { title: 'To Do', board: board._id, position: 1 },
            { title: 'Doing', board: board._id, position: 2 },
            { title: 'Done', board: board._id, position: 3 }
        ]);      
//m3 end
        
await board.populate('owner', 'name email avatar');
await board.populate('members', 'name email avatar');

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
        // Boards created by the logged-in user
        const yourBoards = await Board.find({
            owner: req.user._id
        })
            .populate('owner', 'name email avatar')
            .populate('members', 'name email avatar');

        // Boards owned by someone else but shared with this user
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

        // Check maximum title length
        if (title.trim().length > 100) {
            return res.status(400).json({
                message: 'Board title cannot exceed 100 characters'
            });
        }

        req.board.title = title.trim();

        await req.board.save();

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

        // Normalize email before searching
        const normalizedEmail = email.trim().toLowerCase();

        // Find the invited user
        const invitedUser = await User.findOne({
            email: normalizedEmail
        });

        if (!invitedUser) {
            return res.status(404).json({
                message: 'No user found with this email'
            });
        }

        // Prevent inviting yourself
        if (invitedUser._id.equals(req.user._id)) {
            return res.status(400).json({
                message: 'You cannot invite yourself'
            });
        }

        // Prevent duplicate membership
        if (board.members.some(member =>
            member.equals(invitedUser._id)
        )) {
            return res.status(409).json({
                message: 'User is already a member'
            });
        }

        board.members.push(invitedUser._id);

        await board.save();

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

        // Convert member IDs and owner ID into actual User details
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

        // Validate MongoDB ObjectId
        if (!mongoose.Types.ObjectId.isValid(memberId)) {
            return res.status(400).json({
                message: 'Invalid member ID'
            });
        }

        // Prevent removing the owner
        if (memberId === board.owner.toString()) {
            return res.status(400).json({
                message: 'The board owner cannot be removed'
            });
        }

        // Check whether the user is a member
        const isMember = board.members.some(
            member => member.toString() === memberId
        );

        if (!isMember) {
            return res.status(404).json({
                message: 'Member not found in this board'
            });
        }

        // Remove the member
        board.members = board.members.filter(
            member => member.toString() !== memberId
        );

        await board.save();
      const io = req.app.get('io');

if (io) {
    await removeUserFromBoard(io, board._id, memberId);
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

                //m3 
        // Delete the cards of the board's lists first, then the lists
        const boardLists = await List.find({ board: board._id }).select('_id');
        // Delete the comments of the board's cards, then the board's labels
        const boardCards = await Card.find({ list: { $in: boardLists.map((l) => l._id) } });
        const boardCardIds = boardCards.map((c) => c._id);
        await Comment.deleteMany({ card: { $in: boardCardIds } });
        await Label.deleteMany({ board: board._id });
        await Card.deleteMany({ list: { $in: boardLists.map((l) => l._id) } });
        await List.deleteMany({ board: board._id });
        //m3 end

        await board.deleteOne();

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
