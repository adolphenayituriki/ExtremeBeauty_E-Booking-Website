const mongoose = require('mongoose');

// Reviews and suggestions sent from the home page.
// A review shows on the website only once the team publishes it; suggestions are never shown.
const feedbackSchema = new mongoose.Schema({
  kind: { type: String, enum: ['review', 'suggestion'], required: true },
  name: { type: String, trim: true, maxlength: 60 },
  // Phone or email, only for the team to reply: never sent to the public site.
  contact: { type: String, trim: true, maxlength: 100 },
  service: { type: String, trim: true, maxlength: 80 },
  rating: { type: Number, min: 1, max: 5 },
  message: { type: String, required: [true, 'Message is required'], trim: true, maxlength: 1000 },
  // new: not handled yet · published: review shown on the website · archived: handled / not shown
  status: { type: String, enum: ['new', 'published', 'archived'], default: 'new' },
  publishedAt: Date,
}, {
  timestamps: true,
});

feedbackSchema.index({ kind: 1, status: 1, publishedAt: -1 });

module.exports = mongoose.model('Feedback', feedbackSchema);
