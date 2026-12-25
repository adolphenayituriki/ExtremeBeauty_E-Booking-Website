const Booking = require('../models/Booking');
const Contact = require('../models/Contact');
const PremiumRequest = require('../models/PremiumRequest');
const Feedback = require('../models/Feedback');

const PLAN_LABELS = { monthly: 'Monthly', annual: 'Annual VIP' };

const getNotifications = async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit, 10) || 8, 50);
    const [bookings, contacts, applications, feedback] = await Promise.all([
      Booking.find().sort({ createdAt: -1 }).limit(limit),
      Contact.find().sort({ createdAt: -1 }).limit(limit),
      PremiumRequest.find().sort({ createdAt: -1 }).limit(limit).select('name plan createdAt'),
      Feedback.find().sort({ createdAt: -1 }).limit(limit).select('kind name rating createdAt'),
    ]);

    const recent = [
      ...bookings.map((b) => ({
        kind: 'booking',
        id: b._id,
        title: `${b.firstName || ''} ${b.lastName || ''}`.trim() || 'New booking',
        // "Volume Set · Fri 18 Dec, 10:00" so the bell shows what and when at a glance.
        subtitle: [
          b.service || b.bookingRef || '',
          b.date ? `${new Date(b.date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })}${b.time ? `, ${b.time}` : ''}` : '',
        ].filter(Boolean).join(' · '),
        status: b.status,
        createdAt: b.createdAt,
      })),
      ...contacts.map((c) => ({
        kind: 'message',
        id: c._id,
        title: c.name || 'New message',
        subtitle: c.subject || '',
        createdAt: c.createdAt,
      })),
      ...applications.map((p) => ({
        kind: 'premium',
        id: p._id,
        title: p.name || 'New application',
        subtitle: `${PLAN_LABELS[p.plan] || 'Lash'} membership`,
        createdAt: p.createdAt,
      })),
      ...feedback.map((f) => ({
        kind: 'feedback',
        id: f._id,
        title: f.name || 'Anonymous',
        subtitle: f.kind === 'review' ? `Review · ${f.rating} star${f.rating === 1 ? '' : 's'}` : 'Suggestion',
        createdAt: f.createdAt,
      })),
    ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.json({
      success: true,
      data: {
        recent: recent.slice(0, limit),
        totalBookings: await Booking.countDocuments(),
        totalContacts: await Contact.countDocuments(),
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getNotifications };
