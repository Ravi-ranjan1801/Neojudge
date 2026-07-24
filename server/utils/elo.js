const K_FACTOR = 32;
const expectedScore = (rA, rB) => 1 / (1 + Math.pow(10, (rB - rA) / 400));

const calculateRatingChanges = (participants) => {
  const n = participants.length;
  if (n < 2) return [];
  return participants.map(p => {
    let expWins = 0;
    for (const o of participants) {
      if (o.userId.toString() === p.userId.toString()) continue;
      expWins += expectedScore(p.rating, o.rating);
    }
    const normExp    = expWins / (n - 1);
    const normActual = (n - p.rank) / (n - 1);
    const change     = Math.round(K_FACTOR * (normActual - normExp));
    return { userId: p.userId, username: p.username, oldRating: p.rating,
             newRating: Math.max(800, p.rating + change), change };
  });
};

const sortLeaderboard = (entries) =>
  [...entries].sort((a, b) =>
    b.totalSolved !== a.totalSolved ? b.totalSolved - a.totalSolved : a.totalPenalty - b.totalPenalty
  );

module.exports = { calculateRatingChanges, sortLeaderboard };
