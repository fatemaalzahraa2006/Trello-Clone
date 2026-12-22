const mongoose = require('mongoose');
const LIST_COLORS = require('../config/listColors');

const listSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100
        },

        board: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Board',
            required: true
        },

        // Order of the list on the board: 1, 2, 3...
        position: {
            type: Number,
            required: true
        },

                // Optional list color ('' means the default grey)
        color: {
            type: String,
            default: '',
            enum: ['', ...LIST_COLORS]
        }
        
    },
    {
        timestamps: true
    }
);

// Lists are always loaded for one board, in order
listSchema.index({ board: 1, position: 1 });
//The index is deliberately not unique, because during a reorder the positions are briefly duplicated while they're being rewritten.

module.exports = mongoose.model('List', listSchema);