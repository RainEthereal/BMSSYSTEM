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
