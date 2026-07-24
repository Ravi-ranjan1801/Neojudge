# NeoJudge — AI-Powered Competitive Programming Platform

> Full-stack CP platform with Claude AI, real-time Socket.io contests, code execution, and personalized learning.

[![Deploy Backend](https://railway.app/button.svg)](https://railway.app)

## Quick Start (Local)

```bash
# 1. Install dependencies
cd server && npm install
cd ../client && npm install

# 2. Configure environment
cd ../server && cp .env.example .env
# Edit .env → set MONGO_URI and ANTHROPIC_API_KEY

# 3. Seed database
npm run seed           # Problems + admin user
npm run seed:contests  # 3 contests (active/upcoming/ended)

# 4. Run
npm run dev            # Backend → http://localhost:5000

# New terminal:
cd ../client && npm run dev  # Frontend → http://localhost:5173
```

**Demo login:** `admin@neojudge.com` / `Admin@12345`

## Tech Stack

| Layer | Tech |
|---|---|
| Frontend | React 18 + Vite + TailwindCSS + Framer Motion |
| Editor | Monaco Editor (VS Code in browser) |
| Backend | Node.js + Express + MongoDB |
| Auth | JWT + bcrypt |
| Real-time | Socket.io |
| AI | Anthropic Claude API (streaming SSE) |
| Code Execution | Judge0 CE |

## Features (7 Phases)

- **Phase 1** Auth, problem list, problem detail page
- **Phase 2** Monaco editor, Judge0 code execution (5 languages)
- **Phase 3** Claude AI — streaming hints, code analysis, editorials
- **Phase 4** AI Problem Generator — Claude creates original problems
- **Phase 5** Analytics dashboard — heatmap, radar chart, ELO history
- **Phase 6** Live contest system — Socket.io leaderboard, ICPC scoring, ELO
- **Phase 7** AI Learning Center — learning path, TLE predictor, plagiarism detector

## Environment Variables

### Server (`server/.env`)
```
PORT=5000
MONGO_URI=mongodb+srv://...
JWT_SECRET=your_secret_here
CLIENT_URL=http://localhost:5173
ANTHROPIC_API_KEY=sk-ant-...
JUDGE0_API_KEY=your_judge0_key   # optional — mock mode works without it
JUDGE0_API_URL=https://judge0-ce.p.rapidapi.com
```

### Client (`client/.env`) — production only
```
VITE_API_URL=https://your-backend.railway.app/api
VITE_SOCKET_URL=https://your-backend.railway.app
```

## Deployment

- **Backend** → [Railway](https://railway.app) (supports WebSockets)
- **Frontend** → [Vercel](https://vercel.com)
- **Database** → [MongoDB Atlas](https://mongodb.com/cloud/atlas) (free M0)

See full deployment guide in the project.
