const mongoose = require('mongoose');

const labelSchema = new mongoose.Schema(
    {
       
        board: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Board',
            required: true
        },

        
        name: {
            type: String,
            default: '',
            trim: true,
            maxlength: 30
        },

    
        color: {
            type: String,
            required: true,
            trim: true
        }
    },
    {
        timestamps: true
    }
);

const Label = mongoose.model('Label', labelSchema);

module.exports = Label;