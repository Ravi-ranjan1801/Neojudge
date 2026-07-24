const http      = require('http');
const express   = require('express');
const cors      = require('cors');
const helmet    = require('helmet');
const morgan    = require('morgan');
const connectDB = require('./config/db');
const { init: initSocket } = require('./socket');
require('dotenv').config();

connectDB();
const app    = express();
const server = http.createServer(app);
initSocket(server);

app.use(helmet({ contentSecurityPolicy: false }));
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map(s => s.trim());
app.use(cors({
  origin: (origin, cb) => {
    if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
    cb(new Error('Not allowed by CORS'));
  },
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(morgan('dev'));

app.use('/api/auth',        require('./routes/auth'));
app.use('/api/problems',    require('./routes/problems'));
app.use('/api/submissions', require('./routes/submissions'));
app.use('/api/ai',          require('./routes/ai'));
app.use('/api/analytics',   require('./routes/analytics'));
app.use('/api/generate',    require('./routes/generate'));
app.use('/api/contests',    require('./routes/contests'));
app.use('/api/learning',    require('./routes/learning'));

app.get('/api/health', (_,res) => res.json({
  status:'ok', project:'NeoJudge', phases:'1-7 COMPLETE', socket:'enabled', time:new Date(),
}));
app.use((req,res) => res.status(404).json({ success:false, message:`${req.path} not found` }));
app.use((err,_req,res,_next) => {
  console.error(err.stack);
  res.status(err.status||500).json({ success:false, message:err.message||'Internal server error' });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () =>
  console.log(`\n🚀 NeoJudge → http://localhost:${PORT}  [ALL 7 PHASES ACTIVE]\n`)
);
