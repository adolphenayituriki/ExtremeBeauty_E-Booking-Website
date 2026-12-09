const mongoose = require('mongoose');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');

const loyaltyMemberSchema = new mongoose.Schema({
  membershipId: {
    type: String,
    unique: true,
    trim: true,
    uppercase: true,
  },
  firstName: { type: String, required: [true, 'Name is required'], trim: true },
  lastName: { type: String, trim: true, default: '' },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    trim: true,
    lowercase: true,
    match: [/\S+@\S+\.\S+/, 'Please use a valid email address'],
  },
  phone: { type: String, trim: true, index: true, default: '' },
  password: { type: String, minlength: 6, select: false },
  membershipStatus: { type: String, enum: ['active', 'suspended'], default: 'active' },
  qrCode: { type: String, unique: true, trim: true },
  qrToken: { type: String, unique: true, select: false },
  stamps: { type: Number, default: 0, min: 0, max: 3 },
  freeRewards: { type: Number, default: 0, min: 0 },
  rewardsRedeemed: { type: Number, default: 0, min: 0 },
  visitCount: { type: Number, default: 0 },
  lastVisitAt: { type: Date },
  agreedToTerms: { type: Boolean, default: false },
  agreedToTermsAt: { type: Date },
}, { timestamps: true });

loyaltyMemberSchema.pre('save', async function (next) {
  if (!this.membershipId) {
    const count = await this.constructor.countDocuments();
    this.membershipId = `EBR-${String(count + 1).padStart(4, '0')}`;
  }
  if (!this.qrToken) this.qrToken = crypto.randomBytes(16).toString('hex');
  if (!this.qrCode) this.qrCode = this.qrToken;
  next();
});

loyaltyMemberSchema.pre('save', async function (next) {
  if (!this.isModified('password') || !this.password) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

loyaltyMemberSchema.methods.matchPassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

loyaltyMemberSchema.methods.getFullName = function () {
  return `${this.firstName} ${this.lastName}`.trim();
};

loyaltyMemberSchema.methods.getQRCodeData = function () {
  return { membershipId: this.membershipId, token: this.qrToken };
};

module.exports = mongoose.model('LoyaltyMember', loyaltyMemberSchema);
