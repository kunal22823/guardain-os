const express = require('express');
const router = express.Router();
const axios = require('axios');
const authMiddleware = require('../middleware/auth');
const AqiLog = require('../models/AqiLog');
const User = require('../models/User');

// GET /api/aqi/current?lat=XX&lon=XX
router.get('/current', authMiddleware, async (req, res) => {
  try {
    const { lat, lon } = req.query;
    if (!lat || !lon) return res.status(400).json({ message: 'lat and lon required' });

    // Fetch AQI from WAQI
    const aqiUrl = `https://api.waqi.info/feed/geo:${lat};${lon}/?token=${process.env.WAQI_API_KEY}`;
    const aqiResponse = await axios.get(aqiUrl, { timeout: 10000 });

    if (aqiResponse.data.status !== 'ok') {
      return res.status(502).json({ message: 'Failed to fetch AQI data' });
    }

    const aqiData = aqiResponse.data.data;

    // Fetch Weather from OpenWeather
    let weatherData = {};
    try {
      const weatherUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${process.env.WEATHER_API_KEY}&units=metric`;
      const weatherResponse = await axios.get(weatherUrl, { timeout: 10000 });
      const w = weatherResponse.data;
      weatherData = {
        temp: Math.round(w.main.temp),
        humidity: w.main.humidity,
        windSpeed: w.wind.speed,
        description: w.weather[0]?.description || '',
        city: w.name
      };
    } catch (weatherErr) {
      console.warn('Weather fetch failed:', weatherErr.message);
    }

    const pollutants = {
      pm25: aqiData.iaqi?.pm25?.v ?? null,
      pm10: aqiData.iaqi?.pm10?.v ?? null,
      o3: aqiData.iaqi?.o3?.v ?? null,
      no2: aqiData.iaqi?.no2?.v ?? null,
      co: aqiData.iaqi?.co?.v ?? null,
      so2: aqiData.iaqi?.so2?.v ?? null
    };

    // Save log to DB
    await AqiLog.create({
      userId: req.user.id,
      aqi: aqiData.aqi,
      location: { lat: parseFloat(lat), lon: parseFloat(lon) },
      station: aqiData.city?.name || '',
      pollutants,
      weather: weatherData,
      timestamp: new Date()
    });

    // Update user location
    await User.findByIdAndUpdate(req.user.id, {
      'location.lat': parseFloat(lat),
      'location.lon': parseFloat(lon),
      'location.city': weatherData.city || aqiData.city?.name || ''
    });

    res.json({
      aqi: aqiData.aqi,
      station: aqiData.city?.name || '',
      dominentpol: aqiData.dominentpol || '',
      pollutants,
      weather: weatherData,
      time: aqiData.time?.s || new Date().toISOString(),
      attribution: aqiData.attributions || []
    });
  } catch (err) {
    console.error('AQI fetch error:', err.message);
    res.status(500).json({ message: 'Failed to fetch AQI data' });
  }
});

// GET /api/aqi/history - last 7 days logs for current user
router.get('/history', authMiddleware, async (req, res) => {
  try {
    const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const logs = await AqiLog.find({
      userId: req.user.id,
      timestamp: { $gte: since }
    }).sort({ timestamp: -1 }).limit(168); // hourly max for 7 days

    res.json(logs);
  } catch (err) {
    console.error('History error:', err);
    res.status(500).json({ message: 'Failed to fetch history' });
  }
});

// GET /api/aqi/stats - daily averages
router.get('/stats', authMiddleware, async (req, res) => {
  try {
    const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const stats = await AqiLog.aggregate([
      { $match: { userId: require('mongoose').Types.ObjectId.createFromHexString(req.user.id), timestamp: { $gte: since } } },
      {
        $group: {
          _id: {
            year: { $year: '$timestamp' },
            month: { $month: '$timestamp' },
            day: { $dayOfMonth: '$timestamp' }
          },
          avgAqi: { $avg: '$aqi' },
          maxAqi: { $max: '$aqi' },
          minAqi: { $min: '$aqi' },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } }
    ]);
    res.json(stats);
  } catch (err) {
    console.error('Stats error:', err);
    res.status(500).json({ message: 'Failed to fetch stats' });
  }
});

module.exports = router;
