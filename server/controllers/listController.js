const mongoose = require('mongoose');
const List = require('../models/List');
const Card = require('../models/Card');
const LIST_COLORS = require('../config/listColors');
const Comment = require('../models/Comment');
const { emitToBoard } = require('../socket');

// (heba).
// A socket problem must never break the request, so errors are only logged.
const announce = (req, event, payload) => {
    try {
        const io = req.app.get('io');
        if (io) {
            emitToBoard(
                io,
                req.board._id,
                event,
                Object.assign({ actorId: req.user ? String(req.user._id) : null }, payload)
            );
        }
    } catch (err) {
        console.error('announce failed:', err.message);
    }
};
// Returns an error message if the title is invalid, otherwise null
const getTitleError = (title) => {
    if (typeof title !== 'string' || !title.trim()) {
        return 'List title is required';
    }

    if (title.trim().length > 100) {
        return 'List title cannot exceed 100 characters';
    }

    return null;
};

// Re-number a board's lists as 1, 2, 3... with no gaps for whenever a list is deleted.
const renumberLists = async (boardId) => {
    const lists = await List.find({ board: boardId })
        .sort({ position: 1, _id: 1 })
        .select('_id position');

    const operations = [];

    lists.forEach((list, index) => { 
        if (list.position !== index + 1) {
            operations.push({
                updateOne: {
                    filter: { _id: list._id },
                    update: { $set: { position: index + 1 } }
                }
            });
        }
    });

    if (operations.length > 0) {
        await List.bulkWrite(operations);
    }
};


// GET ALL LISTS OF A BOARD (in order)
const getLists = async (req, res) => {
    try {
        const lists = await List.find({ board: req.board._id })
            .sort({ position: 1 });

        res.status(200).json({ lists });

    } catch (error) {
        console.error('Get lists error:', error);

        res.status(500).json({
            message: 'Server error while retrieving lists'
        });
    }
};


// CREATE A LIST (added at the end of the board)
const createList = async (req, res) => {
    try {
        const { title } = req.body || {};

        const titleError = getTitleError(title);

        if (titleError) {
            return res.status(400).json({
                message: titleError
            });
        }

        const lastList = await List.findOne({ board: req.board._id })
            .sort({ position: -1 });

        const position = lastList ? lastList.position + 1 : 1;

        const list = await List.create({
            title: title.trim(),
            board: req.board._id,
            position
        });
                announce(req, 'list:created', { listId: String(list._id) });//heba
        res.status(201).json({
            message: 'List created successfully',
            list
        });

    } catch (error) {
        console.error('Create list error:', error);

        res.status(500).json({
            message: 'Server error while creating list'
        });
    }
};


// UPDATE A LIST (title and/or color)
const updateList = async (req, res) => {
    try {
        const { listId } = req.params;
        const { title, color } = req.body || {};

        if (!mongoose.Types.ObjectId.isValid(listId)) {
            return res.status(400).json({
                message: 'Invalid list ID'
            });
        }

        if (title === undefined && color === undefined) {
            return res.status(400).json({
                message: 'Nothing to update'
            });
        }

        if (title !== undefined) {
            const titleError = getTitleError(title);

            if (titleError) {
                return res.status(400).json({
                    message: titleError
                });
            }
        }

        // An empty string removes the color
        if (color !== undefined && color !== '' && !LIST_COLORS.includes(color)) {
            return res.status(400).json({
                message: 'Invalid list color'
            });
        }

        // Look the list up inside this board only
        const list = await List.findOne({
            _id: listId,
            board: req.board._id
        });

        if (!list) {
            return res.status(404).json({
                message: 'List not found'
            });
        }

        if (title !== undefined) list.title = title.trim();
        if (color !== undefined) list.color = color;

        await list.save();

        // Tell the other members (their screens reload the lists) - live 
        announce(req, 'list:updated', { listId: String(list._id) });

        res.status(200).json({
            message: 'List updated successfully',
            list
        });

    } catch (error) {
        console.error('Update list error:', error);

        res.status(500).json({
            message: 'Server error while updating list'
        });
    }
};

// REORDER LISTS
// Body: { "order": ["<listId>", "<listId>", ...] } = every list of the board, in the new order
// The order array must contain every list of this board exactly once;  no duplicates so no missing lists
const reorderLists = async (req, res) => {
    try {
        const { order } = req.body || {};

        if (!Array.isArray(order) || !order.every(id => typeof id === 'string')) {
            return res.status(400).json({
                message: 'Order must be an array of list IDs'
            });
        }

        const boardLists = await List.find({ board: req.board._id })
            .select('_id');

        const existingIds = boardLists.map(list => list._id.toString());

        // The array must contain every list of this board exactly once
        const isSameSet =
            order.length === existingIds.length &&
            new Set(order).size === order.length &&
            order.every(id => existingIds.includes(id));

        if (!isSameSet) {
            return res.status(400).json({
                message: 'Order must contain every list of this board exactly once'
            });
        }

        if (order.length > 0) {
            await List.bulkWrite(
                order.map((id, index) => ({
                    updateOne: {
                        filter: { _id: id, board: req.board._id },
                        update: { $set: { position: index + 1 } }
                    }
                }))
            );
        }

        const lists = await List.find({ board: req.board._id })
            .sort({ position: 1 });
        announce(req, 'list:updated', {});
        res.status(200).json({
            message: 'Lists reordered successfully',
            lists
        });

    } catch (error) {
        console.error('Reorder lists error:', error);

        res.status(500).json({
            message: 'Server error while reordering lists'
        });
    }
};


// DELETE A LIST
const deleteList = async (req, res) => {
    try {
        const { listId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(listId)) {
            return res.status(400).json({
                message: 'Invalid list ID'
            });
        }

        const list = await List.findOne({
            _id: listId,
            board: req.board._id
        });

        if (!list) {
            return res.status(404).json({
                message: 'List not found'
            });
        }
        // Delete the comments of this list's cards first
        const listCards = await Card.find({ list: list._id });
        const listCardIds = listCards.map((c) => c._id);
        await Comment.deleteMany({ card: { $in: listCardIds } });

                // Delete the cards of this list first, so none are left behind
        await Card.deleteMany({ list: list._id });
        await list.deleteOne();

        // Close the gap so positions stay 1..n
        await renumberLists(req.board._id);

        const lists = await List.find({ board: req.board._id })
            .sort({ position: 1 });
        announce(req, 'list:deleted', { listId: String(list._id) });
        res.status(200).json({
            message: 'List deleted successfully',
            lists
        });

    } catch (error) {
        console.error('Delete list error:', error);

        res.status(500).json({
            message: 'Server error while deleting list'
        });
    }
};

// COPY A LIST (the copy is placed right after the original)
const copyList = async (req, res) => {
    try {
        const { listId } = req.params;
        const { title } = req.body || {};

        if (!mongoose.Types.ObjectId.isValid(listId)) {
            return res.status(400).json({
                message: 'Invalid list ID'
            });
        }

        const original = await List.findOne({
            _id: listId,
            board: req.board._id
        });

        if (!original) {
            return res.status(404).json({
                message: 'List not found'
            });
        }

        // No title given: use the original's title
        const newTitle = title === undefined ? original.title : title;

        const titleError = getTitleError(newTitle);

        if (titleError) {
            return res.status(400).json({
                message: titleError
            });
        }

        // Make room right after the original
        await List.updateMany(
            { board: req.board._id, position: { $gt: original.position } },
            { $inc: { position: 1 } }
        );

        const copy = await List.create({
            title: newTitle.trim(),
            board: req.board._id,
            position: original.position + 1,
            color: original.color
        });

        // TODO (M4): copy the cards too, once the Card model exists.
        // Find the original's cards, then insert copies that point at copy._id.

        // Copy the original's cards into the new list, in the same order.
        // The copies belong to the user who made the copy.
        const cards = await Card.find({ list: original._id })
            .sort({ position: 1 })
            .lean();
        
        // Tell the other members: a new list appeared, and it has cards - live update
        announce(req, 'list:created', { listId: String(copy._id) });


        if (cards.length > 0) {
            await Card.insertMany(
                cards.map(({ _id, createdAt, updatedAt, __v, ...cardData }) => ({
                    ...cardData,
                    list: copy._id,
                    createdBy: req.user._id
                }))
            );
        }

        // Keep positions as 1, 2, 3... with no gaps
        await renumberLists(req.board._id);

        const lists = await List.find({ board: req.board._id })
            .sort({ position: 1 });

        res.status(201).json({
            message: 'List copied successfully',
            list: copy,
            lists
        });

    } catch (error) {
        console.error('Copy list error:', error);

        res.status(500).json({
            message: 'Server error while copying list'
        });
    }
};


module.exports = {
    getLists,
    createList,
    updateList,
    reorderLists,
    deleteList,
    copyList
};