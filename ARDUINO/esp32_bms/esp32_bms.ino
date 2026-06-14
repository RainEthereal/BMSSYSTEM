/*
 * BMS — Battery Management System untuk Radio Tait W550
 * Hardware : ESP32 + INA219 (I2C)
 * Metode   : OCV (initial SOC) + Coulomb Counting (update kontinu)
 *
 * Library yang dibutuhkan (install via Arduino IDE Library Manager):
 *   - Adafruit INA219  (by Adafruit)
 *   - WebSockets       (by Markus Sattler, nama: "WebSockets")
 *   - ArduinoJson      (by Benoit Blanchon, versi 6.x)
 */

#include <Wire.h>
#include <Adafruit_INA219.h>
#include <WiFi.h>
#include <WebSocketsClient.h>
#include <ArduinoJson.h>

// ─── KONFIGURASI — ubah sesuai kondisi lapangan ──────────────────────────────
const char*   WIFI_SSID     = "NAMA_WIFI";
const char*   WIFI_PASSWORD = "PASSWORD_WIFI";
const char*   SERVER_HOST   = "192.168.1.100"; // IP laptop/server
const int     SERVER_PORT   = 3000;
const char*   SERVER_PATH   = "/esp";

// Spesifikasi baterai
const float   BATTERY_AH   = 12.0;  // Kapasitas nominal (Ah) — update kalau client konfirmasi
const float   EFFICIENCY   = 0.99;  // Faktor efisiensi (0.99 = baterai kondisi baru)
const float   OCV_V_MIN    = 11.36; // Tegangan OCV saat SOC 0%  (12V Lead-Acid)
const float   OCV_V_MAX    = 12.73; // Tegangan OCV saat SOC 100% (12V Lead-Acid)

// Threshold istirahat: di bawah nilai ini dianggap no-load (kondisi OCV valid)
const float   REST_CURRENT_A = 0.1;

// Interval kirim data ke server (ms)
const unsigned long SEND_INTERVAL_MS = 1000;

// ─── OBJEK GLOBAL ─────────────────────────────────────────────────────────────
Adafruit_INA219 ina219;
WebSocketsClient wsClient;

float         socPercent     = 0.0;
bool          socInitialized = false;
unsigned long lastSendMs     = 0;

// ─── OCV → SOC: linear interpolasi untuk 12V Lead-Acid ───────────────────────
// Referensi: SOC = (V_ocv - 11.36) / (12.73 - 11.36) × 100
float ocvToSoc(float v) {
  float soc = (v - OCV_V_MIN) / (OCV_V_MAX - OCV_V_MIN) * 100.0;
  if (soc > 100.0) soc = 100.0;
  if (soc < 0.0)   soc = 0.0;
  return soc;
}

// ─── WebSocket event handler ──────────────────────────────────────────────────
void onWsEvent(WStype_t type, uint8_t* payload, size_t length) {
  switch (type) {
    case WStype_CONNECTED:
      Serial.println("[WS] Terhubung ke server");
      break;
    case WStype_DISCONNECTED:
      Serial.println("[WS] Terputus dari server, mencoba reconnect...");
      break;
    default:
      break;
  }
}

// ─── SETUP ───────────────────────────────────────────────────────────────────
void setup() {
  Serial.begin(115200);
  delay(500);
  Serial.println("\n=== BMS ESP32 Starting ===");

  // Inisialisasi INA219
  Wire.begin();
  if (!ina219.begin()) {
    Serial.println("[ERROR] INA219 tidak ditemukan. Periksa kabel SDA/SCL.");
    while (1) delay(1000);
  }
  Serial.println("[OK] INA219 siap");

  // Koneksi WiFi
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.print("[WiFi] Menghubungkan");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.printf("\n[WiFi] Terhubung — IP: %s\n", WiFi.localIP().toString().c_str());

  // Koneksi WebSocket ke server
  wsClient.begin(SERVER_HOST, SERVER_PORT, SERVER_PATH);
  wsClient.onEvent(onWsEvent);
  wsClient.setReconnectInterval(3000);

  lastSendMs = millis();
}

// ─── LOOP ────────────────────────────────────────────────────────────────────
void loop() {
  wsClient.loop();

  unsigned long now = millis();
  if (now - lastSendMs < SEND_INTERVAL_MS) return;

  float deltaT_s  = (now - lastSendMs) / 1000.0; // selang waktu dalam detik
  lastSendMs = now;

  // Baca sensor INA219
  float busVoltage_V = ina219.getBusVoltage_V();
  float current_mA   = ina219.getCurrent_mA();
  float current_A    = current_mA / 1000.0;
  float power_W      = busVoltage_V * fabsf(current_A);

  // ── Estimasi SOC ──────────────────────────────────────────────────────────
  if (!socInitialized) {
    // Gunakan OCV untuk SOC awal.
    // Kalau arus sangat kecil → baterai istirahat → OCV valid.
    // Kalau sudah ada beban, OCV tidak ideal tapi tetap dipakai sebagai estimasi awal.
    socPercent    = ocvToSoc(busVoltage_V);
    socInitialized = true;
    Serial.printf("[SOC] Init via OCV: %.1f%% (V=%.3fV, I=%.3fA)\n",
                  socPercent, busVoltage_V, current_A);
  } else {
    // Coulomb Counting:
    // ΔSOC = η × I × Δt / (Ah × 3600) × 100
    // current_A > 0: discharge → SOC turun
    // current_A < 0: charge    → SOC naik (rumus tetap sama karena tanda negatif)
    float deltaSoc = (EFFICIENCY * current_A * deltaT_s) / (BATTERY_AH * 3600.0) * 100.0;
    socPercent -= deltaSoc;
    if (socPercent > 100.0) socPercent = 100.0;
    if (socPercent < 0.0)   socPercent = 0.0;
  }

  // ── Kirim ke server ───────────────────────────────────────────────────────
  StaticJsonDocument<128> doc;
  doc["v"] = roundf(busVoltage_V * 100) / 100.0;
  doc["i"] = roundf(current_A   * 100) / 100.0;
  doc["p"] = roundf(power_W     * 100) / 100.0;
  doc["c"] = roundf(socPercent  * 10)  / 10.0;

  char buf[128];
  serializeJson(doc, buf);

  if (wsClient.isConnected()) {
    wsClient.sendTXT(buf);
  }

  Serial.printf("[TX] v=%.2fV  i=%.3fA  p=%.2fW  soc=%.1f%%\n",
                busVoltage_V, current_A, power_W, socPercent);
}
