const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const User = require('../models/User');
const RouteHistory = require('../models/RouteHistory');

// GET /api/user/profile
router.get('/profile', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// PUT /api/user/profile
router.put('/profile', authMiddleware, async (req, res) => {
  try {
    const allowedFields = ['name', 'age', 'healthCondition', 'emergencyContact', 'location', 'alertThreshold', 'notificationsEnabled'];
    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    }

    const user = await User.findByIdAndUpdate(req.user.id, updates, { new: true }).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// PUT /api/user/settings
router.put('/settings', authMiddleware, async (req, res) => {
  try {
    const { healthCondition, alertThreshold, notificationsEnabled } = req.body;
    const updates = {};
    if (healthCondition) updates.healthCondition = healthCondition;
    if (alertThreshold !== undefined) updates.alertThreshold = alertThreshold;
    if (notificationsEnabled !== undefined) updates.notificationsEnabled = notificationsEnabled;

    const user = await User.findByIdAndUpdate(req.user.id, updates, { new: true }).select('-password');
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/user/route
router.post('/route', authMiddleware, async (req, res) => {
  try {
    const { route, avgAqi, maxAqi, startTime, endTime, label } = req.body;
    const routeHistory = await RouteHistory.create({
      userId: req.user.id,
      route,
      avgAqi,
      maxAqi,
      startTime,
      endTime,
      label
    });
    res.status(201).json(routeHistory);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/user/routes
router.get('/routes', authMiddleware, async (req, res) => {
  try {
    const routes = await RouteHistory.find({ userId: req.user.id })
      .sort({ createdAt: -1 }).limit(20);
    res.json(routes);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/user/routes/compare - best time to travel based on past AQI
router.get('/routes/compare', authMiddleware, async (req, res) => {
  try {
    const routes = await RouteHistory.find({ userId: req.user.id }).sort({ createdAt: -1 }).limit(50);
    if (routes.length === 0) return res.json({ suggestion: 'No route history found yet.', bestHour: null });

    // Find hour with lowest average AQI
    const hourBuckets = {};
    for (const r of routes) {
      if (!r.startTime) continue;
      const hour = new Date(r.startTime).getHours();
      if (!hourBuckets[hour]) hourBuckets[hour] = { total: 0, count: 0 };
      hourBuckets[hour].total += r.avgAqi || 0;
      hourBuckets[hour].count++;
    }

    let bestHour = null;
    let bestAvg = Infinity;
    for (const [hour, data] of Object.entries(hourBuckets)) {
      const avg = data.total / data.count;
      if (avg < bestAvg) {
        bestAvg = avg;
        bestHour = parseInt(hour);
      }
    }

    const formatted = bestHour !== null ? `${bestHour}:00 - ${bestHour + 1}:00` : 'N/A';
    res.json({
      suggestion: `Best travel time based on your history: ${formatted} (avg AQI: ${Math.round(bestAvg)})`,
      bestHour,
      bestAvgAqi: Math.round(bestAvg)
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
