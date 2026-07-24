require('dotenv').config({ path: '../.env' });
const mongoose = require('mongoose');
const Contest  = require('../models/Contest');
const Problem  = require('../models/Problem');
const User     = require('../models/User');

const seed = async () => {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/neojudge');
  console.log('✅ Connected');

  const problems = await Problem.find({ isPublished: true }).sort({ difficulty: 1 }).limit(8);
  if (problems.length < 4) {
    console.log('❌ Run npm run seed (problems) first'); process.exit(1);
  }

  const admin = await User.findOne({ role: 'admin' });

  await Contest.deleteMany({});
  console.log('🗑️  Cleared contests');

  const now = new Date();

  await Contest.insertMany([
    {
      title: 'NeoJudge Round #1 (Div. 2)',
      description: 'Welcome to the first rated NeoJudge contest! 5 problems, 2 hours. Difficulty: easy → hard.',
      startTime: new Date(now.getTime() - 30 * 60000),    // started 30 min ago
      endTime:   new Date(now.getTime() + 90 * 60000),    // ends in 90 min
      type: 'icpc', isRated: true,
      problems: problems.slice(0, 5).map((p, i) => ({
        problem: p._id, label: String.fromCharCode(65 + i), points: 100 + i * 50, order: i,
      })),
      createdBy: admin._id,
    },
    {
      title: 'NeoJudge Educational Round #2',
      description: 'Unrated educational contest focused on dynamic programming. Perfect for practice.',
      startTime: new Date(now.getTime() + 2 * 24 * 60 * 60000),  // in 2 days
      endTime:   new Date(now.getTime() + 2 * 24 * 60 * 60000 + 3 * 60 * 60000),
      type: 'educational', isRated: false,
      problems: problems.filter(p => ['medium','hard'].includes(p.difficulty)).slice(0, 4).map((p, i) => ({
        problem: p._id, label: String.fromCharCode(65 + i), points: 150 + i * 50, order: i,
      })),
      createdBy: admin._id,
    },
    {
      title: 'NeoJudge Round #0 (Inaugural)',
      description: 'The very first NeoJudge contest — now archived. Check the final standings!',
      startTime: new Date(now.getTime() - 3 * 24 * 60 * 60000),  // 3 days ago
      endTime:   new Date(now.getTime() - 3 * 24 * 60 * 60000 + 2 * 60 * 60000),
      type: 'icpc', isRated: true,
      problems: problems.slice(0, 4).map((p, i) => ({
        problem: p._id, label: String.fromCharCode(65 + i), points: 100 + i * 50, order: i,
      })),
      leaderboard: [
        { username:'alice_cp',   totalSolved:4, totalPenalty:142, totalPoints:500, rank:1,
          solvedProblems:[
            { label:'A', solvedAt:new Date(now - 3*86400000 + 12*60000), wrongAttempts:0, penalty:12, points:100 },
            { label:'B', solvedAt:new Date(now - 3*86400000 + 34*60000), wrongAttempts:1, penalty:54, points:150 },
            { label:'C', solvedAt:new Date(now - 3*86400000 + 56*60000), wrongAttempts:0, penalty:56, points:200 },
          ], isVirtual:false },
        { username:'ravi_coder', totalSolved:3, totalPenalty:98,  totalPoints:350, rank:2,
          solvedProblems:[
            { label:'A', solvedAt:new Date(now - 3*86400000 + 8*60000),  wrongAttempts:0, penalty:8,  points:100 },
            { label:'B', solvedAt:new Date(now - 3*86400000 + 45*60000), wrongAttempts:2, penalty:85, points:150 },
          ], isVirtual:false },
        { username:'dev_007',    totalSolved:2, totalPenalty:55,  totalPoints:250, rank:3,
          solvedProblems:[
            { label:'A', solvedAt:new Date(now - 3*86400000 + 15*60000), wrongAttempts:0, penalty:15, points:100 },
            { label:'B', solvedAt:new Date(now - 3*86400000 + 40*60000), wrongAttempts:0, penalty:40, points:150 },
          ], isVirtual:false },
      ],
      createdBy: admin._id,
    },
  ]);

  console.log('✅ Seeded 3 contests (1 active, 1 upcoming, 1 ended)');
  process.exit(0);
};

seed().catch(err => { console.error('❌', err.message); process.exit(1); });
