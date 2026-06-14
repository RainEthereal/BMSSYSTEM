import { useState } from 'react';
import { Bell, Zap, Plus, BatteryWarning, CheckCircle2 } from 'lucide-react';

const TABS = [
  { key: 'ALL', label: 'Semua' },
  { key: 'LOW_VOLTAGE', label: 'Tegangan' },
  { key: 'HIGH_CURRENT', label: 'Arus' },
  { key: 'BATTERY_CRITICAL', label: 'Kapasitas' },
];

const ALERT_CONFIG = {
  LOW_VOLTAGE: {
    label: 'LOW VOLTAGE',
    desc: 'Tegangan baterai di bawah threshold',
    color: '#ef4444',
    bg: '#1a0808',
    border: '#ef444440',
    unit: 'V',
    icon: Zap,
  },
  HIGH_CURRENT: {
    label: 'HIGH CURRENT',
    desc: 'Arus melebihi threshold',
    color: '#f59e0b',
    bg: '#1a1000',
    border: '#f59e0b40',
    unit: 'A',
    icon: Plus,
  },
  BATTERY_CRITICAL: {
    label: 'BATTERY CRITICAL',
    desc: 'Kapasitas baterai sangat rendah',
    color: '#ef4444',
    bg: '#1a0808',
    border: '#ef444440',
    unit: '%',
    icon: BatteryWarning,
  },
};

export function AlertPanel({ alerts = [] }) {
  const [tab, setTab] = useState('ALL');
  const active = alerts.filter((a) => !a.resolved);

  const counts = {
    ALL: active.length,
    LOW_VOLTAGE: active.filter((a) => a.type === 'LOW_VOLTAGE').length,
    HIGH_CURRENT: active.filter((a) => a.type === 'HIGH_CURRENT').length,
    BATTERY_CRITICAL: active.filter((a) => a.type === 'BATTERY_CRITICAL').length,
  };

  const filtered = active.filter((a) => tab === 'ALL' || a.type === tab);

  return (
    <div
      className="rounded-lg p-4 flex flex-col gap-3 h-full"
      style={{ background: '#0d1526', border: '1px solid #00d4ff15' }}
    >
      <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: '#c8e4f8' }}>
        <Bell size={12} />
        <span>Alert Aktif</span>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {TABS.map(({ key, label }) => {
          const activeTab = tab === key;
          const hasCount = counts[key] > 0;
          return (
            <button
              key={key}
              onClick={() => setTab(key)}
              className="flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium transition"
              style={{
                background: activeTab ? '#00d4ff20' : '#06091a',
                border: `1px solid ${activeTab ? '#00d4ff' : '#00d4ff20'}`,
                color: activeTab ? '#00d4ff' : '#6a9ab8',
              }}
            >
              {label}
              {hasCount && (
                <span
                  className="rounded-full px-1.5 py-0 text-[9px]"
                  style={{
                    background: activeTab ? '#ef4444' : '#ef444430',
                    color: activeTab ? '#fff' : '#ef4444',
                  }}
                >
                  {counts[key]}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Alert list */}
      <div className="flex flex-col gap-2 max-h-[240px] overflow-y-auto pr-0.5">
        {filtered.length === 0 ? (
          <div
            className="flex flex-col items-center justify-center gap-2 rounded py-6 text-center"
            style={{ background: '#06091a', border: '1px dashed #00d4ff25' }}
          >
            <CheckCircle2 size={22} style={{ color: '#00ff94' }} />
            <div className="text-xs font-medium" style={{ color: '#6a9ab8' }}>
              {tab === 'ALL' ? 'Tidak ada alert aktif' : `${TABS.find((t) => t.key === tab)?.label} normal`}
            </div>
          </div>
        ) : (
          filtered.map((alert) => {
            const cfg = ALERT_CONFIG[alert.type] ?? ALERT_CONFIG.LOW_VOLTAGE;
            const Icon = cfg.icon;
            const isLow = alert.type === 'LOW_VOLTAGE' || alert.type === 'BATTERY_CRITICAL';
            return (
              <div
                key={alert.id}
                className="rounded p-3 flex items-start gap-3"
                style={{ background: cfg.bg, border: `1px solid ${cfg.border}` }}
              >
                <div
                  className="rounded-full p-1.5 shrink-0"
                  style={{ background: `${cfg.color}15` }}
                >
                  <Icon size={16} style={{ color: cfg.color }} />
                </div>

                <div className="flex flex-col gap-1 min-w-0">
                  <div className="text-xs font-semibold" style={{ color: cfg.color }}>
                    {cfg.label}
                  </div>
                  <div className="text-[11px]" style={{ color: '#c07070' }}>
                    {cfg.desc}
                  </div>
                  <div className="text-[11px] font-medium" style={{ color: '#e8f4ff' }}>
                    {isLow
                      ? `${alert.value}${cfg.unit} < ${alert.threshold}${cfg.unit}`
                      : `${alert.value}${cfg.unit} > ${alert.threshold}${cfg.unit}`}
                  </div>
                  <div className="text-[10px]" style={{ color: '#906060' }}>
                    {new Date(alert.created_at * 1000).toLocaleTimeString('id-ID')}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
