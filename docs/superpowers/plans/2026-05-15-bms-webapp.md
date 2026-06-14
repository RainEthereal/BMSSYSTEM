# BMS Dashboard Web App — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Node.js + React web dashboard that receives realtime battery data from ESP32 via WebSocket, stores history in SQLite, and displays metrics, charts, and alerts.

**Architecture:** Node.js server handles two WebSocket paths — `/esp` for ESP32 data (publish) and `/ws` for browser clients (subscribe). Incoming ESP32 data is saved to SQLite and broadcast to all connected browsers. React frontend connects via WebSocket, renders realtime metric cards, area charts (Recharts), and an alert panel.

**Tech Stack:** Node.js 20, Express 4, ws 8, better-sqlite3 9, React 18, Vite 5, Tailwind CSS 3, Recharts 2, Lucide React, React Router 6, Vitest, Jest + Supertest.

---

## File Structure

```
BMS KAI/
├── server/
│   ├── package.json
│   ├── index.js              # Express + dual WebSocket server
│   ├── db.js                 # SQLite setup & prepared statements
│   ├── alertEngine.js        # Alert trigger/resolve logic
│   ├── routes/
│   │   ├── history.js        # GET /api/history?range=1h|6h|24h|7d
│   │   ├── alerts.js         # GET /api/alerts
│   │   └── settings.js       # GET/POST /api/settings
│   └── tests/
│       ├── db.test.js
│       ├── alertEngine.test.js
│       └── routes.test.js
├── client/
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── index.html
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── test-setup.js
│       ├── constants/
│       │   └── colors.js
│       ├── hooks/
│       │   ├── useWebSocket.js
│       │   └── __tests__/useWebSocket.test.js
│       ├── components/
│       │   ├── Sidebar.jsx
│       │   ├── MetricCard.jsx
│       │   ├── LiveChart.jsx
│       │   ├── AlertPanel.jsx
│       │   └── __tests__/
│       │       ├── MetricCard.test.jsx
│       │       └── AlertPanel.test.jsx
│       └── pages/
│           ├── Overview.jsx
│           ├── Grafik.jsx
│           ├── Alert.jsx
│           └── Setting.jsx
└── mock-esp32/
    └── simulator.js          # Mock ESP32 sender untuk testing tanpa hardware
```

---

## Task 1: Setup Server Project

**Files:**
- Create: `server/package.json`
- Create: `server/index.js` (skeleton)

- [ ] **Step 1: Buat folder dan package.json**

```bash
cd "e:/BMS KAI"
mkdir server && cd server
```

Buat `server/package.json`:
```json
{
  "name": "bms-server",
  "version": "1.0.0",
  "main": "index.js",
  "scripts": {
    "start": "node index.js",
    "dev": "nodemon index.js",
    "test": "jest --runInBand"
  },
  "dependencies": {
    "better-sqlite3": "^9.4.3",
    "express": "^4.18.2",
    "ws": "^8.16.0"
  },
  "devDependencies": {
    "jest": "^29.7.0",
    "nodemon": "^3.0.3",
    "supertest": "^6.3.4"
  }
}
```

- [ ] **Step 2: Install dependencies**

```bash
cd "e:/BMS KAI/server"
npm install
```

> **Windows note:** `better-sqlite3` membutuhkan build tools. Jika error, install dulu: `npm install --global windows-build-tools` (atau pastikan Visual Studio Build Tools sudah terinstall).

Expected output: `added N packages` tanpa error.

- [ ] **Step 3: Buat index.js skeleton**

Buat `server/index.js`:
```javascript
const express = require('express');
const { WebSocketServer } = require('ws');
const http = require('http');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, '../client/dist')));

app.use('/api/history', require('./routes/history'));
app.use('/api/alerts', require('./routes/alerts'));
app.use('/api/settings', require('./routes/settings'));

const server = http.createServer(app);

const wssEsp = new WebSocketServer({ noServer: true });
const wssBrowser = new WebSocketServer({ noServer: true });
const browserClients = new Set();

server.on('upgrade', (req, socket, head) => {
  if (req.url === '/esp') {
    wssEsp.handleUpgrade(req, socket, head, (ws) => wssEsp.emit('connection', ws));
  } else if (req.url === '/ws') {
    wssBrowser.handleUpgrade(req, socket, head, (ws) => wssBrowser.emit('connection', ws));
  } else {
    socket.destroy();
  }
});

wssBrowser.on('connection', (ws) => {
  browserClients.add(ws);
  ws.on('close', () => browserClients.delete(ws));
});

module.exports = { server, wssEsp, browserClients };

if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  server.listen(PORT, () => console.log(`BMS Server running on port ${PORT}`));
}
```

- [ ] **Step 4: Buat placeholder routes agar server.js bisa di-require**

Buat `server/routes/history.js`:
```javascript
const express = require('express');
const router = express.Router();
router.get('/', (req, res) => res.json([]));
module.exports = router;
```

Buat `server/routes/alerts.js`:
```javascript
const express = require('express');
const router = express.Router();
router.get('/', (req, res) => res.json([]));
module.exports = router;
```

Buat `server/routes/settings.js`:
```javascript
const express = require('express');
const router = express.Router();
router.get('/', (req, res) => res.json({}));
router.post('/', (req, res) => res.json({ ok: true }));
module.exports = router;
```

- [ ] **Step 5: Verifikasi server bisa jalan**

```bash
cd "e:/BMS KAI/server"
node index.js
```

Expected output: `BMS Server running on port 3000`

Ctrl+C untuk stop.

- [ ] **Step 6: Commit**

```bash
cd "e:/BMS KAI"
git init
git add server/
git commit -m "feat: scaffold server project with Express + WebSocket skeleton"
```

---

## Task 2: Database Layer

**Files:**
- Create: `server/db.js`
- Create: `server/tests/db.test.js`

- [ ] **Step 1: Tulis test dulu**

Buat `server/tests/db.test.js`:
```javascript
const { createDb } = require('../db');

let db;

beforeEach(() => {
  db = createDb(':memory:');
});

test('insertReading menyimpan data dengan benar', () => {
  const now = Math.floor(Date.now() / 1000);
  db.insertReading.run(12.6, 2.4, 30.2, 84, now);
  const rows = db.getHistory.all(now - 1);
  expect(rows).toHaveLength(1);
  expect(rows[0].voltage).toBe(12.6);
  expect(rows[0].current).toBe(2.4);
  expect(rows[0].capacity).toBe(84);
});

test('getHistory filter berdasarkan waktu', () => {
  const now = Math.floor(Date.now() / 1000);
  db.insertReading.run(12.6, 2.4, 30.2, 84, now - 7200); // 2 jam lalu
  db.insertReading.run(12.5, 2.5, 31.0, 80, now - 1800); // 30 menit lalu
  const rows = db.getHistory.all(now - 3600); // ambil 1 jam terakhir
  expect(rows).toHaveLength(1);
  expect(rows[0].voltage).toBe(12.5);
});

test('insertAlert dan resolveAlert bekerja', () => {
  const now = Math.floor(Date.now() / 1000);
  db.insertAlert.run('LOW_VOLTAGE', 11.4, 11.5, now);
  let active = db.getActiveAlerts.all();
  expect(active).toHaveLength(1);
  expect(active[0].type).toBe('LOW_VOLTAGE');

  db.resolveAlert.run('LOW_VOLTAGE');
  active = db.getActiveAlerts.all();
  expect(active).toHaveLength(0);
});

test('getSetting mengembalikan default value', () => {
  const row = db.getSetting.get('low_voltage_threshold');
  expect(row.value).toBe('11.5');
});

test('updateSetting mengubah value', () => {
  db.updateSetting.run('12.0', 'low_voltage_threshold');
  const row = db.getSetting.get('low_voltage_threshold');
  expect(row.value).toBe('12.0');
});

test('cleanOldReadings menghapus data lama', () => {
  const now = Math.floor(Date.now() / 1000);
  db.insertReading.run(12.6, 2.4, 30.2, 84, now - 800000); // lebih dari 7 hari lalu
  db.insertReading.run(12.5, 2.5, 31.0, 80, now);
  db.cleanOldReadings.run(now - 604800); // hapus lebih dari 7 hari
  const rows = db.getHistory.all(0);
  expect(rows).toHaveLength(1);
  expect(rows[0].voltage).toBe(12.5);
});
```

- [ ] **Step 2: Jalankan test — harus FAIL**

```bash
cd "e:/BMS KAI/server"
npx jest tests/db.test.js --no-coverage
```

Expected: FAIL — `Cannot find module '../db'`

- [ ] **Step 3: Implementasi db.js**

Buat `server/db.js`:
```javascript
const Database = require('better-sqlite3');
const path = require('path');

function createDb(dbPath) {
  const db = new Database(dbPath);

  db.exec(`
    CREATE TABLE IF NOT EXISTS readings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      voltage REAL NOT NULL,
      current REAL NOT NULL,
      power REAL NOT NULL,
      capacity INTEGER NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS alerts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,
      value REAL NOT NULL,
      threshold REAL NOT NULL,
      resolved INTEGER DEFAULT 0,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  const seed = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
  seed.run('low_voltage_threshold', '11.5');
  seed.run('high_current_threshold', '5.0');
  seed.run('battery_critical_threshold', '20');

  return {
    insertReading: db.prepare(
      'INSERT INTO readings (voltage, current, power, capacity, created_at) VALUES (?, ?, ?, ?, ?)'
    ),
    getHistory: db.prepare(
      'SELECT * FROM readings WHERE created_at >= ? ORDER BY created_at ASC'
    ),
    insertAlert: db.prepare(
      'INSERT INTO alerts (type, value, threshold, resolved, created_at) VALUES (?, ?, ?, 0, ?)'
    ),
    resolveAlert: db.prepare(
      'UPDATE alerts SET resolved = 1 WHERE type = ? AND resolved = 0'
    ),
    getAlerts: db.prepare('SELECT * FROM alerts ORDER BY created_at DESC LIMIT 100'),
    getActiveAlerts: db.prepare('SELECT * FROM alerts WHERE resolved = 0 ORDER BY created_at DESC'),
    getSetting: db.prepare('SELECT value FROM settings WHERE key = ?'),
    updateSetting: db.prepare('UPDATE settings SET value = ? WHERE key = ?'),
    getAllSettings: db.prepare('SELECT * FROM settings'),
    cleanOldReadings: db.prepare('DELETE FROM readings WHERE created_at < ?'),
  };
}

module.exports = createDb(path.join(__dirname, 'bms.db'));
module.exports.createDb = createDb;
```

- [ ] **Step 4: Jalankan test — harus PASS**

```bash
cd "e:/BMS KAI/server"
npx jest tests/db.test.js --no-coverage
```

Expected: PASS — 6 tests passed.

- [ ] **Step 5: Commit**

```bash
cd "e:/BMS KAI"
git add server/db.js server/tests/db.test.js
git commit -m "feat: add SQLite database layer with prepared statements"
```

---

## Task 3: Alert Engine

**Files:**
- Create: `server/alertEngine.js`
- Create: `server/tests/alertEngine.test.js`

- [ ] **Step 1: Tulis test dulu**

Buat `server/tests/alertEngine.test.js`:
```javascript
const { createDb } = require('../db');
const { createAlertEngine } = require('../alertEngine');

let db;
let engine;

beforeEach(() => {
  db = createDb(':memory:');
  engine = createAlertEngine(db);
});

test('LOW_VOLTAGE alert terpicu saat tegangan di bawah threshold', () => {
  engine.checkAlerts({ voltage: 11.4, current: 2.0, capacity: 50 });
  const alerts = db.getActiveAlerts.all();
  expect(alerts).toHaveLength(1);
  expect(alerts[0].type).toBe('LOW_VOLTAGE');
  expect(alerts[0].value).toBe(11.4);
});

test('LOW_VOLTAGE alert tidak terpicu saat tegangan di atas threshold', () => {
  engine.checkAlerts({ voltage: 12.0, current: 2.0, capacity: 50 });
  const alerts = db.getActiveAlerts.all();
  expect(alerts.filter(a => a.type === 'LOW_VOLTAGE')).toHaveLength(0);
});

test('HIGH_CURRENT alert terpicu saat arus melebihi threshold', () => {
  engine.checkAlerts({ voltage: 12.6, current: 5.5, capacity: 80 });
  const alerts = db.getActiveAlerts.all();
  expect(alerts.some(a => a.type === 'HIGH_CURRENT')).toBe(true);
});

test('BATTERY_CRITICAL alert terpicu saat kapasitas < 20%', () => {
  engine.checkAlerts({ voltage: 12.0, current: 1.0, capacity: 15 });
  const alerts = db.getActiveAlerts.all();
  expect(alerts.some(a => a.type === 'BATTERY_CRITICAL')).toBe(true);
});

test('alert auto-resolved saat kondisi kembali normal', () => {
  engine.checkAlerts({ voltage: 11.4, current: 2.0, capacity: 50 });
  expect(db.getActiveAlerts.all()).toHaveLength(1);

  engine.checkAlerts({ voltage: 12.6, current: 2.0, capacity: 50 });
  expect(db.getActiveAlerts.all().filter(a => a.type === 'LOW_VOLTAGE')).toHaveLength(0);
});

test('multiple alert bisa aktif bersamaan', () => {
  engine.checkAlerts({ voltage: 11.4, current: 5.5, capacity: 15 });
  const alerts = db.getActiveAlerts.all();
  expect(alerts).toHaveLength(3);
});
```

- [ ] **Step 2: Jalankan test — harus FAIL**

```bash
cd "e:/BMS KAI/server"
npx jest tests/alertEngine.test.js --no-coverage
```

Expected: FAIL — `Cannot find module '../alertEngine'`

- [ ] **Step 3: Implementasi alertEngine.js**

Buat `server/alertEngine.js`:
```javascript
function createAlertEngine(db) {
  function checkAlerts({ voltage, current, capacity }) {
    const now = Math.floor(Date.now() / 1000);

    const lvt = parseFloat(db.getSetting.get('low_voltage_threshold').value);
    const hct = parseFloat(db.getSetting.get('high_current_threshold').value);
    const bct = parseFloat(db.getSetting.get('battery_critical_threshold').value);

    if (voltage < lvt) {
      db.insertAlert.run('LOW_VOLTAGE', voltage, lvt, now);
    } else {
      db.resolveAlert.run('LOW_VOLTAGE');
    }

    if (current > hct) {
      db.insertAlert.run('HIGH_CURRENT', current, hct, now);
    } else {
      db.resolveAlert.run('HIGH_CURRENT');
    }

    if (capacity < bct) {
      db.insertAlert.run('BATTERY_CRITICAL', capacity, bct, now);
    } else {
      db.resolveAlert.run('BATTERY_CRITICAL');
    }
  }

  return { checkAlerts };
}

const db = require('./db');
module.exports = createAlertEngine(db);
module.exports.createAlertEngine = createAlertEngine;
```

- [ ] **Step 4: Jalankan test — harus PASS**

```bash
cd "e:/BMS KAI/server"
npx jest tests/alertEngine.test.js --no-coverage
```

Expected: PASS — 6 tests passed.

- [ ] **Step 5: Commit**

```bash
cd "e:/BMS KAI"
git add server/alertEngine.js server/tests/alertEngine.test.js
git commit -m "feat: add alert engine with auto-resolve logic"
```

---

## Task 4: REST API Routes

**Files:**
- Modify: `server/routes/history.js`
- Modify: `server/routes/alerts.js`
- Modify: `server/routes/settings.js`
- Create: `server/tests/routes.test.js`

- [ ] **Step 1: Tulis test dulu**

Buat `server/tests/routes.test.js`:
```javascript
const request = require('supertest');
const { createDb } = require('../db');

// Override db module sebelum require index
let testDb;
jest.mock('../db', () => {
  const { createDb } = jest.requireActual('../db');
  testDb = createDb(':memory:');
  const instance = testDb;
  instance.createDb = createDb;
  return instance;
});

const { server } = require('../index');

afterAll(() => server.close());

test('GET /api/history mengembalikan array', async () => {
  const res = await request(server).get('/api/history?range=1h');
  expect(res.status).toBe(200);
  expect(Array.isArray(res.body)).toBe(true);
});

test('GET /api/history dengan range 6h', async () => {
  const res = await request(server).get('/api/history?range=6h');
  expect(res.status).toBe(200);
});

test('GET /api/alerts mengembalikan array', async () => {
  const res = await request(server).get('/api/alerts');
  expect(res.status).toBe(200);
  expect(Array.isArray(res.body)).toBe(true);
});

test('GET /api/settings mengembalikan default thresholds', async () => {
  const res = await request(server).get('/api/settings');
  expect(res.status).toBe(200);
  expect(res.body.low_voltage_threshold).toBe('11.5');
  expect(res.body.high_current_threshold).toBe('5.0');
  expect(res.body.battery_critical_threshold).toBe('20');
});

test('POST /api/settings mengubah threshold', async () => {
  const res = await request(server)
    .post('/api/settings')
    .send({ key: 'low_voltage_threshold', value: '12.0' });
  expect(res.status).toBe(200);
  expect(res.body.ok).toBe(true);
});

test('POST /api/settings menolak key yang tidak valid', async () => {
  const res = await request(server)
    .post('/api/settings')
    .send({ key: 'invalid_key', value: '99' });
  expect(res.status).toBe(400);
});
```

- [ ] **Step 2: Jalankan test — harus FAIL**

```bash
cd "e:/BMS KAI/server"
npx jest tests/routes.test.js --no-coverage
```

Expected: FAIL pada beberapa test karena routes masih placeholder.

- [ ] **Step 3: Implementasi routes/history.js**

Replace isi `server/routes/history.js`:
```javascript
const express = require('express');
const router = express.Router();
const db = require('../db');

const RANGES = { '1h': 3600, '6h': 21600, '24h': 86400, '7d': 604800 };

router.get('/', (req, res) => {
  const range = req.query.range || '1h';
  const seconds = RANGES[range] || RANGES['1h'];
  const since = Math.floor(Date.now() / 1000) - seconds;
  res.json(db.getHistory.all(since));
});

module.exports = router;
```

- [ ] **Step 4: Implementasi routes/alerts.js**

Replace isi `server/routes/alerts.js`:
```javascript
const express = require('express');
const router = express.Router();
const db = require('../db');

router.get('/', (req, res) => {
  res.json(db.getAlerts.all());
});

module.exports = router;
```

- [ ] **Step 5: Implementasi routes/settings.js**

Replace isi `server/routes/settings.js`:
```javascript
const express = require('express');
const router = express.Router();
const db = require('../db');

const ALLOWED_KEYS = [
  'low_voltage_threshold',
  'high_current_threshold',
  'battery_critical_threshold',
];

router.get('/', (req, res) => {
  const rows = db.getAllSettings.all();
  res.json(Object.fromEntries(rows.map((r) => [r.key, r.value])));
});

router.post('/', (req, res) => {
  const { key, value } = req.body;
  if (!ALLOWED_KEYS.includes(key)) {
    return res.status(400).json({ error: 'Invalid key' });
  }
  db.updateSetting.run(String(value), key);
  res.json({ ok: true });
});

module.exports = router;
```

- [ ] **Step 6: Jalankan test — harus PASS**

```bash
cd "e:/BMS KAI/server"
npx jest tests/routes.test.js --no-coverage
```

Expected: PASS — 6 tests passed.

- [ ] **Step 7: Commit**

```bash
cd "e:/BMS KAI"
git add server/routes/ server/tests/routes.test.js
git commit -m "feat: implement REST API routes for history, alerts, settings"
```

---

## Task 5: WebSocket Handler + Data Pipeline

**Files:**
- Modify: `server/index.js`

- [ ] **Step 1: Update index.js dengan full ESP32 handler**

Replace isi `server/index.js`:
```javascript
const express = require('express');
const { WebSocketServer } = require('ws');
const http = require('http');
const path = require('path');
const db = require('./db');
const { checkAlerts } = require('./alertEngine');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, '../client/dist')));

app.use('/api/history', require('./routes/history'));
app.use('/api/alerts', require('./routes/alerts'));
app.use('/api/settings', require('./routes/settings'));

const server = http.createServer(app);

const wssEsp = new WebSocketServer({ noServer: true });
const wssBrowser = new WebSocketServer({ noServer: true });
const browserClients = new Set();

server.on('upgrade', (req, socket, head) => {
  if (req.url === '/esp') {
    wssEsp.handleUpgrade(req, socket, head, (ws) => wssEsp.emit('connection', ws));
  } else if (req.url === '/ws') {
    wssBrowser.handleUpgrade(req, socket, head, (ws) => wssBrowser.emit('connection', ws));
  } else {
    socket.destroy();
  }
});

wssBrowser.on('connection', (ws) => {
  browserClients.add(ws);
  ws.on('close', () => browserClients.delete(ws));
});

wssEsp.on('connection', (ws) => {
  console.log('[ESP32] Connected');
  ws.on('message', (raw) => {
    try {
      const { v, i, p, c } = JSON.parse(raw);
      const now = Math.floor(Date.now() / 1000);

      db.insertReading.run(v, i, p, c, now);
      checkAlerts({ voltage: v, current: i, capacity: c });

      const alerts = db.getActiveAlerts.all();
      const payload = JSON.stringify({ type: 'data', voltage: v, current: i, power: p, capacity: c, alerts, timestamp: now });

      browserClients.forEach((client) => {
        if (client.readyState === 1) client.send(payload);
      });
    } catch (e) {
      console.error('[ESP32] Invalid JSON:', e.message);
    }
  });
  ws.on('close', () => console.log('[ESP32] Disconnected'));
});

// Hapus data lebih dari 7 hari, jalankan setiap 24 jam
setInterval(() => {
  const cutoff = Math.floor(Date.now() / 1000) - 7 * 24 * 60 * 60;
  db.cleanOldReadings.run(cutoff);
}, 24 * 60 * 60 * 1000);

module.exports = { server, wssEsp, browserClients };

if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  server.listen(PORT, () => console.log(`BMS Server running on port ${PORT}`));
}
```

- [ ] **Step 2: Verifikasi semua tests masih pass**

```bash
cd "e:/BMS KAI/server"
npx jest --no-coverage
```

Expected: PASS — semua tests.

- [ ] **Step 3: Commit**

```bash
cd "e:/BMS KAI"
git add server/index.js
git commit -m "feat: wire up full ESP32 WebSocket data pipeline with broadcast"
```

---

## Task 6: Mock ESP32 Simulator

**Files:**
- Create: `mock-esp32/simulator.js`
- Create: `mock-esp32/package.json`

- [ ] **Step 1: Buat simulator**

Buat `mock-esp32/package.json`:
```json
{
  "name": "bms-mock-esp32",
  "version": "1.0.0",
  "scripts": { "start": "node simulator.js" },
  "dependencies": { "ws": "^8.16.0" }
}
```

Buat `mock-esp32/simulator.js`:
```javascript
const { WebSocket } = require('ws');

const SERVER_URL = process.env.SERVER_URL || 'ws://localhost:3000/esp';
let voltage = 12.6;

function connect() {
  const ws = new WebSocket(SERVER_URL);

  ws.on('open', () => {
    console.log('[Simulator] Connected to server');
    const interval = setInterval(() => {
      // Simulasi tegangan perlahan turun
      voltage = Math.max(11.0, voltage - 0.01 + (Math.random() * 0.02 - 0.01));
      const current = 2.0 + Math.random() * 0.5;
      const power = parseFloat((voltage * current).toFixed(2));
      const capacity = voltageToCapacity(voltage);

      const data = {
        v: parseFloat(voltage.toFixed(2)),
        i: parseFloat(current.toFixed(2)),
        p: power,
        c: capacity,
      };
      console.log('[Simulator] Sending:', data);
      ws.send(JSON.stringify(data));
    }, 1000);

    ws.on('close', () => {
      clearInterval(interval);
      console.log('[Simulator] Disconnected, reconnecting in 3s...');
      setTimeout(connect, 3000);
    });
  });

  ws.on('error', (err) => console.error('[Simulator] Error:', err.message));
}

function voltageToCapacity(v) {
  if (v >= 12.7) return 100;
  if (v >= 12.5) return 90;
  if (v >= 12.3) return 75;
  if (v >= 12.1) return 50;
  if (v >= 11.9) return 25;
  return 0;
}

connect();
```

- [ ] **Step 2: Install dependencies simulator**

```bash
cd "e:/BMS KAI/mock-esp32"
npm install
```

- [ ] **Step 3: Test simulator + server berjalan bersama**

Terminal 1:
```bash
cd "e:/BMS KAI/server"
npm run dev
```

Terminal 2:
```bash
cd "e:/BMS KAI/mock-esp32"
node simulator.js
```

Expected: Terminal 1 tampilkan `[ESP32] Connected` dan data masuk tiap detik.

- [ ] **Step 4: Commit**

```bash
cd "e:/BMS KAI"
git add mock-esp32/
git commit -m "feat: add mock ESP32 simulator for development testing"
```

---

## Task 7: Setup React + Vite + Tailwind

**Files:**
- Create: `client/package.json`
- Create: `client/vite.config.js`
- Create: `client/tailwind.config.js`
- Create: `client/postcss.config.js`
- Create: `client/index.html`
- Create: `client/src/main.jsx`
- Create: `client/src/test-setup.js`
- Create: `client/src/App.jsx` (skeleton)

- [ ] **Step 1: Scaffold React project dengan Vite**

```bash
cd "e:/BMS KAI"
npm create vite@latest client -- --template react
cd client
npm install
```

- [ ] **Step 2: Install dependencies tambahan**

```bash
cd "e:/BMS KAI/client"
npm install react-router-dom recharts lucide-react
npm install -D tailwindcss postcss autoprefixer vitest @testing-library/react @testing-library/jest-dom jsdom
npx tailwindcss init -p
```

- [ ] **Step 3: Konfigurasi Tailwind**

Replace `client/tailwind.config.js`:
```javascript
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: '#0a0f1e', light: '#0d1526', dark: '#06091a' },
        cyan: { DEFAULT: '#00d4ff' },
        green: { neon: '#00ff94' },
      },
    },
  },
  plugins: [],
};
```

- [ ] **Step 4: Update vite.config.js**

Replace `client/vite.config.js`:
```javascript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:3000',
      '/ws': { target: 'ws://localhost:3000', ws: true },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test-setup.js',
  },
});
```

- [ ] **Step 5: Buat test-setup.js dan constants/colors.js**

Buat `client/src/test-setup.js`:
```javascript
import '@testing-library/jest-dom';
```

Buat `client/src/constants/colors.js`:
```javascript
export const COLORS = {
  voltage: '#00d4ff',
  current: '#a78bfa',
  power: '#fb923c',
  capacity: '#00ff94',
  bg: '#0a0f1e',
  bgCard: '#0d1526',
  bgSidebar: '#06091a',
  border: '#00d4ff',
  text: '#e8f4ff',
  textMuted: '#6a9ab8',
  textDim: '#4a7090',
};
```

- [ ] **Step 6: Update main.jsx dan index.css**

Replace `client/src/index.css`:
```css
@tailwind base;
@tailwind components;
@tailwind utilities;

* { box-sizing: border-box; margin: 0; padding: 0; }
body { background: #0a0f1e; color: #e8f4ff; font-family: 'Segoe UI', system-ui, sans-serif; }
::-webkit-scrollbar { width: 4px; }
::-webkit-scrollbar-track { background: #06091a; }
::-webkit-scrollbar-thumb { background: #00d4ff30; border-radius: 2px; }
```

- [ ] **Step 7: Verifikasi dev server jalan**

```bash
cd "e:/BMS KAI/client"
npm run dev
```

Expected: Vite server di `http://localhost:5173`. Ctrl+C untuk stop.

- [ ] **Step 8: Commit**

```bash
cd "e:/BMS KAI"
git add client/
git commit -m "feat: scaffold React + Vite + Tailwind client project"
```

---

## Task 8: useWebSocket Hook

**Files:**
- Create: `client/src/hooks/useWebSocket.js`
- Create: `client/src/hooks/__tests__/useWebSocket.test.js`

- [ ] **Step 1: Tulis test**

Buat `client/src/hooks/__tests__/useWebSocket.test.js`:
```javascript
import { renderHook, act } from '@testing-library/react';
import { useWebSocket } from '../useWebSocket';

let mockWs;

beforeEach(() => {
  mockWs = {
    onopen: null,
    onclose: null,
    onmessage: null,
    onerror: null,
    close: vi.fn(),
    readyState: 1,
  };
  global.WebSocket = vi.fn(() => mockWs);
});

test('connected false saat awal', () => {
  const { result } = renderHook(() => useWebSocket('ws://localhost/ws'));
  expect(result.current.connected).toBe(false);
});

test('connected true setelah onopen', () => {
  const { result } = renderHook(() => useWebSocket('ws://localhost/ws'));
  act(() => { mockWs.onopen(); });
  expect(result.current.connected).toBe(true);
});

test('data terupdate saat menerima pesan type data', () => {
  const { result } = renderHook(() => useWebSocket('ws://localhost/ws'));
  const payload = { type: 'data', voltage: 12.6, current: 2.4, power: 30.2, capacity: 84, alerts: [] };
  act(() => { mockWs.onmessage({ data: JSON.stringify(payload) }); });
  expect(result.current.data.voltage).toBe(12.6);
  expect(result.current.data.capacity).toBe(84);
});

test('ws.close dipanggil saat unmount', () => {
  const { unmount } = renderHook(() => useWebSocket('ws://localhost/ws'));
  unmount();
  expect(mockWs.close).toHaveBeenCalled();
});
```

- [ ] **Step 2: Jalankan test — harus FAIL**

```bash
cd "e:/BMS KAI/client"
npx vitest run src/hooks/__tests__/useWebSocket.test.js
```

Expected: FAIL — `Cannot find module '../useWebSocket'`

- [ ] **Step 3: Implementasi useWebSocket.js**

Buat `client/src/hooks/useWebSocket.js`:
```javascript
import { useState, useEffect, useRef, useCallback } from 'react';

export function useWebSocket(url) {
  const [data, setData] = useState(null);
  const [connected, setConnected] = useState(false);
  const wsRef = useRef(null);
  const reconnectRef = useRef(null);

  const connect = useCallback(() => {
    const ws = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen = () => setConnected(true);

    ws.onclose = () => {
      setConnected(false);
      reconnectRef.current = setTimeout(connect, 3000);
    };

    ws.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data);
        if (msg.type === 'data') setData(msg);
      } catch (_) {}
    };

    ws.onerror = () => ws.close();
  }, [url]);

  useEffect(() => {
    connect();
    return () => {
      clearTimeout(reconnectRef.current);
      wsRef.current?.close();
    };
  }, [connect]);

  return { data, connected };
}
```

- [ ] **Step 4: Jalankan test — harus PASS**

```bash
cd "e:/BMS KAI/client"
npx vitest run src/hooks/__tests__/useWebSocket.test.js
```

Expected: PASS — 4 tests passed.

- [ ] **Step 5: Commit**

```bash
cd "e:/BMS KAI"
git add client/src/hooks/
git commit -m "feat: add useWebSocket hook with auto-reconnect"
```

---

## Task 9: App Shell + Sidebar + Routing

**Files:**
- Create: `client/src/App.jsx`
- Create: `client/src/components/Sidebar.jsx`

- [ ] **Step 1: Buat Sidebar.jsx**

Buat `client/src/components/Sidebar.jsx`:
```jsx
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Activity, Bell, Settings } from 'lucide-react';

const NAV_ITEMS = [
  { to: '/', icon: LayoutDashboard, label: 'Overview', end: true },
  { to: '/grafik', icon: Activity, label: 'Grafik' },
  { to: '/alert', icon: Bell, label: 'Alert' },
  { to: '/setting', icon: Settings, label: 'Setting' },
];

export function Sidebar({ connected, alertCount, lastUpdate }) {
  return (
    <aside className="flex flex-col w-[180px] md:w-[60px] lg:w-[180px] flex-shrink-0"
      style={{ background: '#06091a', borderRight: '1px solid #00d4ff20' }}>

      {/* Logo */}
      <div className="px-4 py-4 border-b" style={{ borderColor: '#00d4ff15' }}>
        <div className="flex items-center gap-2">
          <span style={{ color: '#00d4ff', fontWeight: 700, fontSize: 13, letterSpacing: 1 }}>
            ⚡ BMS KAI
          </span>
        </div>
        <div className="hidden lg:block text-xs mt-1" style={{ color: '#4a7090' }}>
          Tait W550 Monitor
        </div>
      </div>

      {/* Connection Status */}
      <div className="px-3 py-2 border-b" style={{ borderColor: '#00d4ff10' }}>
        <div className="flex items-center gap-2 rounded px-2 py-1"
          style={{ background: connected ? '#001a0d' : '#1a0000', border: `1px solid ${connected ? '#00ff9430' : '#ff000030'}` }}>
          <div className="w-2 h-2 rounded-full flex-shrink-0"
            style={{ background: connected ? '#00ff94' : '#ef4444', boxShadow: connected ? '0 0 6px #00ff94' : 'none' }} />
          <span className="text-xs font-semibold hidden lg:block"
            style={{ color: connected ? '#00ff94' : '#ef4444' }}>
            {connected ? 'CONNECTED' : 'OFFLINE'}
          </span>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-2 flex flex-col gap-1">
        {NAV_ITEMS.map(({ to, icon: Icon, label, end }) => (
          <NavLink key={to} to={to} end={end}
            className={({ isActive }) =>
              `flex items-center gap-2 px-2 py-2 rounded text-xs transition-colors ${isActive ? 'border-l-2' : 'hover:opacity-70'}`
            }
            style={({ isActive }) => ({
              color: isActive ? '#00d4ff' : '#4a7090',
              background: isActive ? '#00d4ff10' : 'transparent',
              borderLeftColor: isActive ? '#00d4ff' : 'transparent',
              borderLeftStyle: 'solid',
              borderLeftWidth: isActive ? 2 : 0,
            })}>
            <Icon size={14} className="flex-shrink-0" />
            <span className="hidden lg:block">{label}</span>
            {label === 'Alert' && alertCount > 0 && (
              <span className="ml-auto hidden lg:flex items-center justify-center text-white rounded-full text-[9px] px-1 min-w-[16px] h-4"
                style={{ background: '#ef4444', fontSize: 9 }}>
                {alertCount}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Last Update */}
      <div className="px-4 py-3 border-t hidden lg:block" style={{ borderColor: '#00d4ff10' }}>
        <div className="text-[10px]" style={{ color: '#4a7090' }}>Last update</div>
        <div className="text-[11px]" style={{ color: '#7ab0d0' }}>
          {lastUpdate ? new Date(lastUpdate * 1000).toLocaleTimeString('id-ID') : '--:--:--'}
        </div>
      </div>
    </aside>
  );
}
```

- [ ] **Step 2: Buat App.jsx**

Replace `client/src/App.jsx`:
```jsx
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Sidebar } from './components/Sidebar';
import { Overview } from './pages/Overview';
import { Grafik } from './pages/Grafik';
import { Alert } from './pages/Alert';
import { Setting } from './pages/Setting';
import { useWebSocket } from './hooks/useWebSocket';

const WS_URL = import.meta.env.VITE_WS_URL || `ws://${location.host}/ws`;

export default function App() {
  const { data, connected } = useWebSocket(WS_URL);
  const alertCount = data?.alerts?.filter((a) => !a.resolved).length ?? 0;

  return (
    <BrowserRouter>
      <div className="flex h-screen overflow-hidden">
        <Sidebar connected={connected} alertCount={alertCount} lastUpdate={data?.timestamp} />
        <main className="flex-1 overflow-y-auto p-4">
          <Routes>
            <Route path="/" element={<Overview data={data} connected={connected} />} />
            <Route path="/grafik" element={<Grafik />} />
            <Route path="/alert" element={<Alert />} />
            <Route path="/setting" element={<Setting />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
```

- [ ] **Step 3: Buat page stubs**

Buat `client/src/pages/Overview.jsx`:
```jsx
export function Overview({ data, connected }) {
  return <div style={{ color: '#e8f4ff' }}>Overview — coming soon</div>;
}
```

Buat `client/src/pages/Grafik.jsx`:
```jsx
export function Grafik() {
  return <div style={{ color: '#e8f4ff' }}>Grafik — coming soon</div>;
}
```

Buat `client/src/pages/Alert.jsx`:
```jsx
export function Alert() {
  return <div style={{ color: '#e8f4ff' }}>Alert — coming soon</div>;
}
```

Buat `client/src/pages/Setting.jsx`:
```jsx
export function Setting() {
  return <div style={{ color: '#e8f4ff' }}>Setting — coming soon</div>;
}
```

- [ ] **Step 4: Verifikasi visual**

Terminal 1 — server:
```bash
cd "e:/BMS KAI/server" && npm run dev
```

Terminal 2 — simulator:
```bash
cd "e:/BMS KAI/mock-esp32" && node simulator.js
```

Terminal 3 — client:
```bash
cd "e:/BMS KAI/client" && npm run dev
```

Buka `http://localhost:5173`. Expected: sidebar tampil dengan nav items dan status badge CONNECTED (hijau).

- [ ] **Step 5: Commit**

```bash
cd "e:/BMS KAI"
git add client/src/
git commit -m "feat: add app shell with Sidebar navigation and WebSocket routing"
```

---

## Task 10: MetricCard Component

**Files:**
- Create: `client/src/components/MetricCard.jsx`
- Create: `client/src/components/__tests__/MetricCard.test.jsx`

- [ ] **Step 1: Tulis test**

Buat `client/src/components/__tests__/MetricCard.test.jsx`:
```jsx
import { render, screen } from '@testing-library/react';
import { MetricCard } from '../MetricCard';
import { Zap } from 'lucide-react';

test('menampilkan label, value, dan unit dengan benar', () => {
  render(<MetricCard label="Tegangan" value={12.6} unit="V" color="#00d4ff" icon={Zap} />);
  expect(screen.getByText('Tegangan')).toBeInTheDocument();
  expect(screen.getByText('12.6')).toBeInTheDocument();
  expect(screen.getByText('V')).toBeInTheDocument();
});

test('menampilkan status Normal saat tidak ada alert', () => {
  render(<MetricCard label="Arus" value={2.4} unit="A" color="#a78bfa" icon={Zap} status="Normal" />);
  expect(screen.getByText('Normal')).toBeInTheDocument();
});

test('menampilkan -- saat value null', () => {
  render(<MetricCard label="Daya" value={null} unit="W" color="#fb923c" icon={Zap} />);
  expect(screen.getByText('--')).toBeInTheDocument();
});
```

- [ ] **Step 2: Jalankan test — harus FAIL**

```bash
cd "e:/BMS KAI/client"
npx vitest run src/components/__tests__/MetricCard.test.jsx
```

Expected: FAIL — `Cannot find module '../MetricCard'`

- [ ] **Step 3: Implementasi MetricCard.jsx**

Buat `client/src/components/MetricCard.jsx`:
```jsx
export function MetricCard({ label, value, unit, color, icon: Icon, status, children }) {
  return (
    <div className="rounded-lg p-4 flex flex-col gap-2"
      style={{
        background: '#0d1526',
        border: `1px solid ${color}30`,
        borderTop: `2px solid ${color}`,
      }}>
      <div className="flex justify-between items-center">
        <span className="text-xs uppercase tracking-wider font-semibold" style={{ color: '#8ab8d8' }}>
          {label}
        </span>
        {Icon && <Icon size={12} style={{ color: '#4a7090' }} />}
      </div>

      <div className="text-2xl font-bold" style={{ color }}>
        {value !== null && value !== undefined ? value : '--'}
        <span className="text-sm ml-1" style={{ color: `${color}99` }}>{unit}</span>
      </div>

      {status && (
        <div className="text-xs" style={{ color: '#00c070' }}>↑ {status}</div>
      )}

      {children}
    </div>
  );
}
```

- [ ] **Step 4: Jalankan test — harus PASS**

```bash
cd "e:/BMS KAI/client"
npx vitest run src/components/__tests__/MetricCard.test.jsx
```

Expected: PASS — 3 tests passed.

- [ ] **Step 5: Commit**

```bash
cd "e:/BMS KAI"
git add client/src/components/MetricCard.jsx client/src/components/__tests__/MetricCard.test.jsx
git commit -m "feat: add MetricCard component"
```

---

## Task 11: AlertPanel Component

**Files:**
- Create: `client/src/components/AlertPanel.jsx`
- Create: `client/src/components/__tests__/AlertPanel.test.jsx`

- [ ] **Step 1: Tulis test**

Buat `client/src/components/__tests__/AlertPanel.test.jsx`:
```jsx
import { render, screen } from '@testing-library/react';
import { AlertPanel } from '../AlertPanel';

const mockAlerts = [
  { id: 1, type: 'LOW_VOLTAGE', value: 11.4, threshold: 11.5, resolved: 0, created_at: 1747100000 },
  { id: 2, type: 'HIGH_CURRENT', value: 5.5, threshold: 5.0, resolved: 0, created_at: 1747100060 },
];

test('menampilkan semua alert aktif', () => {
  render(<AlertPanel alerts={mockAlerts} />);
  expect(screen.getByText('LOW VOLTAGE')).toBeInTheDocument();
  expect(screen.getByText('HIGH CURRENT')).toBeInTheDocument();
});

test('menampilkan pesan kosong saat tidak ada alert', () => {
  render(<AlertPanel alerts={[]} />);
  expect(screen.getByText(/Tidak ada alert/i)).toBeInTheDocument();
});

test('menampilkan nilai dan threshold pada alert', () => {
  render(<AlertPanel alerts={[mockAlerts[0]]} />);
  expect(screen.getByText(/11.4V/)).toBeInTheDocument();
});
```

- [ ] **Step 2: Jalankan test — harus FAIL**

```bash
cd "e:/BMS KAI/client"
npx vitest run src/components/__tests__/AlertPanel.test.jsx
```

Expected: FAIL.

- [ ] **Step 3: Implementasi AlertPanel.jsx**

Buat `client/src/components/AlertPanel.jsx`:
```jsx
import { Bell } from 'lucide-react';

const ALERT_CONFIG = {
  LOW_VOLTAGE: { label: 'LOW VOLTAGE', color: '#ef4444', bg: '#1a0808', border: '#ef444440', unit: 'V' },
  HIGH_CURRENT: { label: 'HIGH CURRENT', color: '#f59e0b', bg: '#1a1000', border: '#f59e0b40', unit: 'A' },
  BATTERY_CRITICAL: { label: 'BATTERY CRITICAL', color: '#ef4444', bg: '#1a0808', border: '#ef444440', unit: '%' },
};

export function AlertPanel({ alerts = [] }) {
  const active = alerts.filter((a) => !a.resolved);

  return (
    <div className="rounded-lg p-4 flex flex-col gap-3"
      style={{ background: '#0d1526', border: '1px solid #00d4ff15' }}>
      <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: '#c8e4f8' }}>
        <Bell size={12} />
        <span>Alert Aktif</span>
        {active.length > 0 && (
          <span className="ml-auto text-white rounded-full px-2 py-0.5 text-[10px]"
            style={{ background: '#ef4444' }}>
            {active.length}
          </span>
        )}
      </div>

      {active.length === 0 ? (
        <div className="text-xs text-center py-2" style={{ color: '#4a7090' }}>
          Tidak ada alert aktif
        </div>
      ) : (
        active.slice(0, 5).map((alert) => {
          const cfg = ALERT_CONFIG[alert.type] ?? ALERT_CONFIG.LOW_VOLTAGE;
          return (
            <div key={alert.id} className="rounded p-2"
              style={{ background: cfg.bg, border: `1px solid ${cfg.border}` }}>
              <div className="text-xs font-semibold" style={{ color: cfg.color }}>{cfg.label}</div>
              <div className="text-[11px] mt-1" style={{ color: '#c07070' }}>
                {alert.value}{cfg.unit} &lt; {alert.threshold}{cfg.unit}
              </div>
              <div className="text-[10px]" style={{ color: '#906060' }}>
                {new Date(alert.created_at * 1000).toLocaleTimeString('id-ID')}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
```

- [ ] **Step 4: Jalankan test — harus PASS**

```bash
cd "e:/BMS KAI/client"
npx vitest run src/components/__tests__/AlertPanel.test.jsx
```

Expected: PASS — 3 tests passed.

- [ ] **Step 5: Commit**

```bash
cd "e:/BMS KAI"
git add client/src/components/AlertPanel.jsx client/src/components/__tests__/AlertPanel.test.jsx
git commit -m "feat: add AlertPanel component"
```

---

## Task 12: LiveChart Component

**Files:**
- Create: `client/src/components/LiveChart.jsx`

- [ ] **Step 1: Buat LiveChart.jsx**

Buat `client/src/components/LiveChart.jsx`:
```jsx
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded p-2 text-xs" style={{ background: '#0d1526', border: '1px solid #00d4ff30' }}>
      <div style={{ color: '#4a7090' }}>{label}</div>
      {payload.map((p) => (
        <div key={p.dataKey} style={{ color: p.color }}>{p.name}: {p.value}</div>
      ))}
    </div>
  );
};

export function LiveChart({ history }) {
  const data = history.map((r) => ({
    time: new Date(r.created_at * 1000).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
    voltage: r.voltage,
    current: r.current,
  }));

  return (
    <div className="rounded-lg p-4" style={{ background: '#0d1526', border: '1px solid #00d4ff15' }}>
      <div className="text-sm font-semibold mb-4" style={{ color: '#c8e4f8' }}>
        Tegangan & Arus — Realtime
      </div>
      <ResponsiveContainer width="100%" height={180}>
        <AreaChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="colorV" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#00d4ff" stopOpacity={0.25} />
              <stop offset="95%" stopColor="#00d4ff" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="colorI" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#a78bfa" stopOpacity={0.2} />
              <stop offset="95%" stopColor="#a78bfa" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#00d4ff08" />
          <XAxis dataKey="time" stroke="#4a7090" tick={{ fontSize: 10 }} />
          <YAxis stroke="#4a7090" tick={{ fontSize: 10 }} />
          <Tooltip content={<CustomTooltip />} />
          <Legend wrapperStyle={{ fontSize: 11, color: '#6a9ab8' }} />
          <Area type="monotone" dataKey="voltage" name="Tegangan (V)" stroke="#00d4ff" fill="url(#colorV)" strokeWidth={1.5} dot={false} />
          <Area type="monotone" dataKey="current" name="Arus (A)" stroke="#a78bfa" fill="url(#colorI)" strokeWidth={1.5} dot={false} strokeDasharray="4 2" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
cd "e:/BMS KAI"
git add client/src/components/LiveChart.jsx
git commit -m "feat: add LiveChart component with Recharts area chart"
```

---

## Task 13: Overview Page

**Files:**
- Modify: `client/src/pages/Overview.jsx`

- [ ] **Step 1: Implementasi Overview.jsx**

Replace `client/src/pages/Overview.jsx`:
```jsx
import { useState, useEffect } from 'react';
import { Zap, Plus, Battery, Activity, RefreshCw } from 'lucide-react';
import { MetricCard } from '../components/MetricCard';
import { LiveChart } from '../components/LiveChart';
import { AlertPanel } from '../components/AlertPanel';

export function Overview({ data, connected }) {
  const [history, setHistory] = useState([]);
  const [autoRefresh, setAutoRefresh] = useState(true);

  useEffect(() => {
    fetch('/api/history?range=1h')
      .then((r) => r.json())
      .then(setHistory)
      .catch(() => {});
  }, []);

  // Tambahkan data baru ke history saat data WebSocket masuk
  useEffect(() => {
    if (data) {
      setHistory((prev) => {
        const next = [...prev, {
          voltage: data.voltage,
          current: data.current,
          power: data.power,
          capacity: data.capacity,
          created_at: data.timestamp,
        }];
        return next.slice(-120); // simpan max 120 data points (2 menit @1s)
      });
    }
  }, [data]);

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-base font-semibold" style={{ color: '#e8f4ff' }}>Battery Overview</h1>
          <p className="text-xs mt-0.5" style={{ color: '#6a9ab8' }}>Lead Acid 12V — Realtime Monitoring</p>
        </div>
        <button
          onClick={() => setAutoRefresh((v) => !v)}
          className="flex items-center gap-2 rounded px-3 py-1.5 text-xs"
          style={{ background: '#001a2e', border: '1px solid #00d4ff30', color: '#00d4ff' }}>
          <RefreshCw size={10} />
          Auto refresh: {autoRefresh ? 'ON' : 'OFF'}
        </button>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <MetricCard label="Tegangan" value={data?.voltage?.toFixed(2) ?? null} unit="V" color="#00d4ff" icon={Zap} status={data ? 'Normal' : null} />
        <MetricCard label="Arus" value={data?.current?.toFixed(2) ?? null} unit="A" color="#a78bfa" icon={Plus} status={data ? 'Normal' : null} />
        <MetricCard label="Daya" value={data?.power?.toFixed(1) ?? null} unit="W" color="#fb923c" icon={Activity} status={data ? 'Normal' : null} />
        <MetricCard label="Kapasitas" value={data?.capacity ?? null} unit="%" color="#00ff94" icon={Battery}>
          {data && (
            <div className="w-full rounded h-1 mt-1" style={{ background: '#001a0d' }}>
              <div className="h-1 rounded" style={{ width: `${data.capacity}%`, background: 'linear-gradient(90deg, #00ff94, #00d4ff)' }} />
            </div>
          )}
        </MetricCard>
      </div>

      {/* Chart + Alert */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        <div className="lg:col-span-2">
          <LiveChart history={history} />
        </div>
        <AlertPanel alerts={data?.alerts ?? []} />
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verifikasi visual dengan simulator**

Pastikan server + simulator + client jalan (lihat Task 9 Step 4). Buka `http://localhost:5173`. Expected:
- 4 metric card tampil dengan data realtime (update tiap detik)
- Chart area terupdate secara live
- Alert panel tampil kosong (atau dengan alert jika ada)

- [ ] **Step 3: Commit**

```bash
cd "e:/BMS KAI"
git add client/src/pages/Overview.jsx
git commit -m "feat: implement Overview page with realtime metrics and live chart"
```

---

## Task 14: Grafik Page

**Files:**
- Modify: `client/src/pages/Grafik.jsx`

- [ ] **Step 1: Implementasi Grafik.jsx**

Replace `client/src/pages/Grafik.jsx`:
```jsx
import { useState, useEffect } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

const RANGES = [
  { label: '1 Jam', value: '1h' },
  { label: '6 Jam', value: '6h' },
  { label: '24 Jam', value: '24h' },
  { label: '7 Hari', value: '7d' },
];

export function Grafik() {
  const [range, setRange] = useState('1h');
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/history?range=${range}`)
      .then((r) => r.json())
      .then((data) => {
        setHistory(data.map((r) => ({
          time: new Date(r.created_at * 1000).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
          voltage: r.voltage,
          current: r.current,
          power: r.power,
          capacity: r.capacity,
        })));
      })
      .finally(() => setLoading(false));
  }, [range]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-between items-center">
        <h1 className="text-base font-semibold" style={{ color: '#e8f4ff' }}>Grafik Historis</h1>
        <div className="flex gap-1">
          {RANGES.map((r) => (
            <button key={r.value} onClick={() => setRange(r.value)}
              className="px-3 py-1 rounded text-xs"
              style={{
                background: range === r.value ? '#00d4ff20' : '#0d1526',
                border: `1px solid ${range === r.value ? '#00d4ff' : '#00d4ff20'}`,
                color: range === r.value ? '#00d4ff' : '#4a7090',
              }}>
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="text-xs text-center py-8" style={{ color: '#4a7090' }}>Memuat data...</div>
      ) : (
        <>
          {[
            { key: 'voltage', label: 'Tegangan (V)', color: '#00d4ff', gradId: 'gv' },
            { key: 'current', label: 'Arus (A)', color: '#a78bfa', gradId: 'gi' },
            { key: 'power', label: 'Daya (W)', color: '#fb923c', gradId: 'gp' },
            { key: 'capacity', label: 'Kapasitas (%)', color: '#00ff94', gradId: 'gc' },
          ].map(({ key, label, color, gradId }) => (
            <div key={key} className="rounded-lg p-4" style={{ background: '#0d1526', border: '1px solid #00d4ff15' }}>
              <div className="text-sm font-semibold mb-3" style={{ color: '#c8e4f8' }}>{label}</div>
              <ResponsiveContainer width="100%" height={120}>
                <AreaChart data={history} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={color} stopOpacity={0.25} />
                      <stop offset="95%" stopColor={color} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#00d4ff08" />
                  <XAxis dataKey="time" stroke="#4a7090" tick={{ fontSize: 9 }} />
                  <YAxis stroke="#4a7090" tick={{ fontSize: 9 }} />
                  <Tooltip contentStyle={{ background: '#0d1526', border: '1px solid #00d4ff30', fontSize: 11 }} />
                  <Area type="monotone" dataKey={key} stroke={color} fill={`url(#${gradId})`} strokeWidth={1.5} dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ))}
        </>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Verifikasi visual**

Buka `http://localhost:5173/grafik`. Expected: 4 chart area (tegangan, arus, daya, kapasitas) dengan filter range di atas.

- [ ] **Step 3: Commit**

```bash
cd "e:/BMS KAI"
git add client/src/pages/Grafik.jsx
git commit -m "feat: implement Grafik page with historical charts and range filter"
```

---

## Task 15: Alert Page

**Files:**
- Modify: `client/src/pages/Alert.jsx`

- [ ] **Step 1: Implementasi Alert.jsx**

Replace `client/src/pages/Alert.jsx`:
```jsx
import { useState, useEffect } from 'react';
import { Bell } from 'lucide-react';

const ALERT_CONFIG = {
  LOW_VOLTAGE: { label: 'LOW VOLTAGE', color: '#ef4444', unit: 'V' },
  HIGH_CURRENT: { label: 'HIGH CURRENT', color: '#f59e0b', unit: 'A' },
  BATTERY_CRITICAL: { label: 'BATTERY CRITICAL', color: '#ef4444', unit: '%' },
};

const FILTERS = ['Semua', 'Aktif', 'Resolved'];

export function Alert() {
  const [alerts, setAlerts] = useState([]);
  const [filter, setFilter] = useState('Semua');

  useEffect(() => {
    fetch('/api/alerts')
      .then((r) => r.json())
      .then(setAlerts)
      .catch(() => {});
  }, []);

  const filtered = alerts.filter((a) => {
    if (filter === 'Aktif') return !a.resolved;
    if (filter === 'Resolved') return a.resolved;
    return true;
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-2">
          <Bell size={14} style={{ color: '#00d4ff' }} />
          <h1 className="text-base font-semibold" style={{ color: '#e8f4ff' }}>Riwayat Alert</h1>
        </div>
        <div className="flex gap-1">
          {FILTERS.map((f) => (
            <button key={f} onClick={() => setFilter(f)}
              className="px-3 py-1 rounded text-xs"
              style={{
                background: filter === f ? '#00d4ff20' : '#0d1526',
                border: `1px solid ${filter === f ? '#00d4ff' : '#00d4ff20'}`,
                color: filter === f ? '#00d4ff' : '#4a7090',
              }}>
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-lg overflow-hidden" style={{ border: '1px solid #00d4ff15' }}>
        <table className="w-full text-xs">
          <thead>
            <tr style={{ background: '#06091a' }}>
              {['Waktu', 'Tipe', 'Nilai', 'Threshold', 'Status'].map((h) => (
                <th key={h} className="px-4 py-3 text-left font-semibold" style={{ color: '#4a7090' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center" style={{ color: '#4a7090' }}>
                  Tidak ada data alert
                </td>
              </tr>
            ) : (
              filtered.map((alert, i) => {
                const cfg = ALERT_CONFIG[alert.type] ?? ALERT_CONFIG.LOW_VOLTAGE;
                return (
                  <tr key={alert.id} style={{ background: i % 2 === 0 ? '#0d1526' : '#0a0f1e', borderTop: '1px solid #00d4ff08' }}>
                    <td className="px-4 py-3" style={{ color: '#6a9ab8' }}>
                      {new Date(alert.created_at * 1000).toLocaleString('id-ID')}
                    </td>
                    <td className="px-4 py-3 font-semibold" style={{ color: cfg.color }}>{cfg.label}</td>
                    <td className="px-4 py-3" style={{ color: cfg.color }}>{alert.value}{cfg.unit}</td>
                    <td className="px-4 py-3" style={{ color: '#6a9ab8' }}>{alert.threshold}{cfg.unit}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px]"
                        style={{
                          background: alert.resolved ? '#001a0d' : '#1a0808',
                          color: alert.resolved ? '#00ff94' : '#ef4444',
                          border: `1px solid ${alert.resolved ? '#00ff9430' : '#ef444430'}`,
                        }}>
                        {alert.resolved ? 'Resolved' : 'Aktif'}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verifikasi visual**

Buka `http://localhost:5173/alert`. Expected: tabel alert dengan filter Semua/Aktif/Resolved.

- [ ] **Step 3: Commit**

```bash
cd "e:/BMS KAI"
git add client/src/pages/Alert.jsx
git commit -m "feat: implement Alert page with filterable alert history table"
```

---

## Task 16: Setting Page

**Files:**
- Modify: `client/src/pages/Setting.jsx`

- [ ] **Step 1: Implementasi Setting.jsx**

Replace `client/src/pages/Setting.jsx`:
```jsx
import { useState, useEffect } from 'react';
import { Settings } from 'lucide-react';

const SETTING_FIELDS = [
  { key: 'low_voltage_threshold', label: 'Low Voltage Threshold', unit: 'V', description: 'Alert terpicu jika tegangan di bawah nilai ini' },
  { key: 'high_current_threshold', label: 'High Current Threshold', unit: 'A', description: 'Alert terpicu jika arus melebihi nilai ini' },
  { key: 'battery_critical_threshold', label: 'Battery Critical Threshold', unit: '%', description: 'Alert terpicu jika kapasitas di bawah nilai ini' },
];

export function Setting() {
  const [settings, setSettings] = useState({});
  const [saved, setSaved] = useState(null);

  useEffect(() => {
    fetch('/api/settings')
      .then((r) => r.json())
      .then(setSettings)
      .catch(() => {});
  }, []);

  const handleSave = async (key, value) => {
    try {
      await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key, value }),
      });
      setSaved(key);
      setTimeout(() => setSaved(null), 2000);
    } catch (_) {}
  };

  return (
    <div className="flex flex-col gap-4 max-w-lg">
      <div className="flex items-center gap-2">
        <Settings size={14} style={{ color: '#00d4ff' }} />
        <h1 className="text-base font-semibold" style={{ color: '#e8f4ff' }}>Setting</h1>
      </div>

      <div className="rounded-lg p-4 flex flex-col gap-4" style={{ background: '#0d1526', border: '1px solid #00d4ff15' }}>
        <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#4a7090' }}>
          Threshold Alert
        </div>
        {SETTING_FIELDS.map(({ key, label, unit, description }) => (
          <div key={key} className="flex flex-col gap-1">
            <label className="text-xs font-semibold" style={{ color: '#8ab8d8' }}>{label}</label>
            <div className="text-[10px] mb-1" style={{ color: '#4a7090' }}>{description}</div>
            <div className="flex gap-2">
              <input
                type="number"
                step="0.1"
                value={settings[key] ?? ''}
                onChange={(e) => setSettings((prev) => ({ ...prev, [key]: e.target.value }))}
                className="rounded px-3 py-1.5 text-xs w-24"
                style={{ background: '#06091a', border: '1px solid #00d4ff30', color: '#e8f4ff', outline: 'none' }}
              />
              <span className="self-center text-xs" style={{ color: '#4a7090' }}>{unit}</span>
              <button
                onClick={() => handleSave(key, settings[key])}
                className="px-3 py-1.5 rounded text-xs ml-auto"
                style={{ background: '#00d4ff20', border: '1px solid #00d4ff40', color: '#00d4ff' }}>
                {saved === key ? '✓ Saved' : 'Simpan'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verifikasi visual**

Buka `http://localhost:5173/setting`. Expected: form dengan 3 field threshold, tombol simpan per field dengan feedback ✓ Saved.

- [ ] **Step 3: Commit**

```bash
cd "e:/BMS KAI"
git add client/src/pages/Setting.jsx
git commit -m "feat: implement Setting page with threshold configuration"
```

---

## Task 17: Production Build

**Files:**
- Modify: `server/index.js` (sudah serve static)

- [ ] **Step 1: Build React**

```bash
cd "e:/BMS KAI/client"
npm run build
```

Expected: folder `client/dist/` terbentuk berisi `index.html` dan assets.

- [ ] **Step 2: Jalankan server dalam production mode**

```bash
cd "e:/BMS KAI/server"
node index.js
```

- [ ] **Step 3: Verifikasi production**

Buka `http://localhost:3000`. Expected: dashboard tampil langsung dari server Node.js (tanpa Vite). Jalankan simulator dan pastikan data realtime masih masuk.

- [ ] **Step 4: Jalankan semua test sekali lagi**

```bash
cd "e:/BMS KAI/server" && npx jest --no-coverage
cd "e:/BMS KAI/client" && npx vitest run
```

Expected: semua test PASS.

- [ ] **Step 5: Final commit**

```bash
cd "e:/BMS KAI"
git add .
git commit -m "feat: complete BMS web dashboard — realtime monitoring, charts, alerts, settings"
```

---

## Checklist Spec Coverage

| Requirement dari spec | Task yang mengimplementasi |
|---|---|
| WebSocket server pisah `/esp` dan `/ws` | Task 5 |
| Simpan data ke SQLite | Task 2 |
| Alert LOW_VOLTAGE, HIGH_CURRENT, BATTERY_CRITICAL | Task 3 |
| Alert auto-resolve | Task 3 |
| REST API history, alerts, settings | Task 4 |
| Sidebar navigation dengan SVG icon | Task 9 |
| 4 metric card realtime | Task 10, 13 |
| Area chart live | Task 11, 13 |
| Alert panel di Overview | Task 11, 13 |
| Halaman Grafik dengan filter range | Task 14 |
| Halaman Alert dengan filter status | Task 15 |
| Halaman Setting dengan threshold | Task 16 |
| Tema Cyber Blue | Task 7, semua komponen |
| Responsif (sidebar collapse) | Task 9 |
| Retensi data 7 hari | Task 5 |
| Mock simulator untuk testing | Task 6 |
| Production build | Task 17 |
