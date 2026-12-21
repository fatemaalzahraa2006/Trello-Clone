const Card = require('../models/Card');
const announceCardDetails = require('../announceCardDetails');

const updateDueDate = async (req, res) => {
    try {
        const cardId = req.params.cardId;

        let dueDate;
        let completed;
        if (req.body) {
            dueDate = req.body.dueDate;
            completed = req.body.completed;
        }

        if (dueDate === undefined && completed === undefined) {
            return res.status(400).json({ message: 'Nothing to update' });
        }
        if (dueDate !== undefined && dueDate !== null) {
            const date = new Date(dueDate);
            if (isNaN(date)) {
                return res.status(400).json({ message: 'Invalid date' });
            }
        }

        
        if (completed !== undefined && typeof completed !== 'boolean') {
            return res.status(400).json({ message: 'completed must be true or false' });
        }

        const cards = await Card.find({ _id: cardId });
        const card = cards[0];

        if (!card) {
            return res.status(404).json({ message: 'Card not found' });
        }

     
        if (dueDate !== undefined) {
            card.dueDate = dueDate;

            
            if (dueDate === null) {
                card.completed = false;
            }
        }
        if (completed !== undefined) {
            card.completed = completed;
        }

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

module.exports = { updateDueDate };