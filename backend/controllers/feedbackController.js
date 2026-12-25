const Feedback = require('../models/Feedback');
const Booking = require('../models/Booking');
const { logChange } = require('../utils/audit');
const { sendAdminFeedback } = require('../utils/mailer');

const SERVICES = Booking.schema.path('service').enumValues;
const PUBLIC_LIMIT = 12;

const line = (value, max) => String(value == null ? '' : value).replace(/\s+/g, ' ').trim().slice(0, max);
const text = (value, max) => String(value == null ? '' : value).replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, max);

// "Marie Uwase" -> "Marie U.": the website never shows a full name.
const publicName = (name) => {
  const parts = line(name, 60).split(' ').filter(Boolean);
  if (!parts.length) return 'Client';
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
};

const toPublic = (f) => ({
  id: f._id,
  name: publicName(f.name),
  service: f.service || '',
  rating: f.rating,
  message: f.message,
  date: f.publishedAt || f.createdAt,
});

// Public: send a review or a suggestion.
const submitFeedback = async (req, res) => {
  try {
    const body = req.body || {};
    // Hidden field that people never fill in: answer as if saved, keep nothing.
    if (line(body.website, 200)) return res.status(201).json({ success: true });

    const kind = body.kind === 'review' ? 'review' : body.kind === 'suggestion' ? 'suggestion' : null;
    if (!kind) return res.status(400).json({ success: false, message: 'Choose a review or a suggestion.' });

    const name = line(body.name, 60);
    const message = text(body.message, 1000);
    const service = SERVICES.includes(body.service) ? body.service : undefined;
    const fields = { kind, name: name || undefined, message, service };

    if (kind === 'review') {
      const rating = Number(body.rating);
      if (name.length < 2) return res.status(400).json({ success: false, message: 'Please enter your name.' });
      if (!Number.isInteger(rating) || rating < 1 || rating > 5) return res.status(400).json({ success: false, message: 'Please choose from 1 to 5 stars.' });
      if (message.length < 10) return res.status(400).json({ success: false, message: 'Please write a few words about your visit (at least 10 characters).' });
      if (body.consent !== true) return res.status(400).json({ success: false, message: 'Please agree to your first name and review being shown on the website.' });
      fields.rating = rating;
    } else {
      if (message.length < 5) return res.status(400).json({ success: false, message: 'Please write your suggestion.' });
      fields.contact = line(body.contact, 100) || undefined;
    }

    const saved = await Feedback.create(fields);
    res.status(201).json({ success: true });
    sendAdminFeedback(saved.toObject())
      .then((r) => { if (r && r.delivered === false) console.log(`[Feedback] Admin email not delivered: ${r.error || 'not configured'}`); })
      .catch((e) => console.log(`[Feedback] Admin email error: ${e.message}`));
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// Public: the published reviews (first name + initial only), newest first, with the overall rating.
const getPublicReviews = async (req, res) => {
  try {
    const published = { kind: 'review', status: 'published' };
    const [latest, summary] = await Promise.all([
      Feedback.find(published).sort({ publishedAt: -1, createdAt: -1 }).limit(PUBLIC_LIMIT).select('name service rating message publishedAt createdAt').lean(),
      Feedback.aggregate([{ $match: published }, { $group: { _id: null, total: { $sum: 1 }, average: { $avg: '$rating' } } }]),
    ]);
    const { total = 0, average = 0 } = summary[0] || {};
    res.json({ success: true, data: { reviews: latest.map(toPublic), total, average: Math.round(average * 10) / 10 } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Admin: everything, newest first.
const getFeedback = async (req, res) => {
  try {
    const items = await Feedback.find().sort({ createdAt: -1 }).limit(1000);
    res.json({ success: true, data: items });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Admin: publish, archive or reopen. Only reviews can be published.
const updateFeedback = async (req, res) => {
  try {
    const { status } = req.body || {};
    if (!['new', 'published', 'archived'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Unknown status.' });
    }
    const item = await Feedback.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Not found' });
    if (status === 'published' && item.kind !== 'review') {
      return res.status(400).json({ success: false, message: 'Only reviews can be shown on the website.' });
    }
    item.status = status;
    if (status === 'published' && !item.publishedAt) item.publishedAt = new Date();
    await item.save();
    logChange(req, status === 'published' ? 'published' : 'updated', item.kind === 'review' ? 'Review' : 'Suggestion', item._id, { status, name: item.name });
    res.json({ success: true, data: item });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

const deleteFeedback = async (req, res) => {
  try {
    const item = await Feedback.findByIdAndDelete(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Not found' });
    logChange(req, 'deleted', item.kind === 'review' ? 'Review' : 'Suggestion', req.params.id, { name: item.name });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { submitFeedback, getPublicReviews, getFeedback, updateFeedback, deleteFeedback, publicName };
