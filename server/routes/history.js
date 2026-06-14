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
