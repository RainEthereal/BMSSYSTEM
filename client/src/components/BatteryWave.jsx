import { Zap } from 'lucide-react';
import { COLORS } from '../constants/colors';

export function BatteryWave({ capacity = 0, isCharging = false }) {
  const level = Math.max(0, Math.min(100, Number(capacity) || 0));

  let color = '#22c55e'; // green
  if (level <= 20) color = '#ef4444'; // red
  else if (level <= 50) color = '#eab308'; // yellow

  return (
    <div
      className="rounded-lg p-4 flex flex-col gap-3 h-full"
      style={{
        background: COLORS.bgCard,
        border: `1px solid ${color}30`,
        borderTop: `2px solid ${color}`,
      }}
    >
      <div className="flex justify-between items-center">
        <span
          className="text-xs uppercase tracking-wider font-semibold"
          style={{ color: '#8ab8d8' }}
        >
          Kapasitas
        </span>
        {isCharging && (
          <span className="flex items-center gap-1 text-xs font-semibold" style={{ color: '#facc15' }}>
            <Zap size={12} /> Charging
          </span>
        )}
      </div>

      <div className="flex items-center justify-center flex-1 min-h-[160px]">
        <div className="battery-wrapper">
          <div className="battery-body">
            <div
              className="battery-liquid"
              style={{
                '--level': `${level}%`,
                '--liquid-color': color,
              }}
            />
            <div className="battery-overlay">
              <span className="battery-percent">{level.toFixed(1)}%</span>
              {isCharging && <Zap size={20} className="battery-bolt" />}
            </div>
          </div>
          <div className="battery-cap" />
        </div>
      </div>
    </div>
  );
}
