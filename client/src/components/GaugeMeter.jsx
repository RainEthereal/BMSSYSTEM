export function GaugeMeter({ label, value, unit, min = 0, max = 100, color, icon: Icon }) {
  const numValue = value !== null && value !== undefined ? Number(value) : null;
  const pct = numValue !== null ? Math.max(0, Math.min(100, ((numValue - min) / (max - min)) * 100)) : 0;

  // Semi-circle gauge: arc from -90 to +90 degrees (180 deg total)
  const radius = 52;
  const stroke = 8;
  const circumference = Math.PI * radius;
  const dashoffset = circumference - (pct / 100) * circumference;

  const rotation = -90; // start from left

  return (
    <div
      className="rounded-lg p-4 flex flex-col gap-2 h-full"
      style={{
        background: '#0d1526',
        border: `1px solid ${color}30`,
        borderTop: `2px solid ${color}`,
      }}
    >
      <div className="flex justify-between items-center">
        <span className="text-xs uppercase tracking-wider font-semibold" style={{ color: '#8ab8d8' }}>
          {label}
        </span>
        {Icon && <Icon size={12} style={{ color: '#4a7090' }} />}
      </div>

      <div className="relative flex items-center justify-center flex-1 min-h-[100px]">
        <svg
          width="140"
          height="80"
          viewBox="0 0 140 80"
          className="gauge-svg"
        >
          {/* Background track */}
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke="#0a1120"
            strokeWidth={stroke}
            strokeLinecap="round"
            transform={`rotate(${rotation} 70 70)`}
          />
          {/* Animated value arc */}
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashoffset}
            transform={`rotate(${rotation} 70 70)`}
            style={{
              filter: `drop-shadow(0 0 6px ${color})`,
              transition: 'stroke-dashoffset 0.6s ease, stroke 0.4s ease',
            }}
          />
        </svg>

        <div className="absolute bottom-0 flex flex-col items-center">
          <div className="text-xl font-bold" style={{ color }}>
            {numValue !== null ? numValue.toFixed(label === 'Daya' ? 1 : 2) : '--'}
            <span className="text-xs ml-0.5" style={{ color: `${color}99` }}>{unit}</span>
          </div>
          <div className="text-[10px] font-medium" style={{ color: '#4a7090' }}>
            {min} - {max} {unit}
          </div>
        </div>
      </div>
    </div>
  );
}
