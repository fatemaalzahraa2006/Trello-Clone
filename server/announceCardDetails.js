const { emitToBoard } = require('./socket');

function announceCardDetails(req, boardId, cardId) {
    const io = req.app.get('io');
    if (!io) {
        return;
    }

    let changedCardId = null;
    if (cardId) {
        changedCardId = String(cardId);
    }

    emitToBoard(io, boardId, 'card:details', {
        cardId: changedCardId,
        actorId: String(req.user._id)
    });
}

module.exports = announceCardDetails;