const mongoose = require('mongoose');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');

// Clients who phone in may give only a first name and no email.
function notByPhone() { return this.source !== 'phone'; }

const bookingSchema = new mongoose.Schema({
  bookingRef: {
    type: String,
    unique: true,
  },
  firstName: {
    type: String,
    required: [true, 'First name is required'],
    trim: true,
  },
  lastName: {
    type: String,
    required: [notByPhone, 'Last name is required'],
    trim: true,
  },
  email: {
    type: String,
    required: [notByPhone, 'Email is required'],
    trim: true,
    lowercase: true,
    match: [/\S+@\S+\.\S+/, 'Please use a valid email address'],
  },
  phone: {
    type: String,
    required: [true, 'Phone number is required'],
    trim: true,
  },
  service: {
    type: String,
    required: [true, 'Service selection is required'],
    enum: [
      'Microblading Eyebrows',
      'Ombré, microshading',
      'Hybrid / Combination Brows',
      'Brows Lamination',
      'Lash Lift',
      'Classic Set',
      'Hybrid Set',
      'Volume Set',
      'Mega Volume Set',
      'Wispy Sets',
      'Lash Removal',
      'Eyebrows Retouch',
      'Eyelashes Retouch / Infills',
      'Training Session',
      'Lipbrush',
    ],
  },
  date: {
    type: Date,
    required: [true, 'Preferred date is required'],
  },
  time: {
    type: String,
    required: [true, 'Preferred time is required'],
  },
  message: {
    type: String,
    default: '',
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'confirmed', 'cancelled', 'completed'],
    default: 'approved',
  },
  trackingPin: {
    type: String,
    select: false,
  },
  // 'phone': the client called and the team recorded the booking in the admin panel.
  source: {
    type: String,
    enum: ['online', 'phone'],
    default: 'online',
  },
  createdBy: String, // name of the admin who recorded a phone booking
  // Set by the server when the client has an active Lash Membership on the appointment day.
  premium: {
    membershipRef: String,
    plan: { type: String, enum: ['monthly', 'annual'] },
    covered: Boolean, // true for lash services (included in the membership)
  },
}, {
  timestamps: true,
});

bookingSchema.pre('save', async function () {
  if (!this.bookingRef) {
    this.bookingRef = 'EB-' + crypto.randomBytes(3).toString('hex').toUpperCase();
  }
  if (this.isModified('trackingPin') && this.trackingPin) {
    const salt = await bcrypt.genSalt(10);
    this.trackingPin = await bcrypt.hash(this.trackingPin, salt);
  }
});

bookingSchema.methods.matchTrackingPin = async function (enteredPin) {
  if (!this.trackingPin) return false;
  return await bcrypt.compare(enteredPin, this.trackingPin);
};

module.exports = mongoose.model('Booking', bookingSchema);
