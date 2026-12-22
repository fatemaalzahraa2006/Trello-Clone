
const express = require('express');

const router = express.Router();

const protect = require('../middleware/authMiddleware');

const {
    getMe,
    updateMe
} = require('../controllers/userController');

// Protected routes
// Express executes protect first. Only if authentication succeeds does it execute getMe.
router.get('/me', protect, getMe);
router.put('/me', protect, updateMe);

module.exports = router;
