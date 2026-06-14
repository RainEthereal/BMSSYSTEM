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
const defaultEngine = createAlertEngine(db);
defaultEngine.createAlertEngine = createAlertEngine;

module.exports = defaultEngine;
