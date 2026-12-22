const mongoose = require('mongoose');

const cardSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true,
            maxlength: 200
        },

        description: {
            type: String,
            default: '',
            maxlength: 5000
        },

        // Which list the card is in. There is no List model yet (M3),
        // so for now this only stores the list's id.
        list: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'List',
            required: true
        },

        // Place of the card inside its list (1, 2, 3...)
        position: {
            type: Number,
            required: true,
            default: 1
        },

        dueDate: {
            type: Date,
            default: null
        },

        completed: {
            type: Boolean,
            default: false
        },

        assignees: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'User'
            }
        ],

        // Labels belong to the board (M5). Only ids are stored here.
        labels: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'Label'
            }
        ],

        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        }
    },
    {
        timestamps: true
    }
);

// Fast lookup of a list's cards in order
cardSchema.index({ list: 1, position: 1 });

const Card = mongoose.model('Card', cardSchema);

module.exports = Card;