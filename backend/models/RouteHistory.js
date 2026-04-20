const mongoose = require('mongoose');

const routeHistorySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  route: [
    {
      lat: Number,
      lon: Number,
      timestamp: Date
    }
  ],
  avgAqi: { type: Number },
  maxAqi: { type: Number },
  startTime: { type: Date },
  endTime: { type: Date },
  label: { type: String, default: '' }, // e.g. "Morning Commute"
  createdAt: { type: Date, default: Date.now }
});

routeHistorySchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('RouteHistory', routeHistorySchema);
