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
