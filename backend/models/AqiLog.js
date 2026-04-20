const mongoose = require('mongoose');

const aqiLogSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  aqi: { type: Number, required: true },
  location: {
    lat: Number,
    lon: Number
  },
  station: { type: String, default: '' },
  pollutants: {
    pm25: Number,
    pm10: Number,
    o3: Number,
    no2: Number,
    co: Number,
    so2: Number
  },
  weather: {
    temp: Number,
    humidity: Number,
    windSpeed: Number
  },
  timestamp: { type: Date, default: Date.now }
});

// Index for efficient queries
aqiLogSchema.index({ userId: 1, timestamp: -1 });

module.exports = mongoose.model('AqiLog', aqiLogSchema);
