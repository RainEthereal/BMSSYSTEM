# BMS Firmware — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Program Arduino Nano untuk membaca INA219 dan OLED, lalu kirim data JSON via SoftwareSerial ke ESP32. Program ESP32 untuk terima Serial, connect WiFi, dan forward data ke Node.js server via WebSocket.

**Architecture:** Arduino Nano membaca sensor INA219 (I2C) tiap 1 detik, update OLED, dan kirim JSON ke ESP32 via SoftwareSerial (pin 2 TX). ESP32 terima data di Serial2 (GPIO16 RX), parse JSON, dan forward ke server via WebSocket. Koneksi WiFi di-maintain dengan auto-reconnect.

**Tech Stack:** Arduino IDE / PlatformIO, library: Adafruit INA219, Adafruit SSD1306, Adafruit GFX, ArduinoJson 7, arduinoWebSockets (ESP32), SoftwareSerial (Arduino Nano).

---

## Wiring

```
Arduino Nano         INA219
A4 (SDA)    ──────► SDA
A5 (SCL)    ──────► SCL
5V          ──────► VCC
GND         ──────► GND

Arduino Nano         SSD1306 OLED
A4 (SDA)    ──────► SDA  (same I2C bus, address 0x3C)
A5 (SCL)    ──────► SCL
3.3V/5V     ──────► VCC
GND         ──────► GND

Arduino Nano         ESP32
Pin 2 (TX)  ──────► GPIO16 (RX2)
GND         ──────► GND

ESP32                Node.js Server
WiFi        ──────► ws://<SERVER_IP>:3000/esp
```

**Catatan penting:**
- Arduino Nano pin 2 = SoftwareSerial TX → ESP32 GPIO16 = Serial2 RX
- I2C address INA219: `0x40`, OLED: `0x3C`
- Saat upload sketch baru ke Arduino Nano, cabut dulu kabel TX (pin 2) agar tidak konflik dengan SoftwareSerial

---

## File Structure

```
firmware/
├── arduino_nano/
│   └── arduino_nano.ino
└── esp32/
    └── esp32.ino
```

---

## Task 1: Arduino Nano — Baca INA219

**Files:**
- Create: `firmware/arduino_nano/arduino_nano.ino` (partial)

- [ ] **Step 1: Install library yang diperlukan di Arduino IDE**

Buka Arduino IDE → **Tools → Manage Libraries** → Install:
- `Adafruit INA219` by Adafruit (versi ≥ 1.2.0)
- `Adafruit SSD1306` by Adafruit (versi ≥ 2.5.0)
- `Adafruit GFX Library` by Adafruit
- `ArduinoJson` by Benoit Blanchon (versi 7.x)

Pilih board: **Tools → Board → Arduino Nano**
Pilih processor: **Tools → Processor → ATmega328P (Old Bootloader)** jika perlu.

- [ ] **Step 2: Buat sketch arduino_nano.ino dengan INA219 reader**

Buat `firmware/arduino_nano/arduino_nano.ino`:
```cpp
#include <Wire.h>
#include <Adafruit_INA219.h>
#include <Adafruit_SSD1306.h>
#include <ArduinoJson.h>
#include <SoftwareSerial.h>

// INA219 di I2C address default 0x40
Adafruit_INA219 ina219;

// OLED 128x64 di I2C address 0x3C
#define SCREEN_WIDTH 128
#define SCREEN_HEIGHT 64
Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, -1);

// SoftwareSerial: TX=pin2, RX=pin3 (RX tidak dipakai)
SoftwareSerial espSerial(3, 2);

// Lookup table tegangan → kapasitas untuk Lead Acid 12V
int voltageToCapacity(float v) {
  if (v >= 12.7) return 100;
  if (v >= 12.5) return 90;
  if (v >= 12.3) return 75;
  if (v >= 12.1) return 50;
  if (v >= 11.9) return 25;
  return 0;
}

void setup() {
  Serial.begin(9600);   // untuk debug via USB
  espSerial.begin(9600); // untuk komunikasi ke ESP32

  Wire.begin();

  if (!ina219.begin()) {
    Serial.println("ERROR: INA219 tidak ditemukan!");
    while (1) delay(10);
  }
  Serial.println("INA219 OK");

  if (!display.begin(SSD1306_SWITCHCAPVCC, 0x3C)) {
    Serial.println("ERROR: SSD1306 tidak ditemukan!");
    while (1) delay(10);
  }
  display.clearDisplay();
  display.setTextSize(1);
  display.setTextColor(SSD1306_WHITE);
  display.setCursor(0, 0);
  display.println("BMS KAI");
  display.println("Initializing...");
  display.display();
  delay(1000);

  Serial.println("Setup selesai");
}

void loop() {
  // Baca sensor
  float voltage = ina219.getBusVoltage_V();
  float current = ina219.getCurrent_mA() / 1000.0; // konversi mA ke A
  float power   = voltage * current;
  int   capacity = voltageToCapacity(voltage);

  // Debug ke Serial monitor
  Serial.print("V="); Serial.print(voltage, 2);
  Serial.print(" I="); Serial.print(current, 3);
  Serial.print(" P="); Serial.print(power, 2);
  Serial.print(" C="); Serial.println(capacity);

  // Update OLED
  display.clearDisplay();
  display.setTextSize(1);
  display.setTextColor(SSD1306_WHITE);

  display.setCursor(0, 0);  display.print("Volt : "); display.print(voltage, 2); display.println(" V");
  display.setCursor(0, 16); display.print("Arus : "); display.print(current, 2); display.println(" A");
  display.setCursor(0, 32); display.print("Daya : "); display.print(power, 1);   display.println(" W");
  display.setCursor(0, 48); display.print("Batt : "); display.print(capacity);   display.println(" %");
  display.display();

  // Kirim JSON ke ESP32 via SoftwareSerial
  StaticJsonDocument<64> doc;
  doc["v"] = round(voltage * 100) / 100.0;
  doc["i"] = round(current * 1000) / 1000.0;
  doc["p"] = round(power * 100) / 100.0;
  doc["c"] = capacity;

  serializeJson(doc, espSerial);
  espSerial.println(); // newline sebagai delimiter

  delay(1000);
}
```

- [ ] **Step 3: Upload dan verifikasi via Serial Monitor**

1. Sambungkan Arduino Nano ke laptop via USB
2. Upload sketch di Arduino IDE
3. Buka **Tools → Serial Monitor**, set baudrate **9600**
4. Expected output tiap 1 detik:
   ```
   INA219 OK
   Setup selesai
   V=12.60 I=2.400 P=30.24 C=84
   V=12.58 I=2.398 P=30.14 C=84
   ```
5. OLED menampilkan nilai tegangan, arus, daya, kapasitas

- [ ] **Step 4: Verifikasi format JSON di Serial Monitor**

Sementara, tambahkan baris berikut setelah `serializeJson(doc, espSerial);` untuk debug:
```cpp
serializeJson(doc, Serial); // juga print ke USB serial untuk cek
Serial.println();
```

Expected: `{"v":12.60,"i":2.40,"p":30.24,"c":84}` di Serial Monitor.

Hapus baris debug setelah dikonfirmasi.

- [ ] **Step 5: Commit**

```bash
cd "e:/BMS KAI"
git add firmware/arduino_nano/
git commit -m "feat: Arduino Nano reads INA219 sensor, drives OLED, sends JSON via SoftwareSerial"
```

---

## Task 2: ESP32 — WiFi + WebSocket + Serial Receiver

**Files:**
- Create: `firmware/esp32/esp32.ino`

- [ ] **Step 1: Install library ESP32 di Arduino IDE**

Buka Arduino IDE → **File → Preferences** → tambahkan URL berikut di "Additional Boards Manager URLs":
```
https://dl.espressif.com/dl/package_esp32_index.json
```

Lalu **Tools → Board → Boards Manager** → cari "esp32" → install.

Kemudian install library via **Manage Libraries**:
- `WebSockets` by Markus Sattler (arduinoWebSockets, versi ≥ 2.4.0)
- `ArduinoJson` by Benoit Blanchon (versi 7.x) — sama seperti di Nano

Pilih board: **Tools → Board → ESP32 Dev Module** (atau sesuai tipe ESP32 yang dipakai).

- [ ] **Step 2: Buat sketch esp32.ino**

Buat `firmware/esp32/esp32.ino`:
```cpp
#include <WiFi.h>
#include <WebSocketsClient.h>
#include <ArduinoJson.h>

// ===== KONFIGURASI — UBAH SESUAI ENVIRONMENT =====
const char* WIFI_SSID     = "NAMA_WIFI_KAMU";
const char* WIFI_PASSWORD = "PASSWORD_WIFI_KAMU";
const char* SERVER_HOST   = "192.168.1.100"; // IP laptop yang jalankan server
const int   SERVER_PORT   = 3000;
const char* SERVER_PATH   = "/esp";
// =================================================

WebSocketsClient webSocket;
bool wsConnected = false;

void webSocketEvent(WStype_t type, uint8_t* payload, size_t length) {
  switch (type) {
    case WStype_DISCONNECTED:
      Serial.println("[WS] Disconnected");
      wsConnected = false;
      break;
    case WStype_CONNECTED:
      Serial.printf("[WS] Connected to ws://%s:%d%s\n", SERVER_HOST, SERVER_PORT, SERVER_PATH);
      wsConnected = true;
      break;
    case WStype_ERROR:
      Serial.println("[WS] Error");
      break;
    default:
      break;
  }
}

void connectWiFi() {
  Serial.printf("[WiFi] Connecting to %s", WIFI_SSID);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  int retries = 0;
  while (WiFi.status() != WL_CONNECTED && retries < 20) {
    delay(500);
    Serial.print(".");
    retries++;
  }
  if (WiFi.status() == WL_CONNECTED) {
    Serial.printf("\n[WiFi] Connected! IP: %s\n", WiFi.localIP().toString().c_str());
  } else {
    Serial.println("\n[WiFi] GAGAL connect, restart...");
    ESP.restart();
  }
}

void setup() {
  Serial.begin(115200);  // untuk debug ESP32 ke laptop
  Serial2.begin(9600, SERIAL_8N1, 16, 17); // RX=GPIO16, TX=GPIO17

  connectWiFi();

  webSocket.begin(SERVER_HOST, SERVER_PORT, SERVER_PATH);
  webSocket.onEvent(webSocketEvent);
  webSocket.setReconnectInterval(3000);

  Serial.println("[ESP32] Setup selesai, menunggu data dari Arduino...");
}

void loop() {
  // Maintain WiFi
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("[WiFi] Putus, reconnecting...");
    connectWiFi();
  }

  // Handle WebSocket
  webSocket.loop();

  // Baca data dari Arduino Nano via Serial2
  if (Serial2.available()) {
    String line = Serial2.readStringUntil('\n');
    line.trim();

    if (line.length() == 0) return;

    Serial.printf("[Serial2] Received: %s\n", line.c_str());

    // Validasi JSON sebelum forward
    StaticJsonDocument<64> doc;
    DeserializationError err = deserializeJson(doc, line);
    if (err) {
      Serial.printf("[Serial2] JSON error: %s\n", err.c_str());
      return;
    }

    // Forward ke server via WebSocket
    if (wsConnected) {
      webSocket.sendTXT(line);
      Serial.println("[WS] Sent OK");
    } else {
      Serial.println("[WS] Tidak connected, data di-skip");
    }
  }
}
```

- [ ] **Step 3: Update konfigurasi WiFi dan IP server**

Edit `firmware/esp32/esp32.ino` bagian konfigurasi:
```cpp
const char* WIFI_SSID     = "NAMA_WIFI_KAMU";      // ganti dengan SSID WiFi
const char* WIFI_PASSWORD = "PASSWORD_WIFI_KAMU";  // ganti dengan password
const char* SERVER_HOST   = "192.168.1.100";        // ganti dengan IP laptop
```

Cara cari IP laptop:
```bash
# Windows PowerShell
ipconfig
# Cari "IPv4 Address" di adapter yang terhubung ke WiFi yang sama
```

- [ ] **Step 4: Upload dan verifikasi ESP32 via Serial Monitor**

1. Sambungkan ESP32 ke laptop via USB
2. Upload sketch
3. Buka Serial Monitor, baudrate **115200**
4. Expected:
   ```
   [WiFi] Connecting to NAMA_WIFI_KAMU....
   [WiFi] Connected! IP: 192.168.1.XXX
   [WS] Connected to ws://192.168.1.100:3000/esp
   [ESP32] Setup selesai, menunggu data dari Arduino...
   ```

- [ ] **Step 5: Test integrasi lengkap**

Setup urutan:
1. Jalankan server: `cd "e:/BMS KAI/server" && node index.js`
2. Sambungkan kabel pin 2 Arduino Nano → GPIO16 ESP32
3. Power on Arduino Nano (via USB ke laptop atau power supply)
4. Power on ESP32 (via USB ke laptop)
5. Buka Serial Monitor ESP32 (baudrate 115200)

Expected di Serial Monitor ESP32:
```
[WiFi] Connected! IP: 192.168.1.XXX
[WS] Connected to ws://192.168.1.100:3000/esp
[Serial2] Received: {"v":12.60,"i":2.40,"p":30.24,"c":84}
[WS] Sent OK
[Serial2] Received: {"v":12.59,"i":2.41,"p":30.35,"c":84}
[WS] Sent OK
```

Expected di terminal server:
```
[ESP32] Connected
```

- [ ] **Step 6: Verifikasi data masuk ke dashboard**

Buka `http://localhost:3000` (atau `http://localhost:5173` jika pakai dev server).
Expected: metric cards terupdate dengan data dari hardware fisik.

- [ ] **Step 7: Commit**

```bash
cd "e:/BMS KAI"
git add firmware/esp32/
git commit -m "feat: ESP32 receives Serial from Arduino Nano, forwards to server via WebSocket"
```

---

## Checklist Spec Coverage

| Requirement dari spec | Task yang mengimplementasi |
|---|---|
| Arduino Nano baca INA219 via I2C | Task 1 |
| Arduino Nano hitung V, I, P, capacity | Task 1 |
| Arduino Nano update OLED SSD1306 | Task 1 |
| Format Serial JSON `{"v","i","p","c"}` | Task 1 |
| ESP32 connect WiFi | Task 2 |
| ESP32 terima Serial2 dari Arduino Nano | Task 2 |
| ESP32 forward ke server via WebSocket `/esp` | Task 2 |
| Auto-reconnect WebSocket | Task 2 |
| Voltage → capacity lookup table | Task 1 |
