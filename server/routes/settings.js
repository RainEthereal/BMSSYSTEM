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
