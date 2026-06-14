import { useState, useEffect } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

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
