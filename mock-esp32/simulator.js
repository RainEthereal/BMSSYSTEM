const { WebSocket } = require('ws');

const SERVER_URL  = process.env.SERVER_URL  || 'ws://localhost:3000/esp';
const BATTERY_AH  = parseFloat(process.env.BATTERY_AH || '12'); // nominal capacity
const EFFICIENCY  = 0.99;  // coulomb counting efficiency factor
const OCV_V_MIN   = 11.36; // 0% SOC for 12V Lead-Acid
const OCV_V_MAX   = 12.73; // 100% SOC for 12V Lead-Acid

let voltage    = 12.6;
let socPercent = null; // initialized via OCV on first tick

// OCV → SOC linear interpolation for 12V Lead-Acid
function ocvToSoc(v) {
  const soc = (v - OCV_V_MIN) / (OCV_V_MAX - OCV_V_MIN) * 100;
  return parseFloat(Math.min(100, Math.max(0, soc)).toFixed(2));
}

function connect() {
  const ws = new WebSocket(SERVER_URL);

  ws.on('open', () => {
    console.log('[Simulator] Connected to server');

    // Determine initial SOC from OCV (battery at rest on startup)
    socPercent = ocvToSoc(voltage);
    console.log(`[Simulator] Initial SOC via OCV: ${socPercent}% at ${voltage}V`);

    const interval = setInterval(() => {
      // Simulate slow discharge — voltage drifts down gradually
      voltage = Math.max(11.0, voltage - 0.004 + (Math.random() * 0.004 - 0.002));
      voltage = parseFloat(voltage.toFixed(3));

      // Current: 1.0–1.5A discharge range (per client spec)
      const current = parseFloat((1.0 + Math.random() * 0.5).toFixed(2));
      const power   = parseFloat((voltage * current).toFixed(2));

      // Coulomb Counting update (Δt = 1s, discharge → SOC decreases)
      // ΔSOC = η × I × Δt / (Ah × 3600) × 100
      // Keep full precision internally; round only when sending
      const deltaSoc = (EFFICIENCY * current * 1) / (BATTERY_AH * 3600) * 100;
      socPercent = Math.max(0, Math.min(100, socPercent - deltaSoc));

      const data = {
        v: voltage,
        i: current,
        p: power,
        c: parseFloat(socPercent.toFixed(2)),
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

connect();
