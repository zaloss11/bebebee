# ⚔️ RPG Chess

A full-featured Chess game with deep RPG mechanics — HP, levels, XP, special abilities, AI opponent, power benchmarks, and random events.

---

## 🗂️ Project Structure

```
rpg-chess/
├── backend/
│   ├── server.js         # Express API + WebSocket server
│   ├── gameEngine.js     # Chess rules + RPG mechanics
│   ├── aiEngine.js       # Minimax + Alpha-Beta + Iterative Deepening
│   ├── combatSystem.js   # Damage calc + abilities
│   ├── benchmark.js      # Power evaluation system
│   ├── database.js       # JSON-based persistence (SQLite-style API)
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── App.tsx              # Main app + game screens
│   │   ├── components/
│   │   │   ├── Board.tsx        # Chess board with HP bars + animations
│   │   │   ├── HPBar.tsx        # HP bar component
│   │   │   ├── PowerBar.tsx     # Power balance visualization
│   │   │   ├── PieceInfo.tsx    # Piece stats panel
│   │   │   ├── CombatLog.tsx    # Battle log
│   │   │   └── AdminPanel.tsx   # Admin dashboard
│   │   ├── types/index.ts       # TypeScript definitions
│   │   └── utils/api.ts         # API client
│   └── package.json
├── database/                     # Auto-created JSON storage
│   ├── games.json
│   ├── moves.json
│   ├── events.json
│   └── config.json
└── README.md
```

---

## 🚀 Setup Instructions (Replit)

### 1. Install dependencies

Open the Replit Shell and run:

```bash
# Install backend dependencies
cd backend && npm install && cd ..

# Install frontend dependencies
cd frontend && npm install && cd ..
```

### 2. Build the frontend

```bash
cd frontend && npm run build && cd ..
```

### 3. Start the server

```bash
cd backend && node server.js
```

The app will be available at your Replit URL (port 3001).

---

## 🎮 Game Features

### RPG Piece Stats
| Piece  | HP  | Damage | Ability       |
|--------|-----|--------|---------------|
| Pawn   | 30  | 10     | Last Stand    |
| Knight | 60  | 25     | Backstab      |
| Bishop | 50  | 20     | Pierce        |
| Rook   | 80  | 30     | Fortify       |
| Queen  | 120 | 40     | Multi Strike  |
| King   | 100 | 15     | Aura          |

### ⚡ Special Abilities
- **Pawn - Last Stand**: +50% damage when HP < 20%
- **Knight - Backstab**: Double damage against undefended pieces
- **Bishop - Pierce**: +20% damage (ignores partial defense)
- **Rook - Fortify**: Reduces incoming damage by 30%
- **Queen - Multi Strike**: 25% chance to attack twice
- **King - Aura**: Adjacent friendly pieces gain +10% damage

### 📈 XP System
- +5 XP per move
- +20 XP for capturing a piece
- +10 XP for giving check
- +100 XP for winning the game
- Level up every 100 XP (damage increases each level)

### 🤖 AI Engine
- Minimax algorithm
- Alpha-Beta pruning
- Iterative deepening
- Transposition table (100k entries)
- Quiescence search
- Difficulty: Easy (depth 2), Medium (depth 4), Hard (depth 6)

### 🌟 Random Events (every 10 turns, 60% chance)
- 🌧️ **Healing Rain**: All pieces restore 15 HP
- ☄️ **Meteor Strike**: Random piece loses 20 HP
- ⚔️ **Rage Surge**: Current player's pieces gain +5 damage
- ✨ **XP Surge**: All pieces gain 30 XP

### 📊 Power Benchmark
Formula: `effectiveValue = baseValue × (HP/maxHP) × (1 + level×0.1) × positionBonus`

---

## 🔑 Admin Panel

Access: Click **⚙️ Admin** button in-game.
Default password: `admin123`

### Admin Features
- 📊 Live game stats
- ✏️ Modify piece HP/XP/damage/level
- 🧙 Spawn pieces anywhere on the board
- 🌟 Trigger random events manually
- ⚙️ Configure: random events on/off, AI difficulty
- 🤖 Run AI vs AI simulations

---

## 🔌 API Endpoints

```
POST /api/games                     Create new game
GET  /api/games/:id                 Get game state
POST /api/games/:id/move            Make a move
GET  /api/games/:id/moves/:row/:col Get legal moves for piece
POST /api/games/:id/ai-move         Request AI move
GET  /api/games/:id/power           Get power balance

POST /api/admin/login               Admin login
GET  /api/admin/stats               Live stats (auth required)
POST /api/admin/config              Set config (auth required)
POST /api/admin/games/:id/piece     Modify piece (auth required)
POST /api/admin/games/:id/spawn     Spawn piece (auth required)
POST /api/admin/games/:id/event     Trigger event (auth required)
POST /api/admin/simulate            Run AI simulation (auth required)
```

---

## 🛠️ Development

To run frontend in dev mode (hot reload):
```bash
# Terminal 1: Backend
cd backend && node server.js

# Terminal 2: Frontend (dev server on port 5173)
cd frontend && npm run dev
```

Then visit `http://localhost:5173` (proxies API to port 3001).
