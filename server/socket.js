// server/socket.js
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const Board = require('./models/Board');

const room = (boardId) => 'board-' + boardId;

// Is this user a member of this board? (the same rule M2 uses for boards)
const isBoardMember = async (userId, boardId) =>
    !!(await Board.exists({ _id: boardId, members: userId }));

function initSocket(httpServer, allowedOrigin) {
    const io = new Server(httpServer, {
        cors: { origin: allowedOrigin, methods: ['GET', 'POST'] }
    });

    // Runs once per connection: who is this user?
    io.use((socket, next) => {
        try {
            const token = socket.handshake.auth && socket.handshake.auth.token;
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            socket.userId = decoded.id;
            next();
        } catch (err) {
            next(new Error('unauthorized'));
        }
    });

    io.on('connection', (socket) => {
        // May this user listen to this board?
                socket.on('join-board', async (boardId, ack) => {
            try {
                const allowed = boardId != null && (await isBoardMember(socket.userId, boardId));
                if (!allowed) return ack && ack({ ok: false });
                socket.join(room(boardId));
                console.log('user', socket.userId, 'joined', room(boardId));
                if (ack) ack({ ok: true });
            } catch (err) {
                if (ack) ack({ ok: false });
            }
        });

        socket.on('leave-board', (boardId) => {
            if (boardId != null) socket.leave(room(boardId));
        });
    });

    return io;
}

// Routes call this AFTER saving to the database
function emitToBoard(io, boardId, event, payload) {
    io.to(room(boardId)).emit(
        event,
        Object.assign({}, payload, { boardId: String(boardId) })
    );
}

module.exports = { initSocket, emitToBoard, isBoardMember };