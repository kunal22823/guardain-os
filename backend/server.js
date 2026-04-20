require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const cron = require('node-cron');
const axios = require('axios');

const authRoutes = require('./routes/auth');
const aqiRoutes = require('./routes/aqi');
const userRoutes = require('./routes/user');
const AqiLog = require('./models/AqiLog');
const User = require('./models/User');

const app = express();

app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/aqi', aqiRoutes);
app.use('/api/user', userRoutes);

app.get('/health', (req, res) => res.json({ status: 'ok', timestamp: new Date() }));

// MongoDB connection
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('✅ MongoDB connected'))
  .catch(err => console.error('❌ MongoDB error:', err));

// Background AQI fetch every 30 minutes
cron.schedule('*/30 * * * *', async () => {
  try {
    console.log('🔄 Background AQI fetch running...');
    const users = await User.find({
      'location.lat': { $exists: true },
      'location.lon': { $exists: true }
    }).limit(100);

    for (const user of users) {
      const { lat, lon } = user.location;
      const url = `https://api.waqi.info/feed/geo:${lat};${lon}/?token=${process.env.WAQI_API_KEY}`;
      const response = await axios.get(url);
      if (response.data.status === 'ok') {
        const aqiData = response.data.data;
        await AqiLog.create({
          userId: user._id,
          aqi: aqiData.aqi,
          location: { lat, lon },
          station: aqiData.city?.name || 'Unknown',
          pollutants: {
            pm25: aqiData.iaqi?.pm25?.v,
            pm10: aqiData.iaqi?.pm10?.v,
            o3: aqiData.iaqi?.o3?.v,
            no2: aqiData.iaqi?.no2?.v,
            co: aqiData.iaqi?.co?.v,
          },
          timestamp: new Date()
        });
      }
    }
    console.log(`✅ AQI logged for ${users.length} users`);
  } catch (err) {
    console.error('❌ Background AQI fetch error:', err.message);
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
