import { useState, useEffect } from 'react';
import { Settings } from 'lucide-react';

const SETTING_FIELDS = [
  { key: 'low_voltage_threshold', label: 'Low Voltage Threshold', unit: 'V', description: 'Alert terpicu jika tegangan di bawah nilai ini' },
  { key: 'high_current_threshold', label: 'High Current Threshold', unit: 'A', description: 'Alert terpicu jika arus melebihi nilai ini' },
  { key: 'battery_critical_threshold', label: 'Battery Critical Threshold', unit: '%', description: 'Alert terpicu jika kapasitas di bawah nilai ini' },
];

export function Setting() {
  const [settings, setSettings] = useState({});
  const [saved, setSaved] = useState(null);

  useEffect(() => {
    fetch('/api/settings')
      .then((r) => r.json())
      .then(setSettings)
      .catch(() => {});
  }, []);

  const handleSave = async (key, value) => {
    try {
      await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key, value }),
      });
      setSaved(key);
      setTimeout(() => setSaved(null), 2000);
    } catch (_) {}
  };

  return (
    <div className="flex flex-col gap-4 max-w-lg">
      <div className="flex items-center gap-2">
        <Settings size={14} style={{ color: '#00d4ff' }} />
        <h1 className="text-base font-semibold" style={{ color: '#e8f4ff' }}>Setting</h1>
      </div>

      <div className="rounded-lg p-4 flex flex-col gap-4" style={{ background: '#0d1526', border: '1px solid #00d4ff15' }}>
        <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#4a7090' }}>
          Threshold Alert
        </div>
        {SETTING_FIELDS.map(({ key, label, unit, description }) => (
          <div key={key} className="flex flex-col gap-1">
            <label className="text-xs font-semibold" style={{ color: '#8ab8d8' }}>{label}</label>
            <div className="text-[10px] mb-1" style={{ color: '#4a7090' }}>{description}</div>
            <div className="flex gap-2">
              <input
                type="number"
                step="0.1"
                value={settings[key] ?? ''}
                onChange={(e) => setSettings((prev) => ({ ...prev, [key]: e.target.value }))}
                className="rounded px-3 py-1.5 text-xs w-24"
                style={{ background: '#06091a', border: '1px solid #00d4ff30', color: '#e8f4ff', outline: 'none' }}
              />
              <span className="self-center text-xs" style={{ color: '#4a7090' }}>{unit}</span>
              <button
                onClick={() => handleSave(key, settings[key])}
                className="px-3 py-1.5 rounded text-xs ml-auto"
                style={{ background: '#00d4ff20', border: '1px solid #00d4ff40', color: '#00d4ff' }}>
                {saved === key ? '✓ Saved' : 'Simpan'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
