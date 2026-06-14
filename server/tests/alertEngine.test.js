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
