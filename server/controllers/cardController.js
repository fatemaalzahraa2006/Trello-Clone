const mongoose = require('mongoose');
const Card = require('../models/Card');

// POST /api/cards
// Body: { title, list }
const createCard = async (req, res) => {
    try {
        const { title, list } = req.body;

        if (!title || !title.trim()) {
            return res.status(400).json({ message: 'Title is required' });
        }

        if (!mongoose.Types.ObjectId.isValid(list)) {
            return res.status(400).json({ message: 'A valid list id is required' });
        }

        // Put the new card at the end of the list
        const last = await Card.findOne({ list }).sort({ position: -1 });
        const position = last ? last.position + 1 : 1;

        const card = await Card.create({
            title: title.trim(),
            list,
            position,
            createdBy: req.user._id
        });

        res.status(201).json(card);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// GET /api/cards?list=<listId>
// Returns the cards of one list, in order
const getCardsByList = async (req, res) => {
    try {
        const { list } = req.query;

        if (!mongoose.Types.ObjectId.isValid(list)) {
            return res.status(400).json({ message: 'A valid list id is required' });
        }

        const cards = await Card.find({ list }).sort({ position: 1 });

        res.json(cards);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// PUT /api/cards/:id
// Body: any of title, description, dueDate, completed, assignees, labels
const updateCard = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: 'Invalid card id' });
        }

        // Only these fields can be changed here. list and position
        // change only through the move endpoint.
        const allowed = ['title', 'description', 'dueDate', 'completed', 'assignees', 'labels'];
        const changes = {};
        for (const key of allowed) {
            if (req.body[key] !== undefined) changes[key] = req.body[key];
        }

        if (changes.title !== undefined && !String(changes.title).trim()) {
            return res.status(400).json({ message: 'Title cannot be empty' });
        }

        const card = await Card.findByIdAndUpdate(id, changes, {
            new: true,
            runValidators: true
        });

        if (!card) {
            return res.status(404).json({ message: 'Card not found' });
        }

        res.json(card);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// DELETE /api/cards/:id
const deleteCard = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: 'Invalid card id' });
        }

        const card = await Card.findByIdAndDelete(id);

        if (!card) {
            return res.status(404).json({ message: 'Card not found' });
        }

        // Close the gap: re-number the remaining cards of that list
        const rest = await Card.find({ list: card.list }).sort({ position: 1 });
        if (rest.length > 0) {
            await Card.bulkWrite(
                rest.map((c, i) => ({
                    updateOne: {
                        filter: { _id: c._id },
                        update: { $set: { position: i + 1 } }
                    }
                }))
            );
        }

        res.json({ message: 'Card deleted' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// PUT /api/cards/:id/move
// Body: { toList, newIndex }   (newIndex starts at 0, same as the frontend)
const moveCard = async (req, res) => {
    try {
        const { id } = req.params;
        const { toList, newIndex } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id) ||
            !mongoose.Types.ObjectId.isValid(toList)) {
            return res.status(400).json({ message: 'Invalid card or list id' });
        }
        if (!Number.isInteger(newIndex) || newIndex < 0) {
            return res.status(400).json({ message: 'newIndex must be 0 or more' });
        }

        const card = await Card.findById(id);
        if (!card) {
            return res.status(404).json({ message: 'Card not found' });
        }

        const fromList = card.list;

        // Cards of the destination list, without the moving card
        const target = await Card.find({ list: toList, _id: { $ne: card._id } })
            .sort({ position: 1 });

        // Insert at the new index, then re-number the whole list (1, 2, 3...)
        const index = Math.min(newIndex, target.length);
        target.splice(index, 0, card);

        const ops = target.map((c, i) => ({
            updateOne: {
                filter: { _id: c._id },
                update: { $set: { list: toList, position: i + 1 } }
            }
        }));

        // If the card changed list, close the gap in the list it left
        if (String(fromList) !== String(toList)) {
            const source = await Card.find({ list: fromList, _id: { $ne: card._id } })
                .sort({ position: 1 });
            source.forEach((c, i) => {
                ops.push({
                    updateOne: {
                        filter: { _id: c._id },
                        update: { $set: { position: i + 1 } }
                    }
                });
            });
        }

        // One bulk write applies all the changes together
        await Card.bulkWrite(ops);

        res.json(await Card.findById(id));
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

module.exports = { createCard, getCardsByList, updateCard, deleteCard, moveCard };