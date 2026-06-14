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

// Clean readings older than 7 days, runs every 24 hours
setInterval(() => {
  const cutoff = Math.floor(Date.now() / 1000) - 7 * 24 * 60 * 60;
  db.cleanOldReadings.run(cutoff);
}, 24 * 60 * 60 * 1000);

module.exports = { server, wssEsp, browserClients };

if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  server.listen(PORT, () => console.log(`BMS Server running on port ${PORT}`));
}
