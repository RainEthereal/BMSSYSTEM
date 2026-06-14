import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Activity, Bell, Settings } from 'lucide-react';

const NAV_ITEMS = [
  { to: '/', icon: LayoutDashboard, label: 'Overview', end: true },
  { to: '/grafik', icon: Activity, label: 'Grafik' },
  { to: '/alert', icon: Bell, label: 'Alert' },
  { to: '/setting', icon: Settings, label: 'Setting' },
];

export function Sidebar({ connected, alertCount, lastUpdate }) {
  return (
    <aside className="flex flex-col w-[180px] md:w-[60px] lg:w-[180px] flex-shrink-0"
      style={{ background: '#06091a', borderRight: '1px solid #00d4ff20' }}>

      <div className="px-4 py-4 border-b" style={{ borderColor: '#00d4ff15' }}>
        <div className="flex items-center gap-2">
          <span style={{ color: '#00d4ff', fontWeight: 700, fontSize: 13, letterSpacing: 1 }}>
            BMS
          </span>
        </div>
        <div className="hidden lg:block text-xs mt-1" style={{ color: '#4a7090' }}>
          Tait W550 Monitor
        </div>
      </div>

      <div className="px-3 py-2 border-b" style={{ borderColor: '#00d4ff10' }}>
        <div className="flex items-center gap-2 rounded px-2 py-1"
          style={{ background: connected ? '#001a0d' : '#1a0000', border: `1px solid ${connected ? '#00ff9430' : '#ff000030'}` }}>
          <div className="w-2 h-2 rounded-full flex-shrink-0"
            style={{ background: connected ? '#00ff94' : '#ef4444', boxShadow: connected ? '0 0 6px #00ff94' : 'none' }} />
          <span className="text-xs font-semibold hidden lg:block"
            style={{ color: connected ? '#00ff94' : '#ef4444' }}>
            {connected ? 'CONNECTED' : 'OFFLINE'}
          </span>
        </div>
      </div>

      <nav className="flex-1 p-2 flex flex-col gap-1">
        {NAV_ITEMS.map(({ to, icon: Icon, label, end }) => (
          <NavLink key={to} to={to} end={end}
            className={({ isActive }) =>
              `flex items-center gap-2 px-2 py-2 rounded text-xs transition-colors ${isActive ? 'border-l-2' : 'hover:opacity-70'}`
            }
            style={({ isActive }) => ({
              color: isActive ? '#00d4ff' : '#4a7090',
              background: isActive ? '#00d4ff10' : 'transparent',
              borderLeftColor: isActive ? '#00d4ff' : 'transparent',
              borderLeftStyle: 'solid',
              borderLeftWidth: isActive ? 2 : 0,
            })}>
            <Icon size={14} className="flex-shrink-0" />
            <span className="hidden lg:block">{label}</span>
            {label === 'Alert' && alertCount > 0 && (
              <span className="ml-auto hidden lg:flex items-center justify-center text-white rounded-full text-[9px] px-1 min-w-[16px] h-4"
                style={{ background: '#ef4444', fontSize: 9 }}>
                {alertCount}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="px-4 py-3 border-t hidden lg:block" style={{ borderColor: '#00d4ff10' }}>
        <div className="text-[10px]" style={{ color: '#4a7090' }}>Last update</div>
        <div className="text-[11px]" style={{ color: '#7ab0d0' }}>
          {lastUpdate ? new Date(lastUpdate * 1000).toLocaleTimeString('id-ID') : '--:--:--'}
        </div>
      </div>
    </aside>
  );
}
