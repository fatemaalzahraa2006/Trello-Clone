const User = require('../models/User');

// GET LOGGED-IN USER PROFILE
const getMe = async (req, res) => {
    try {
        res.status(200).json({
            user: {
                id: req.user._id,
                name: req.user.name,
                email: req.user.email,
                avatar: req.user.avatar,
                bio: req.user.bio
            }
        });

    } catch (error) {
        res.status(500).json({
            message: 'Server error while retrieving profile'
        });
    }
};


// UPDATE LOGGED-IN USER PROFILE
const updateMe = async (req, res) => {
    try {
        // Only allow these fields to be updated
        const { name, avatar, bio } = req.body;

        if (typeof name !== 'string' || !name.trim()) {
            return res.status(400).json({
                message: 'Name is required'
            });
        }

        const updatedUser = await User.findByIdAndUpdate(
            req.user._id,
            {
                name,
                avatar,
                bio
            },
            {
                returnDocument: 'after',
                runValidators: true
            }
        );

        res.status(200).json({
            message: 'Profile updated successfully',
            user: {
                id: updatedUser._id,
                name: updatedUser.name,
                email: updatedUser.email,
                avatar: updatedUser.avatar,
                bio: updatedUser.bio
            }
        });

    } catch (error) {
        // Schema validators (e.g. bio longer than 250) are client errors, not server errors
        if (error.name === 'ValidationError') {
            return res.status(400).json({
                message: Object.values(error.errors)[0].message
            });
        }

        console.error('Profile update error:', error);

        res.status(500).json({
            message: 'Server error while updating profile'
        });
    }
};


module.exports = { getMe, updateMe };