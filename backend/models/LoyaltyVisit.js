const mongoose = require('mongoose');

const loyaltyVisitSchema = new mongoose.Schema({
  member: { type: mongoose.Schema.Types.ObjectId, ref: 'LoyaltyMember', required: true, index: true },
  service: { type: String, required: true, trim: true },
  note: { type: String, trim: true },
  visitedAt: { type: Date, default: Date.now },
  recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
  recordedByName: { type: String, trim: true },
  rewardEarned: { type: Boolean, default: false },
  // 'visit' = paid service (+1 stamp); 'redemption' = free service used (no stamp)
  kind: { type: String, enum: ['visit', 'redemption'], default: 'visit' },
}, { timestamps: true });

loyaltyVisitSchema.index({ member: 1, visitedAt: -1 });

module.exports = mongoose.model('LoyaltyVisit', loyaltyVisitSchema);
