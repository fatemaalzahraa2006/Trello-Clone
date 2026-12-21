const Card = require('../models/Card');
const List = require('../models/List');
const Board = require('../models/Board');
const announceCardDetails = require('../announceCardDetails');
const addAssignee = async (req, res) => {
    try {
        const cardId = req.params.cardId;
        const userId = req.params.userId;

        const cards = await Card.find({ _id: cardId });
        const card = cards[0];

        if (!card) {
            return res.status(404).json({ message: 'Card not found' });
        }

        const lists = await List.find({ _id: card.list });
        const list = lists[0];

        if (!list) {
            return res.status(404).json({ message: 'List not found' });
        }

        const boards = await Board.find({ _id: list.board, members: userId });
        const board = boards[0];

        if (!board) {
            return res.status(400).json({ message: 'This user is not a member of the board' });
        }

        
        let alreadyThere = false;
        for (let i = 0; i < card.assignees.length; i++) {
            if (String(card.assignees[i]) === String(userId)) {
                alreadyThere = true;
            }
        }

        if (!alreadyThere) {
            card.assignees.push(userId);
            await card.save();
        }
        announceCardDetails(req, req.boardId, cardId);
        res.json(card);
    } catch (error) {
        if (error.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid id' });
        }
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};


const removeAssignee = async (req, res) => {
    try {
        const cardId = req.params.cardId;
        const userId = req.params.userId;
        const cards = await Card.find({ _id: cardId });
        const card = cards[0];

        if (!card) {
            return res.status(404).json({ message: 'Card not found' });
        }

        card.assignees = card.assignees.filter((id) => String(id) !== String(userId));
        await card.save();
        announceCardDetails(req, req.boardId, cardId);
        res.json(card);
    } catch (error) {
        if (error.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid id' });
        }
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

module.exports = { addAssignee, removeAssignee };