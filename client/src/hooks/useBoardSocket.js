import { useEffect, useCallback, useState } from "react";
import { io } from "socket.io-client";
import { getToken } from "../utils/tokenStorage";

// One connection for the whole app. It connects only when a board page uses the hook.
const socket = io(import.meta.env.VITE_SOCKET_URL || "http://localhost:5000", {
  autoConnect: false,
  // Asked again on every (re)connect, so it always sends the current token
  auth: (cb) => cb({ token: getToken() }),
});
// Listen to an event without joining a room. Returns the unsubscribe function.
export const onBoardEvent = (event, cb) => {
  socket.on(event, cb);
  return () => socket.off(event, cb);
};
export function useBoardSocket(boardId) {
  const [connected, setConnected] = useState(socket.connected);

  // track connection status
  useEffect(() => {
    const on = () => setConnected(true);
    const off = () => setConnected(false);
    socket.on("connect", on);
    socket.on("disconnect", off);
    socket.on("connect_error", off);
    return () => {
      socket.off("connect", on);
      socket.off("disconnect", off);
      socket.off("connect_error", off);
    };
  }, []);

  // connect if needed, join the board's room, leave on cleanup
  useEffect(() => {
    if (boardId == null) return;
    if (!socket.connected) socket.connect();

    const join = () =>
      socket.emit("join-board", boardId, (res) => {
        if (!res || !res.ok) console.warn("Not allowed to join this board");
      });

    if (socket.connected) join();
    socket.on("connect", join); // rooms are lost on reconnect, so rejoin

    return () => {
      socket.off("connect", join);
      socket.emit("leave-board", boardId);
    };
  }, [boardId]);

  // components call this to listen; it returns an unsubscribe function
  const subscribe = useCallback((event, cb) => {
    socket.on(event, cb);
    return () => socket.off(event, cb);
  }, []);

  return { subscribe, connected };
}