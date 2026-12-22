
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const Board = require('./models/Board');

// Room names
const room = (boardId) => 'board-' + boardId;
const userRoom = (userId) => 'user-' + userId;

// Check whether a user belongs to a board
const isBoardMember = async (userId, boardId) => {
    return !!(await Board.exists({
        _id: boardId,
        members: userId
    }));
};

// Initialize Socket.IO
function initSocket(httpServer, allowedOrigin) {
    const io = new Server(httpServer, {
        cors: {
            origin: allowedOrigin,
            methods: ['GET', 'POST']
        }
    });

    // Authenticate socket connections
    io.use((socket, next) => {
        try {
            const token = socket.handshake.auth &&
                socket.handshake.auth.token;

            const decoded = jwt.verify(
                token,
                process.env.JWT_SECRET
            );

            socket.userId = decoded.id;
            socket.data.userId = decoded.id;

            next();
        } catch (err) {
            next(new Error('unauthorized'));
        }
    });

    io.on('connection', (socket) => {

        // Automatically join the user's personal room
        socket.join(userRoom(socket.userId));

        // Join a board room only if the user is a member
        socket.on('join-board', async (boardId, ack) => {
            try {
                const allowed =
                    boardId != null &&
                    await isBoardMember(socket.userId, boardId);

                if (!allowed) {
                    if (ack) ack({ ok: false });
                    return;
                }

                socket.join(room(boardId));

                console.log(
                    'user',
                    socket.userId,
                    'joined',
                    room(boardId)
                );

                if (ack) ack({ ok: true });

            } catch (err) {
                if (ack) ack({ ok: false });
            }
        });

        // Leave a board room
        socket.on('leave-board', (boardId) => {
            if (boardId != null) {
                socket.leave(room(boardId));
            }
        });
    });

    return io;
}


// Emit an event to everyone currently in a board room
function emitToBoard(io, boardId, event, payload = {}) {
    io.to(room(boardId)).emit(event, {
        ...payload,
        boardId: String(boardId)
    });
}


// Emit an event to specific users through their personal rooms
function emitToUsers(io, userIds, event, payload = {}) {
    const uniqueUserIds = [
        ...new Set(
            userIds
                .filter(Boolean)
                .map(id => String(id))
        )
    ];

    uniqueUserIds.forEach(userId => {
        io.to(userRoom(userId)).emit(event, payload);
    });
}


// Remove a user's active sockets from a board room
async function removeUserFromBoard(io, boardId, userId) {
    const boardRoom = room(boardId);

    const sockets = await io.in(boardRoom).fetchSockets();

    for (const socket of sockets) {
        if (
            String(socket.data.userId) === String(userId)
        ) {
            socket.emit('board-access-revoked', {
                boardId: String(boardId)
            });

            await socket.leave(boardRoom);
        }
    }
}


// Export functions used by controllers and frontend setup
module.exports = {
    initSocket,
    emitToBoard,
    emitToUsers,
    isBoardMember,
    removeUserFromBoard
};
