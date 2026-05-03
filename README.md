# 🌍 AI Environmental Guardian — Full Stack

A React Native app for real-time AQI monitoring with AI predictions, JWT auth, MongoDB, and Flask AI engine.

---

## 📁 Project Structure

```
ai-environmental-guardian/
├── backend/           ← Node.js + Express API
├── flask-api/         ← Python Flask AI Engine
└── frontend/          ← React Native App
```

---

## 🚀 Quick Start

### 1. Backend (Node.js)

```bash
cd backend
npm install
# Edit .env if needed (keys are pre-filled)
npm start
# Runs on http://localhost:5000
```

#### API Endpoints:
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Register new user |
| POST | /api/auth/login | Login |
| GET | /api/aqi/current?lat=&lon= | Real AQI + weather |
| GET | /api/aqi/history | Last 7 days logs |
| GET | /api/aqi/stats | Daily averages |
| GET | /api/user/profile | User profile |
| PUT | /api/user/profile | Update profile |
| PUT | /api/user/settings | Update settings |
| POST | /api/user/route | Save route |
| GET | /api/user/routes | Route history |
| GET | /api/user/routes/compare | Best travel time |

---

### 2. Flask AI Engine (Python)

```bash
cd flask-api
python -m venv venv
source venv/bin/activate       # Windows: venv\Scripts\activate
pip install -r requirements.txt
python app.py
# Runs on http://localhost:5001
```

#### AI Endpoints:
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /predict | AQI prediction + risk score + recommendations |
| POST | /risk | Risk score only |
| POST | /recommendations | Health recommendations |

**Example /predict request:**
```json
{
  "history": [120, 135, 148, 158, 162],
  "health_condition": "asthma",
  "age": 27,
  "current_aqi": 158
}
```

---

### 3. Frontend (React Native)

```bash
cd frontend
npm install

# For Expo (Recommended):
npx expo start -c

# For Android:
npx react-native run-android

# For iOS:
cd ios && pod install && cd ..
npx react-native run-ios
```

**Important:** Update `src/config/api.js` with your machine's IP:
```js
const DEV_IP = '10.0.2.2';  // Android emulator
// const DEV_IP = 'localhost'; // iOS simulator
// const DEV_IP = '192.168.1.X'; // Real device (your local IP)
```

---

## 🔐 Auth Flow

```
Splash → check AsyncStorage token
  ├── token exists → Main (Dashboard + History + Settings)
  └── no token     → Login ←→ Register
```

---

## 🧠 AI Engine Details

### Exponential Smoothing Prediction
- Uses α = 0.3 smoothing factor
- Extracts trend from last 6 data points
- Predicts next 6 hours of AQI

### Risk Scoring (0–100)
- **Base score**: derived from AQI level (0–80 pts)
- **Health bonus**: Normal=0, Sensitive=+15, Asthma=+25
- **Age bonus**: <12 or >65 = +15, >55 = +10, <18 = +8

### Smart Recommendations
- 3-level health conditions × 6 AQI categories = 18 recommendation sets
- Age-specific warnings added automatically

---

## 🗄 MongoDB Schema

### Users Collection
```json
{
  "name": "Karan Shinde",
  "email": "karan@example.com",
  "password": "<bcrypt hash>",
  "age": 27,
  "healthCondition": "asthma",
  "emergencyContact": { "name": "Rahul Shinde", "phone": "+91..." },
  "location": { "lat": 19.076, "lon": 72.877, "city": "Mumbai" },
  "alertThreshold": 80,
  "notificationsEnabled": true
}
```

### AqiLogs Collection
```json
{
  "userId": "<ObjectId>",
  "aqi": 158,
  "location": { "lat": 19.076, "lon": 72.877 },
  "station": "Mumbai, Bandra",
  "pollutants": { "pm25": 68.3, "pm10": 112.1, "o3": 44.2, "no2": 28.7 },
  "weather": { "temp": 31, "humidity": 68, "windSpeed": 3.2 },
  "timestamp": "2024-01-15T14:45:00Z"
}
```

---

## 🔑 Environment Variables (backend/.env)

```
MONGO_URI=mongodb+srv://...
WAQI_API_KEY=788ab95531366d7a83f0f8c2d9bd03d82cd5464d
WEATHER_API_KEY=0492698f8b97b2f24dd1934037016682
JWT_SECRET=aeg_super_secret_jwt_key_2024_do_not_expose
PORT=5000
FLASK_API_URL=http://localhost:5001
```

---

## 📱 Screens

| Screen | Description |
|--------|-------------|
| SplashScreen | Auto-auth check, 1.5s delay |
| LoginScreen | Email + password, JWT stored in AsyncStorage |
| RegisterScreen | Full registration with GPS location |
| HomeScreen (Dashboard) | Real AQI gauge, AI risk, predictions, pollutants |
| HistoryScreen | 7-day logs, daily stats, bar chart, travel suggestion |
| SettingsScreen | Health profile, thresholds, notifications, profile info |

---

## ⚙️ Background Tasks

The backend runs a cron job every **30 minutes** that:
1. Fetches all users with saved locations
2. Calls WAQI API for each user
3. Logs AQI data to MongoDB

---

## 🔒 Security Notes

- All API keys are in `backend/.env` — never commit this file
- Passwords hashed with bcrypt (10 salt rounds)
- JWT tokens expire in 30 days
- All protected routes require `Authorization: Bearer <token>`
