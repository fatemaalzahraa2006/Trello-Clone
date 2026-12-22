// Put this in server/tests/socket.test.js
// No database needed: the Board model is mocked.
jest.mock('../models/Board', () => ({ exists: jest.fn() }));
const { initSocket, emitToBoard } = require('../socket');
const http = require('http');
const jwt = require('jsonwebtoken');
const { io: connectClient } = require('socket.io-client');
const Board = require('../models/Board');


process.env.JWT_SECRET = 'test-secret';

// Who belongs to which board in these tests
const members = { b1: ['u1', 'u2'], b2: ['u3'] };

let server, io, url;
let clients = [];

const tokenFor = (id) => jwt.sign({ id }, process.env.JWT_SECRET);
const wait = (ms = 100) => new Promise((r) => setTimeout(r, ms));
const next = (socket, event) => new Promise((r) => socket.once(event, r));

function connect(token) {
  const socket = connectClient(url, {
    auth: { token },
    reconnection: false,
    transports: ['websocket'],
  });
  clients.push(socket);
  return new Promise((resolve, reject) => {
    socket.once('connect', () => resolve(socket));
    socket.once('connect_error', reject);
  });
}

async function joined(userId, boardId) {
  const socket = await connect(tokenFor(userId));
  expect(await socket.emitWithAck('join-board', boardId)).toEqual({ ok: true });
  return socket;
}

beforeAll((done) => {
  server = http.createServer();
  io = initSocket(server, '*');
  server.listen(0, () => {
    url = `http://localhost:${server.address().port}`;
    done();
  });
});

beforeEach(() => {
  Board.exists.mockImplementation(async ({ _id, members: userId }) =>
    (members[_id] || []).includes(userId)
  );
});

afterEach(() => {
  clients.forEach((c) => c.disconnect());
  clients = [];
});

afterAll((done) => {
  io.close(() => done());
});

describe('authentication', () => {
  test('rejects a missing token', async () => {
    await expect(connect(undefined)).rejects.toThrow('unauthorized');
  });

  test('rejects a token signed with another secret', async () => {
    const bad = jwt.sign({ id: 'u1' }, 'wrong');
    await expect(connect(bad)).rejects.toThrow('unauthorized');
  });

  test('accepts a valid token', async () => {
    const socket = await connect(tokenFor('u1'));
    expect(socket.connected).toBe(true);
  });
});

describe('join-board', () => {
  test.each([
    ['a non-member', 'b2'],
    ['a missing board id', null],
  ])('refuses %s', async (_, boardId) => {
    const socket = await connect(tokenFor('u1'));
    expect(await socket.emitWithAck('join-board', boardId)).toEqual({ ok: false });
  });

  test('refuses when the database fails', async () => {
    Board.exists.mockRejectedValueOnce(new Error('db down'));
    const socket = await connect(tokenFor('u1'));
    expect(await socket.emitWithAck('join-board', 'b1')).toEqual({ ok: false });
  });
});

describe('broadcasting', () => {
  test('emitToBoard reaches that board only', async () => {
    const a = await joined('u1', 'b1');
    const outsider = await joined('u3', 'b2');
    const leaked = jest.fn();
    outsider.on('card:moved', leaked);

    const received = next(a, 'card:moved');
    emitToBoard(io, 'b1', 'card:moved', { cardId: 'c1' });

    expect(await received).toEqual({ cardId: 'c1', boardId: 'b1' });
    await wait();
    expect(leaked).not.toHaveBeenCalled();
  });

  test('leave-board stops events', async () => {
    const a = await joined('u1', 'b1');
    const handler = jest.fn();
    a.on('card:moved', handler);

    a.emit('leave-board', 'b1');
    // Waiting for a later ack proves the server has processed the leave
    await a.emitWithAck('join-board', null);
    emitToBoard(io, 'b1', 'card:moved', {});

    await wait();
    expect(handler).not.toHaveBeenCalled();
  });

  test('clients cannot broadcast events themselves', async () => {
    const a = await joined('u1', 'b1');
    const b = await joined('u2', 'b1');
    const handler = jest.fn();
    b.on('card:moved', handler);

    a.emit('card:moved', { boardId: 'b1' });

    await wait();
    expect(handler).not.toHaveBeenCalled();
  });
});
