const express = require('express');
const protect = require('../middleware/authMiddleware');
const {
    createCard,
    getCardsByList,
    updateCard,
    deleteCard,
    moveCard
} = require('../controllers/cardController');

const router = express.Router();

// Every card route needs a logged-in user
router.use(protect);

router.post('/', createCard);
router.get('/', getCardsByList);
router.put('/:id', updateCard);
router.delete('/:id', deleteCard);
router.put('/:id/move', moveCard);

module.exports = router;