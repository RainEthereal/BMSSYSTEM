import { render, screen } from '@testing-library/react';
import { AlertPanel } from '../AlertPanel';

const mockAlerts = [
  { id: 1, type: 'LOW_VOLTAGE', value: 11.4, threshold: 11.5, resolved: 0, created_at: 1747100000 },
  { id: 2, type: 'HIGH_CURRENT', value: 5.5, threshold: 5.0, resolved: 0, created_at: 1747100060 },
];

test('menampilkan semua alert aktif', () => {
  render(<AlertPanel alerts={mockAlerts} />);
  expect(screen.getByText('LOW VOLTAGE')).toBeInTheDocument();
  expect(screen.getByText('HIGH CURRENT')).toBeInTheDocument();
});

test('menampilkan pesan kosong saat tidak ada alert', () => {
  render(<AlertPanel alerts={[]} />);
  expect(screen.getByText(/Tidak ada alert/i)).toBeInTheDocument();
});

test('menampilkan nilai dan threshold pada alert', () => {
  render(<AlertPanel alerts={[mockAlerts[0]]} />);
  expect(screen.getByText(/11.4V/)).toBeInTheDocument();
});
