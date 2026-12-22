const Card = require('../models/Card');
const List = require('../models/List');
const Label = require('../models/Label');
const announceCardDetails = require('../announceCardDetails');

const addLabelToCard = async (req, res) => {
    try {
        const cardId = req.params.cardId;
        const labelId = req.params.labelId;

       
        const cards = await Card.find({ _id: cardId });
        const card = cards[0];

        if (!card) {
            return res.status(404).json({ message: 'Card not found' });
        }

       
        const labels = await Label.find({ _id: labelId });
        const label = labels[0];

        if (!label) {
            return res.status(404).json({ message: 'Label not found' });
        }

        const lists = await List.find({ _id: card.list });
        const list = lists[0];

        if (!list) {
            return res.status(404).json({ message: 'List not found' });
        }

        if (String(label.board) !== String(list.board)) {
            return res.status(400).json({ message: 'This label belongs to another board' });
        }

        
        let alreadyThere = false;
        for (let i = 0; i < card.labels.length; i++) {
            if (String(card.labels[i]) === String(labelId)) {
                alreadyThere = true;
            }
        }

        if (!alreadyThere) {
            card.labels.push(labelId);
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


const removeLabelFromCard = async (req, res) => {
    try {
        const cardId = req.params.cardId;
        const labelId = req.params.labelId;

       
        const cards = await Card.find({ _id: cardId });
        const card = cards[0];

        if (!card) {
            return res.status(404).json({ message: 'Card not found' });
        }

        
        card.labels = card.labels.filter((id) => String(id) !== String(labelId));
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

module.exports = { addLabelToCard, removeLabelFromCard };