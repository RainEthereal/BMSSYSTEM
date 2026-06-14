import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Sidebar } from './components/Sidebar';
import { Overview } from './pages/Overview';
import { Grafik } from './pages/Grafik';
import { Alert } from './pages/Alert';
import { Setting } from './pages/Setting';
import { useWebSocket } from './hooks/useWebSocket';

const WS_URL = typeof location !== 'undefined'
  ? (import.meta.env.VITE_WS_URL || `ws://${location.host}/ws`)
  : 'ws://localhost:3000/ws';

export default function App() {
  const { data, connected } = useWebSocket(WS_URL);
  const alertCount = data?.alerts?.filter((a) => !a.resolved).length ?? 0;

  return (
    <BrowserRouter>
      <div className="flex h-screen overflow-hidden">
        <Sidebar connected={connected} alertCount={alertCount} lastUpdate={data?.timestamp} />
        <main className="flex-1 overflow-y-auto p-4">
          <Routes>
            <Route path="/" element={<Overview data={data} connected={connected} />} />
            <Route path="/grafik" element={<Grafik />} />
            <Route path="/alert" element={<Alert />} />
            <Route path="/setting" element={<Setting />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
