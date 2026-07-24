import { useEffect, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';

let globalSocket = null;

const getSocket = () => {
  if (!globalSocket || !globalSocket.connected) {
    globalSocket = io(import.meta.env.VITE_SOCKET_URL || window.location.origin, {
      transports: ['websocket','polling'],
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });
  }
  return globalSocket;
};

export default function useSocket(contestId, { onLeaderboardUpdate, onNewSubmission } = {}) {
  const socketRef = useRef(null);

  useEffect(() => {
    if (!contestId) return;
    const socket = getSocket();
    socketRef.current = socket;
    socket.emit('join_contest', contestId);

    if (onLeaderboardUpdate) socket.on('leaderboard_update', onLeaderboardUpdate);
    if (onNewSubmission)     socket.on('new_submission',     onNewSubmission);

    return () => {
      socket.emit('leave_contest', contestId);
      if (onLeaderboardUpdate) socket.off('leaderboard_update', onLeaderboardUpdate);
      if (onNewSubmission)     socket.off('new_submission',     onNewSubmission);
    };
  }, [contestId]);

  const emit = useCallback((event, data) => {
    socketRef.current?.emit(event, data);
  }, []);

  return { emit };
}
