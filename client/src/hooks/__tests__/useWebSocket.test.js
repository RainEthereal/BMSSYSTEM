import { renderHook, act } from '@testing-library/react';
import { useWebSocket } from '../useWebSocket';

let mockWs;

beforeEach(() => {
  mockWs = {
    onopen: null,
    onclose: null,
    onmessage: null,
    onerror: null,
    close: vi.fn(),
    readyState: 1,
  };
  global.WebSocket = vi.fn(function () {
    Object.assign(this, mockWs);
    mockWs = this;
  });
});

test('connected false saat awal', () => {
  const { result } = renderHook(() => useWebSocket('ws://localhost/ws'));
  expect(result.current.connected).toBe(false);
});

test('connected true setelah onopen', () => {
  const { result } = renderHook(() => useWebSocket('ws://localhost/ws'));
  act(() => { mockWs.onopen(); });
  expect(result.current.connected).toBe(true);
});

test('data terupdate saat menerima pesan type data', () => {
  const { result } = renderHook(() => useWebSocket('ws://localhost/ws'));
  const payload = { type: 'data', voltage: 12.6, current: 2.4, power: 30.2, capacity: 84, alerts: [] };
  act(() => { mockWs.onmessage({ data: JSON.stringify(payload) }); });
  expect(result.current.data.voltage).toBe(12.6);
  expect(result.current.data.capacity).toBe(84);
});

test('ws.close dipanggil saat unmount', () => {
  const { unmount } = renderHook(() => useWebSocket('ws://localhost/ws'));
  unmount();
  expect(mockWs.close).toHaveBeenCalled();
});
