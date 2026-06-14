export function MetricCard({ label, value, unit, color, icon: Icon, status, children }) {
  return (
    <div className="rounded-lg p-4 flex flex-col gap-2"
      style={{
        background: '#0d1526',
        border: `1px solid ${color}30`,
        borderTop: `2px solid ${color}`,
      }}>
      <div className="flex justify-between items-center">
        <span className="text-xs uppercase tracking-wider font-semibold" style={{ color: '#8ab8d8' }}>
          {label}
        </span>
        {Icon && <Icon size={12} style={{ color: '#4a7090' }} />}
      </div>

      <div className="text-2xl font-bold" style={{ color }}>
        {value !== null && value !== undefined ? value : '--'}
        <span className="text-sm ml-1" style={{ color: `${color}99` }}>{unit}</span>
      </div>

      {status && (
        <div className="text-xs" style={{ color: '#00c070' }}>
          <span>↑ </span><span>{status}</span>
        </div>
      )}

      {children}
    </div>
  );
}
