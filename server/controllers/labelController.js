const Label = require('../models/Label');
const Card = require('../models/Card');
const announceCardDetails = require('../announceCardDetails');
// Helper: a colour must be text like "#61bd4f" (a # and 6 characters)
const isValidColor = (color) => {
    if (typeof color !== 'string') {
        return false;
    }
    if (color.length !== 7) {
        return false;
    }
    if (color[0] !== '#') {
        return false;
    }
    return true;
};


// Returns all the labels of one board, oldest first
const getLabels = async (req, res) => {
    try {
        const boardId = req.params.boardId;

        const labels = await Label.find({ board: boardId });

        // Oldest first, so the labels keep the order they were created in
        labels.sort((a, b) => a.createdAt - b.createdAt);

        res.json(labels);
    } catch (error) {
        if (error.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid id' });
        }
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};



const createLabel = async (req, res) => {
    try {
        const boardId = req.params.boardId;

        let name = '';
        let color;
        if (req.body) {
            if (req.body.name !== undefined) {
                name = req.body.name;
            }
            color = req.body.color;
        }

       
        if (typeof name !== 'string') {
            return res.status(400).json({ message: 'Label name must be text' });
        }
        if (!isValidColor(color)) {
            return res.status(400).json({ message: 'Color must look like #61bd4f' });
        }

       
        const label = await Label.create({
            board: boardId,
            name: name,
            color: color
        });
        announceCardDetails(req, boardId, null);
        res.status(201).json(label);
    } catch (error) {
        if (error.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid id' });
        }
        if (error.name === 'ValidationError') {
            return res.status(400).json({ message: 'Invalid label data' });
        }
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};


const updateLabel = async (req, res) => {
    try {
        const labelId = req.params.labelId;

        let name;
        let color;
        if (req.body) {
            name = req.body.name;
            color = req.body.color;
        }

        if (name === undefined && color === undefined) {
            return res.status(400).json({ message: 'Nothing to update' });
        }
        if (name !== undefined && typeof name !== 'string') {
            return res.status(400).json({ message: 'Label name must be text' });
        }
        if (color !== undefined && !isValidColor(color)) {
            return res.status(400).json({ message: 'Color must look like #61bd4f' });
        }

       
        const results = await Label.find({ _id: labelId });
        const label = results[0];

        if (!label) {
            return res.status(404).json({ message: 'Label not found' });
        }


        if (name !== undefined) {
            label.name = name;
        }
        if (color !== undefined) {
            label.color = color;
        }
        await label.save();
        announceCardDetails(req, req.boardId, null);
        res.json(label);
    } catch (error) {
        if (error.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid id' });
        }
        if (error.name === 'ValidationError') {
            return res.status(400).json({ message: 'Invalid label data' });
        }
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Deletes the label and removes it from every card that uses it
const deleteLabel = async (req, res) => {
    try {
        const labelId = req.params.labelId;

      
        const results = await Label.find({ _id: labelId });
        const label = results[0];

        if (!label) {
            return res.status(404).json({ message: 'Label not found' });
        }

        const cards = await Card.find({ labels: labelId });

     
        for (let i = 0; i < cards.length; i++) {
            const card = cards[i];
            card.labels = card.labels.filter((id) => String(id) !== String(labelId));
            await card.save();
        }

      
        await Label.deleteOne({ _id: labelId });
        announceCardDetails(req, req.boardId, null);
        res.json({ message: 'Label deleted' });
    } catch (error) {
        if (error.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid id' });
        }
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

module.exports = { getLabels, createLabel, updateLabel, deleteLabel };