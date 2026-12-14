const mongoose = require('mongoose');

// Lash Membership.
// One document per applicant: it starts as an application, becomes a membership once the
// studio records the advance payment, and keeps every payment (first one and renewals).
//
// Lifecycle (status):
//   pending (not paid; 'contacted' = called, still not paid) -> active once the advance payment is recorded
//   (expired is derived: active + endDate in the past). awaiting_payment is kept for older records.
//   any open state -> declined | cancelled ; declined/cancelled -> pending (reopen)
// 'approved' is a legacy value from the first version of the form and is treated like awaiting_payment.

const PLANS = {
  monthly: { key: 'monthly', label: 'Monthly Lash Membership', shortLabel: 'Monthly', price: 100000, months: 1 },
  annual: { key: 'annual', label: 'Annual VIP Lash Membership', shortLabel: 'Annual VIP', price: 1000000, months: 12 },
};

const STATUSES = ['pending', 'contacted', 'awaiting_payment', 'active', 'declined', 'cancelled', 'approved'];
const PAYMENT_METHODS = ['momo', 'airtel', 'cash', 'bank', 'card', 'other'];

// Last 9 digits of a phone number: "+250 785 069 349", "0785069349" and "785069349" all match.
const phoneKey = (phone) => {
  const digits = String(phone || '').replace(/\D/g, '');
  return digits.length >= 9 ? digits.slice(-9) : undefined;
};

const paymentSchema = new mongoose.Schema({
  plan: { type: String, enum: Object.keys(PLANS), required: true },
  amount: { type: Number, required: true, min: 0 },
  method: { type: String, enum: PAYMENT_METHODS, default: 'momo' },
  reference: { type: String, trim: true },
  paidAt: { type: Date, default: Date.now },
  periodStart: { type: Date, required: true },
  periodEnd: { type: Date, required: true },
  recordedBy: { type: String, trim: true },
}, { _id: true });

const premiumRequestSchema = new mongoose.Schema({
  name: { type: String, required: [true, 'Name is required'], trim: true },
  email: { type: String, required: [true, 'Email is required'], trim: true, lowercase: true },
  phone: { type: String, trim: true },
  phoneKey: { type: String, index: true },
  plan: { type: String, enum: Object.keys(PLANS), default: 'monthly' },
  preferredStart: { type: Date },
  paymentPreference: { type: String, enum: PAYMENT_METHODS },
  message: { type: String, trim: true },
  interest: { type: String, trim: true }, // legacy field from the first form

  status: { type: String, enum: STATUSES, default: 'pending' },
  membershipRef: { type: String, unique: true, sparse: true },
  startDate: { type: Date },
  endDate: { type: Date, index: true },
  payments: { type: [paymentSchema], default: [] },
  adminNote: { type: String, trim: true },
  closedReason: { type: String, trim: true }, // shown to the client when rejected or cancelled
  // Secret for the client's private membership page (/membership/status/<token>).
  accessToken: { type: String, index: { unique: true, sparse: true } },
}, {
  timestamps: true,
});

premiumRequestSchema.index({ createdAt: -1 });
premiumRequestSchema.index({ email: 1, status: 1 });

premiumRequestSchema.pre('save', function () {
  if (this.isModified('phone')) this.phoneKey = phoneKey(this.phone);
});

const PremiumRequest = mongoose.model('PremiumRequest', premiumRequestSchema);

module.exports = PremiumRequest;
module.exports.PLANS = PLANS;
module.exports.STATUSES = STATUSES;
module.exports.PAYMENT_METHODS = PAYMENT_METHODS;
module.exports.phoneKey = phoneKey;
