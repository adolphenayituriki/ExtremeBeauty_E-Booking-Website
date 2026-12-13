const mongoose = require('mongoose');

const premiumRequestSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    trim: true,
    lowercase: true,
  },
  phone: {
    type: String,
    trim: true,
  },
  interest: {
    type: String,
    trim: true,
  },
  message: {
    type: String,
    trim: true,
  },
  status: {
    type: String,
    enum: ['pending', 'contacted', 'approved', 'declined'],
    default: 'pending',
  },
  adminNote: {
    type: String,
    trim: true,
  },
}, {
  timestamps: true,
});

premiumRequestSchema.index({ createdAt: -1 });

module.exports = mongoose.model('PremiumRequest', premiumRequestSchema);
