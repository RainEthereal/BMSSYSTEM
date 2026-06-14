# BMS — Battery Management System Dashboard

Web dashboard untuk memonitor kondisi baterai Lead Acid 12V yang mensuplai radio Tait W550. Data realtime dari sensor INA219 via ESP32 ditampilkan di browser.

---

## Arsitektur Sistem

```
[Baterai 12V]
     |
  [INA219] --I2C--> [ESP32] --WiFi/WebSocket--> [Node.js Server]
                                                        |
                                                  [SQLite DB]
                                                        |
                                                [React Frontend]
                                            (diakses via browser)
```

---

## Prasyarat — Install di Laptop Baru

### 1. Install Node.js

Download dan install Node.js versi **20 LTS atau lebih baru** dari:

```
https://nodejs.org
```

Pilih **"LTS"** (bukan Current). Ikuti wizard instalasi, centang semua opsi termasuk "Add to PATH".

Verifikasi instalasi — buka PowerShell atau Command Prompt, ketik:

```
node --version
npm --version
```

Harus muncul versi masing-masing (contoh: `v20.x.x` dan `10.x.x`).

### 2. Install Git

Download dari:

```
https://git-scm.com/download/win
```

Ikuti wizard, pilih semua opsi default. Verifikasi:

```
git --version
```

### 3. Install Arduino IDE (untuk upload firmware ESP32)

Download dari:

```
https://www.arduino.cc/en/software
```

Tambahkan board ESP32:
1. Buka **File → Preferences**.
2. Di kolom **Additional Board Manager URLs**, masukkan:
   ```
   https://dl.espressif.com/dl/package_esp32_index.json
   ```
3. Buka **Tools → Board → Board Manager**, cari **ESP32**, lalu install.
4. Pilih board **ESP32 Dev Module**.

### 4. Install Library Arduino yang Dibutuhkan

Buka **Sketch → Include Library → Manage Libraries**, lalu install:

- `Adafruit INA219`
- `WebSockets` by Markus Sattler
- `ArduinoJson` by Benoit Blanchon
- `WiFi` (biasanya sudah built-in untuk ESP32)

---

## Setup Project

### 1. Clone atau Copy Project

Jika menggunakan Git:

```
git clone <URL_REPO> "BMS KAI"
cd "BMS KAI"
```

Atau copy folder project ke laptop, misalnya ke `E:\BMS KAI`.

### 2. Install Dependensi Server

Buka PowerShell, masuk ke folder server:

```
cd "E:\BMS KAI\server"
npm install
```

### 3. Install Dependensi Client

```
cd "E:\BMS KAI\client"
npm install
```

### 4. Build Frontend

```
cd "E:\BMS KAI\client"
npm run build
```

Perintah ini menghasilkan folder `client/dist/` yang akan di-serve oleh server.

---

## Menjalankan Aplikasi

### Mode Production (Recommended)

Buka **satu** terminal PowerShell:

```
cd "E:\BMS KAI\server"
node index.js
```

Buka browser, akses:

```
http://localhost:3000
```

Dashboard akan tampil. Koneksi dari ESP32 diterima di `ws://localhost:3000/esp`.

---

### Mode Development (jika ingin edit kode)

Butuh **tiga** terminal terpisah:

**Terminal 1 — Server:**
```
cd "E:\BMS KAI\server"
npm run dev
```

**Terminal 2 — Simulator (tanpa hardware ESP32):**
```
cd "E:\BMS KAI\mock-esp32"
node simulator.js
```

**Terminal 3 — Client dev server:**
```
cd "E:\BMS KAI\client"
npm run dev
```

Buka browser: `http://localhost:5173`

---

## Konfigurasi ESP32 (Hardware Asli)

Buka file firmware:

```
ARDUINO\esp32_bms\esp32_bms.ino
```

Ubah bagian konfigurasi WiFi dan server:

```cpp
const char* WIFI_SSID     = "NAMA_WIFI";        // SSID WiFi
const char* WIFI_PASSWORD = "PASSWORD_WIFI";    // Password WiFi
const char* SERVER_HOST   = "192.168.1.100";    // IP laptop/server yang menjalankan backend
const int   SERVER_PORT   = 3000;
const char* SERVER_PATH   = "/esp";
```

Cara cari IP laptop — buka PowerShell:

```
ipconfig
```

Cari baris **"IPv4 Address"** pada adapter WiFi yang terhubung ke jaringan yang sama dengan ESP32.

---

## Wiring Hardware

Hubungkan sensor INA219 langsung ke ESP32:

| INA219 | ESP32 |
|--------|-------|
| VCC    | 3.3V atau 5V |
| GND    | GND |
| SDA    | GPIO21 |
| SCL    | GPIO22 |

Hubungkan baterai 12V ke input tegangan INA219 (VIN+ dan VIN-) sesuai polaritas.

```
ESP32          INA219
3.3V/5V -----> VCC
GND      -----> GND
GPIO21   -----> SDA
GPIO22   -----> SCL

Baterai 12V    INA219
(+)      -----> VIN+
(-)      -----> VIN-
```

> **Catatan:** Pastikan modul INA219 yang digunakan mampu mengukur arus maksimal radio Tait. Modul INA219 standar dengan shunt 0.1Ω mampu mengukur hingga sekitar 3.2A. Jika arus radio melebihi nilai tersebut saat transmit, gunakan modul INA219 dengan shunt resistor yang lebih kecil atau tambahkan shunt eksternal.

---

## Upload Firmware ke ESP32

1. Sambungkan ESP32 ke laptop menggunakan kabel USB.
2. Buka file `ARDUINO\esp32_bms\esp32_bms.ino` di Arduino IDE.
3. Pilih **Tools → Board → ESP32 Arduino → ESP32 Dev Module**.
4. Pilih **Tools → Port → COMx** (port ESP32).
5. Klik tombol **Upload**.
6. Setelah selesai, buka **Tools → Serial Monitor** dengan baud rate **115200** untuk melihat log.

Jika berhasil, di Serial Monitor akan muncul log seperti:

```
[WiFi] Connected
[WebSocket] Connected to host
Sending: {"v":12.45,"i":1.23,"p":15.31,"c":87.5}
```

---

## Akses Dashboard dari HP / Perangkat Lain

1. Pastikan HP dan laptop/server terhubung ke **WiFi yang sama**.
2. Jalankan server backend.
3. Buka browser HP, ketik IP laptop/server, contoh:

```
http://192.168.1.100:3000
```

Ganti `192.168.1.100` dengan IP laptop/server yang sebenarnya.

> **Catatan:** Jika HP tidak bisa mengakses, coba matikan sementara Windows Defender Firewall untuk jaringan private, atau buka port 3000 di firewall.

---

## Struktur Folder

```
BMS KAI/
├── server/              # Backend Node.js
│   ├── index.js         # Entry point (Express + WebSocket)
│   ├── db.js            # SQLite
│   ├── alertEngine.js   # Logika alert
│   └── routes/          # REST API
├── client/              # Frontend React
│   └── src/
│       ├── pages/       # Overview, Grafik, Alert, Setting
│       ├── components/  # Sidebar, GaugeMeter, BatteryWave, LiveChart, AlertPanel
│       └── hooks/       # useWebSocket
├── ARDUINO/
│   └── esp32_bms/       # Sketch firmware ESP32
└── mock-esp32/          # Simulator (tanpa hardware)
```

---

## Alert Threshold (Default)

| Alert | Kondisi | Default |
|---|---|---|
| LOW VOLTAGE | Tegangan < threshold | 11.5 V |
| HIGH CURRENT | Arus > threshold | 5.0 A |
| BATTERY CRITICAL | Kapasitas < threshold | 20 % |

Threshold dapat diubah di halaman **Setting** pada dashboard.

---

## Menjalankan Tests

**Server:**
```
cd "E:\BMS KAI\server"
npx jest --no-coverage
```

**Client:**
```
cd "E:\BMS KAI\client"
npx vitest run
```
