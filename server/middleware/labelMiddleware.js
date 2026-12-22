const Label = require('../models/Label');
const Board = require('../models/Board');


const requireLabelMember = async (req, res, next) => {
    try {
        const labelId = req.params.labelId;
        const userId = req.user._id;

       
        const labels = await Label.find({ _id: labelId });
        const label = labels[0];

        if (!label) {
            return res.status(404).json({ message: 'Label not found' });
        }

        const boards = await Board.find({ _id: label.board, members: userId });
        const board = boards[0];

        if (!board) {
            return res.status(404).json({ message: 'Label not found or you do not have access' });
        }
        req.boardId = board._id;
        next();
    } catch (error) {
        if (error.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid id' });
        }
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

module.exports = { requireLabelMember };