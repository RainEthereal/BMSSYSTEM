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
