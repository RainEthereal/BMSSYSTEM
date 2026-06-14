# BMS Dashboard Design Spec
**Date:** 2026-05-15  
**Project:** BMS KAI — Tait W550 Battery Monitor  
**Stack:** ESP32 + INA219 → WiFi/WebSocket → Node.js + React + SQLite

---

## 1. Overview

Web dashboard untuk memonitor kondisi baterai Lead Acid 12V yang mensuplai radio Tait W550. ESP32 membaca data dari sensor INA219 dan mengirimkannya secara realtime ke web app via WebSocket over WiFi. Data historis disimpan di SQLite. Dashboard dapat diakses dari device apapun di jaringan yang sama.

---

## 2. Hardware

| Komponen | Fungsi |
|---|---|
| Arduino Nano | Baca sensor INA219 via I2C, drive OLED, kirim data ke ESP32 via Serial |
| ESP32 | Terima data dari Arduino via Serial, handle WiFi, WebSocket client ke server |
| INA219 | Sensor tegangan dan arus (I2C, terhubung ke Arduino Nano) |
| OLED SSD1306 | Display lokal di perangkat (dikendalikan Arduino Nano) |
| Baterai Lead Acid 12V | Objek yang dimonitor |
| Tait W550 | Radio yang disuplai baterai |

---

## 3. Arsitektur Sistem

```
[Baterai 12V]
     │
  [INA219] ──I2C──► [Arduino Nano] ──Serial/UART──► [ESP32] ──WiFi/WebSocket──► [Node.js Server]
                          │                                                              │
                    [OLED Display]                                               [SQLite DB]
                                                                                        │
                                                                                [React Frontend]
                                                                            (diakses via browser)
```

**Alur data:**
1. Arduino Nano baca INA219 tiap 1 detik (tegangan, arus)
2. Arduino Nano hitung daya (V × I) dan estimasi kapasitas baterai dari tegangan
3. Arduino Nano update tampilan OLED
4. Arduino Nano kirim data JSON via Serial ke ESP32
5. ESP32 terima data Serial, forward ke server via WebSocket over WiFi
6. Server simpan ke SQLite & broadcast ke semua browser yang terhubung
7. React frontend update UI secara realtime tanpa reload

---

## 4. Struktur Proyek

```
BMS KAI/
├── firmware/                  # Kode ESP32 (Arduino/PlatformIO)
│   └── main.ino
├── server/                    # Backend Node.js
│   ├── index.js               # Entry point (Express + WebSocket)
│   ├── db.js                  # SQLite setup & queries
│   └── package.json
├── client/                    # Frontend React (Vite)
│   ├── src/
│   │   ├── components/
│   │   │   ├── Sidebar.jsx
│   │   │   ├── MetricCard.jsx
│   │   │   ├── LiveChart.jsx
│   │   │   └── AlertPanel.jsx
│   │   ├── pages/
│   │   │   ├── Overview.jsx
│   │   │   ├── Grafik.jsx
│   │   │   ├── Alert.jsx
│   │   │   └── Setting.jsx
│   │   ├── hooks/
│   │   │   └── useWebSocket.js
│   │   └── App.jsx
│   └── package.json
└── docs/
```

---

## 5. Frontend

### Layout
- **Sidebar Navigation** — fixed di kiri, lebar 180px
- **Main content area** — area kanan, scrollable
- **Responsif** — sidebar collapse ke icon-only di mobile/tablet

### Tema
- **Cyber Blue** — dark navy (`#0a0f1e`) + cyan (`#00d4ff`) + green (`#00ff94`)
- Library ikon: **Lucide React**
- Chart library: **Recharts**

### Halaman

#### Overview (`/`)
- 4 metric card: Tegangan (V), Arus (A), Daya (W), Kapasitas (%)
- Live area chart: Tegangan & Arus — 1 jam terakhir
- Alert panel: daftar alert aktif (max 5 terbaru)

#### Grafik (`/grafik`)
- Chart historis tegangan, arus, daya dengan filter: 1j / 6j / 24j / 7h
- Data dari SQLite via REST API

#### Alert (`/alert`)
- Tabel riwayat semua alert dengan kolom: waktu, tipe, nilai, status (aktif/resolved)
- Filter: semua / aktif / resolved

#### Setting (`/setting`)
- Form threshold alert (bisa diubah user):
  - Low Voltage threshold (default: 11.5V)
  - High Current threshold (default: 5.0A)
  - Battery Critical threshold (default: 20%)
- Info koneksi: IP ESP32, status WebSocket, interval update

---

## 6. Backend

### Node.js Server (`server/index.js`)
- **Express** — serve static React build + REST API
- **ws** (WebSocket library) — terima data dari ESP32, broadcast ke browser
- Port default: `3000`
- Server membedakan koneksi dari ESP32 (publisher) dan browser (subscriber) berdasarkan header atau path WebSocket (`/esp` untuk ESP32, `/ws` untuk browser)

### REST API Endpoints
| Method | Path | Fungsi |
|---|---|---|
| GET | `/api/history?range=1h` | Data historis dari SQLite |
| GET | `/api/alerts` | Daftar semua alert |
| GET | `/api/settings` | Baca threshold setting |
| POST | `/api/settings` | Update threshold setting |

### WebSocket Messages
**ESP32 → Server:**
```json
{
  "voltage": 12.6,
  "current": 2.4,
  "power": 30.2,
  "capacity": 84,
  "timestamp": 1747123200
}
```

**Server → Browser (broadcast):**
```json
{
  "type": "data",
  "voltage": 12.6,
  "current": 2.4,
  "power": 30.2,
  "capacity": 84,
  "alerts": [],
  "timestamp": 1747123200
}
```

---

## 7. Database (SQLite)

### Tabel `readings`
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | INTEGER PK | Auto increment |
| voltage | REAL | Tegangan (V) |
| current | REAL | Arus (A) |
| power | REAL | Daya (W) |
| capacity | INTEGER | Kapasitas (%) |
| created_at | INTEGER | Unix timestamp |

### Tabel `alerts`
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | INTEGER PK | Auto increment |
| type | TEXT | `LOW_VOLTAGE` / `HIGH_CURRENT` / `BATTERY_CRITICAL` |
| value | REAL | Nilai saat alert terpicu |
| threshold | REAL | Batas yang dilanggar |
| resolved | INTEGER | 0 = aktif, 1 = resolved |
| created_at | INTEGER | Unix timestamp |

### Tabel `settings`
| Kolom | Tipe | Keterangan |
|---|---|---|
| key | TEXT PK | Nama setting |
| value | TEXT | Nilai setting |

**Retensi data:** readings dihapus otomatis setelah 7 hari untuk jaga ukuran DB.

---

## 8. Firmware

### 8a. Arduino Nano

**Dependencies:**
- `Wire.h` — I2C untuk INA219 dan OLED
- `Adafruit_INA219.h` — sensor tegangan & arus
- `Adafruit_SSD1306.h` — OLED display
- `ArduinoJson.h` — serialize JSON untuk dikirim via Serial

**Logika utama:**
```
setup():
  - Init INA219 (I2C, address 0x40)
  - Init OLED SSD1306 (I2C, address 0x3C)
  - Init Serial (baudrate 9600)

loop() setiap 1000ms:
  - Baca voltage, current dari INA219
  - Hitung power = voltage × current
  - Hitung capacity dari lookup table voltage → %
  - Update tampilan OLED (voltage, current, capacity)
  - Serialize ke JSON, kirim via Serial ke ESP32
```

**Format Serial output (JSON, 1 baris, diakhiri \n):**
```json
{"v":12.6,"i":2.4,"p":30.2,"c":84}
```

### 8b. ESP32

**Dependencies:**
- `WiFi.h` — koneksi WiFi
- `WebSocketsClient.h` (arduinoWebSockets) — WebSocket client
- `ArduinoJson.h` — parse JSON dari Serial

**Logika utama:**
```
setup():
  - Init Serial2 (RX2/TX2, baudrate 9600) untuk terima data dari Arduino Nano
  - Connect WiFi (SSID & password dikonfigurasi via konstanta)
  - Connect WebSocket ke ws://<SERVER_IP>:3000/esp

loop():
  - Jika ada data masuk di Serial2:
      - Parse JSON dari Arduino Nano
      - Forward JSON via WebSocket ke server
  - Handle WebSocket events (reconnect jika disconnect)
```

### Estimasi Kapasitas Baterai (Lead Acid 12V) — dihitung di Arduino Nano
| Tegangan | Kapasitas |
|---|---|
| ≥ 12.7V | 100% |
| 12.5V | 90% |
| 12.3V | 75% |
| 12.1V | 50% |
| 11.9V | 25% |
| ≤ 11.7V | 0% |

---

## 9. Alert System

### Trigger Conditions
| Alert | Kondisi | Severity |
|---|---|---|
| LOW_VOLTAGE | tegangan < 11.5V | 🔴 Critical |
| HIGH_CURRENT | arus > 5.0A | 🟡 Warning |
| BATTERY_CRITICAL | kapasitas < 20% | 🔴 Critical |

### Behavior
- Alert ditampilkan di sidebar (badge merah), Overview panel, dan halaman Alert
- Alert tersimpan ke SQLite dengan timestamp
- Alert auto-resolved ketika kondisi kembali normal
- Threshold dapat diubah via halaman Setting

---

## 10. Responsif

| Breakpoint | Behavior |
|---|---|
| Desktop (≥1024px) | Sidebar full (label + icon, 180px) |
| Tablet (768–1023px) | Sidebar icon-only (60px) |
| Mobile (<768px) | Sidebar hidden, toggle via hamburger button |

---

## 11. Tech Stack Summary

| Layer | Teknologi |
|---|---|
| Firmware Arduino Nano | Arduino C++ — baca INA219, drive OLED, kirim Serial |
| Firmware ESP32 | Arduino C++ — terima Serial, handle WiFi + WebSocket |
| Backend | Node.js, Express, ws, better-sqlite3 |
| Frontend | React 18, Vite, Recharts, Lucide React |
| Database | SQLite (file lokal) |
| Styling | Tailwind CSS |
| Dev tools | Vite dev server, nodemon |
