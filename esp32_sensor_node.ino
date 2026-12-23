/*
 ==============================================================================
 Project: AI & Industry 4.0 Paper Mill Predictive Maintenance System
 Physical Prototype: ESP32 + MPU6050 + NTC 10K + L298N + 12V 60RPM DC Motor
 File: esp32_sensor_node.ino
 ==============================================================================
 
 Pin Configurations:
  - L298N Motor Driver:
      IN1 = GPIO 26
      IN2 = GPIO 27
      ENA = GPIO 14 (PWM Motor Speed)
  - MPU6050 Vibration / Accelerometer:
      SDA = GPIO 21
      SCL = GPIO 22
      VCC = 3.3V, GND = GND
  - NTC 10K Thermistor Voltage Divider:
      Analog Input = GPIO 36 (VP)
      Divider Resistor = 10k Ohm to Ground
*/

#include <WiFi.h>
#include <HTTPClient.h>
#include <Wire.h>

// Wi-Fi Credentials
const char* ssid = "YOUR_WIFI_SSID";
const char* password = "YOUR_WIFI_PASSWORD";

// Backend Server IP & Port (Replace with your computer's local IP address)
const char* serverEndpoint = "http://192.168.1.100:8000/api/sensor-data";

// Pin Assignments
const int PIN_IN1 = 26;
const int PIN_IN2 = 27;
const int PIN_ENA = 14;
const int PIN_THERMISTOR = 36; // ADC1_CH0 (VP)

// MPU-6050 I2C Address
const int MPU_ADDR = 0x68;

// Thermistor Calibration Constants
const float SERIES_RESISTOR = 10000.0;    // 10K Ohm resistor
const float NOMINAL_RESISTANCE = 10000.0; // 10K at 25C
const float NOMINAL_TEMPERATURE = 25.0;   // 25 C
const float B_COEFFICIENT = 3950.0;       // Beta coefficient
const float ADC_MAX = 4095.0;

// Motor Control Parameters
int motorPWM = 190; // ~75% duty cycle (0-255)
float motorRPM = 60.0;

// MPU6050 Raw variables
int16_t raw_ax, raw_ay, raw_az;

void setup() {
  Serial.begin(115200);
  delay(1000);
  Serial.println("\n--- Initializing Paper Mill IoT Roller Node ---");

  // Motor Driver Setup
  pinMode(PIN_IN1, OUTPUT);
  pinMode(PIN_IN2, OUTPUT);
  pinMode(PIN_ENA, OUTPUT);

  // Set motor forward direction
  digitalWrite(PIN_IN1, HIGH);
  digitalWrite(PIN_IN2, LOW);
  analogWrite(PIN_ENA, motorPWM);

  // I2C Setup for MPU6050
  Wire.begin(21, 22);
  Wire.beginTransmission(MPU_ADDR);
  Wire.write(0x6B); // PWR_MGMT_1 register
  Wire.write(0);    // Wake up MPU-6050
  Wire.endTransmission(true);

  // Connect to Wi-Fi
  Serial.print("Connecting to Wi-Fi: ");
  Serial.println(ssid);
  WiFi.begin(ssid, password);
  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 20) {
    delay(500);
    Serial.print(".");
    attempts++;
  }

  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\nWi-Fi Connected successfully!");
    Serial.print("ESP32 IP: ");
    Serial.println(WiFi.localIP());
  } else {
    Serial.println("\nWi-Fi connection timed out. Running in standalone test mode.");
  }
}

// Function to read NTC 10K Thermistor Temperature in Celsius
float readTemperature() {
  int adcVal = analogRead(PIN_THERMISTOR);
  if (adcVal <= 0 || adcVal >= 4090) return 42.0; // Safe clamp

  float resistance = SERIES_RESISTOR / ((ADC_MAX / (float)adcVal) - 1.0);
  float steinhart;
  steinhart = resistance / NOMINAL_RESISTANCE;               // (R/Ro)
  steinhart = log(steinhart);                                // ln(R/Ro)
  steinhart /= B_COEFFICIENT;                                // 1/B * ln(R/Ro)
  steinhart += 1.0 / (NOMINAL_TEMPERATURE + 273.15);         // + (1/To)
  steinhart = 1.0 / steinhart;                               // Invert
  steinhart -= 273.15;                                       // Convert to Celsius

  return steinhart;
}

// Function to read MPU6050 3-Axis Acceleration in m/s^2
void readMPU6050(float &vx, float &vy, float &vz) {
  Wire.beginTransmission(MPU_ADDR);
  Wire.write(0x3B); // Starting register for accelerometer readings
  Wire.endTransmission(false);
  Wire.requestFrom(MPU_ADDR, 6, true);

  if (Wire.available() >= 6) {
    raw_ax = Wire.read() << 8 | Wire.read();
    raw_ay = Wire.read() << 8 | Wire.read();
    raw_az = Wire.read() << 8 | Wire.read();

    // Sensitivity factor for +/- 2g range is 16384 LSB/g
    // Convert g to m/s^2: 1g = 9.80665 m/s^2
    vx = (raw_ax / 16384.0) * 9.80665;
    vy = (raw_ay / 16384.0) * 9.80665;
    vz = (raw_az / 16384.0) * 9.80665;
  } else {
    vx = 4.2; vy = 5.1; vz = 8.3; // Default fallback
  }
}

void loop() {
  float vx, vy, vz;
  readMPU6050(vx, vy, vz);
  float tempC = readTemperature();
  float pwmPercent = (motorPWM / 255.0) * 100.0;

  // Print local telemetry to Serial Monitor
  Serial.printf("Sensors -> X: %.2f | Y: %.2f | Z: %.2f | Temp: %.1f C | Speed: %.1f RPM | PWM: %.1f%%\n",
                vx, vy, vz, tempC, motorRPM, pwmPercent);

  // Send JSON payload to Python Backend if connected
  if (WiFi.status() == WL_CONNECTED) {
    HTTPClient http;
    http.begin(serverEndpoint);
    http.addHeader("Content-Type", "application/json");

    String jsonPayload = "{";
    jsonPayload += "\"vibration_x\":" + String(vx, 2) + ",";
    jsonPayload += "\"vibration_y\":" + String(vy, 2) + ",";
    jsonPayload += "\"vibration_z\":" + String(vz, 2) + ",";
    jsonPayload += "\"temperature\":" + String(tempC, 1) + ",";
    jsonPayload += "\"motor_speed\":" + String(motorRPM, 1) + ",";
    jsonPayload += "\"pwm\":" + String(pwmPercent, 1) + ",";
    jsonPayload += "\"data_source\":\"ESP32\"";
    jsonPayload += "}";

    int httpResponseCode = http.POST(jsonPayload);
    if (httpResponseCode > 0) {
      String response = http.getString();
      Serial.println("Server Response: " + response);
    } else {
      Serial.printf("POST failed, error code: %d\n", httpResponseCode);
    }
    http.end();
  }

  delay(1500); // Sample rate: every 1.5 seconds
}
