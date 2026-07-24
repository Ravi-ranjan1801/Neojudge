const { Server } = require('socket.io');
let io;

const init = (httpServer) => {
  io = new Server(httpServer, {
    cors: { origin: process.env.CLIENT_URL || 'http://localhost:5173', methods: ['GET','POST'] },
  });

  io.on('connection', (socket) => {
    socket.on('join_contest', (contestId) => {
      socket.join(`contest:${contestId}`);
    });
    socket.on('leave_contest', (contestId) => {
      socket.leave(`contest:${contestId}`);
    });
    socket.on('disconnect', () => {});
  });

  return io;
};

const getIO = () => {
  if (!io) throw new Error('Socket.io not initialized');
  return io;
};

module.exports = { init, getIO };
