import { render, screen } from '@testing-library/react';
import { MetricCard } from '../MetricCard';
import { Zap } from 'lucide-react';

test('menampilkan label, value, dan unit dengan benar', () => {
  render(<MetricCard label="Tegangan" value={12.6} unit="V" color="#00d4ff" icon={Zap} />);
  expect(screen.getByText('Tegangan')).toBeInTheDocument();
  expect(screen.getByText('12.6')).toBeInTheDocument();
  expect(screen.getByText('V')).toBeInTheDocument();
});

test('menampilkan status Normal saat tidak ada alert', () => {
  render(<MetricCard label="Arus" value={2.4} unit="A" color="#a78bfa" icon={Zap} status="Normal" />);
  expect(screen.getByText('Normal')).toBeInTheDocument();
});

test('menampilkan -- saat value null', () => {
  render(<MetricCard label="Daya" value={null} unit="W" color="#fb923c" icon={Zap} />);
  expect(screen.getByText('--')).toBeInTheDocument();
});
