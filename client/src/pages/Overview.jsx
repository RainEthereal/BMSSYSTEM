import { useState, useEffect } from 'react';
import { Zap, Plus, Activity } from 'lucide-react';
import { GaugeMeter } from '../components/GaugeMeter';
import { BatteryWave } from '../components/BatteryWave';
import { LiveChart } from '../components/LiveChart';
import { AlertPanel } from '../components/AlertPanel';

export function Overview({ data, connected }) {
  const [history, setHistory] = useState([]);

  useEffect(() => {
    fetch('/api/history?range=1h')
      .then((r) => r.json())
      .then(setHistory)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (data) {
      setHistory((prev) => {
        const next = [...prev, {
          voltage: data.voltage,
          current: data.current,
          power: data.power,
          capacity: data.capacity,
          created_at: data.timestamp,
        }];
        return next.slice(-120);
      });
    }
  }, [data]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-base font-semibold" style={{ color: '#e8f4ff' }}>Battery Overview</h1>
          <p className="text-xs mt-0.5" style={{ color: '#6a9ab8' }}>Lead Acid 12V — Realtime Monitoring</p>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 items-stretch">
        <GaugeMeter
          label="Tegangan"
          value={data?.voltage ?? null}
          unit="V"
          min={10}
          max={15}
          color="#00d4ff"
          icon={Zap}
        />
        <GaugeMeter
          label="Arus"
          value={data?.current ?? null}
          unit="A"
          min={0}
          max={10}
          color="#a78bfa"
          icon={Plus}
        />
        <GaugeMeter
          label="Daya"
          value={data?.power ?? null}
          unit="W"
          min={0}
          max={150}
          color="#fb923c"
          icon={Activity}
        />
        <BatteryWave capacity={data?.capacity ?? 0} isCharging={data ? data.current < 0 : false} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        <div className="lg:col-span-2">
          <LiveChart history={history} />
        </div>
        <AlertPanel alerts={data?.alerts ?? []} />
      </div>
    </div>
  );
}
