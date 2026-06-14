import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded p-2 text-xs" style={{ background: '#0d1526', border: '1px solid #00d4ff30' }}>
      <div style={{ color: '#4a7090' }}>{label}</div>
      {payload.map((p) => (
        <div key={p.dataKey} style={{ color: p.color }}>{p.name}: {p.value}</div>
      ))}
    </div>
  );
};

export function LiveChart({ history }) {
  const data = history.map((r) => ({
    time: new Date(r.created_at * 1000).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
    voltage: r.voltage,
    current: r.current,
  }));

  return (
    <div className="rounded-lg p-4" style={{ background: '#0d1526', border: '1px solid #00d4ff15' }}>
      <div className="text-sm font-semibold mb-4" style={{ color: '#c8e4f8' }}>
        Tegangan & Arus — Realtime
      </div>
      <ResponsiveContainer width="100%" height={180}>
        <AreaChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="colorV" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#00d4ff" stopOpacity={0.25} />
              <stop offset="95%" stopColor="#00d4ff" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="colorI" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#a78bfa" stopOpacity={0.2} />
              <stop offset="95%" stopColor="#a78bfa" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#00d4ff08" />
          <XAxis dataKey="time" stroke="#4a7090" tick={{ fontSize: 10 }} />
          <YAxis stroke="#4a7090" tick={{ fontSize: 10 }} />
          <Tooltip content={<CustomTooltip />} />
          <Legend wrapperStyle={{ fontSize: 11, color: '#6a9ab8' }} />
          <Area type="monotone" dataKey="voltage" name="Tegangan (V)" stroke="#00d4ff" fill="url(#colorV)" strokeWidth={1.5} dot={false} />
          <Area type="monotone" dataKey="current" name="Arus (A)" stroke="#a78bfa" fill="url(#colorI)" strokeWidth={1.5} dot={false} strokeDasharray="4 2" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
