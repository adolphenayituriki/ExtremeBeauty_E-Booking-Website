const Booking = require('../models/Booking');
const Contact = require('../models/Contact');
const Service = require('../models/Service');

const getStats = async (req, res) => {
  try {
    // Booking dates are stored as UTC midnight of the calendar day, so "today" is the studio's
    // calendar day (Kigali, UTC+2) expressed as UTC midnight, whatever the server's own timezone.
    const kigaliToday = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const todayStart = new Date(`${kigaliToday}T00:00:00.000Z`);
    const tomorrowStart = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000);
    const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const OPEN = { $in: ['pending', 'approved', 'confirmed'] };

    const [totalBookings, pendingBookings, confirmedBookings, completedBookings, cancelledBookings,
      totalContacts, totalServices, recentBookings, recentContacts,
      bookingsToday, unrepliedContacts, upcomingBookings, newBookings, upcomingCount] = await Promise.all([
      Booking.countDocuments(),
      Booking.countDocuments({ status: 'pending' }),
      Booking.countDocuments({ status: { $in: ['approved', 'confirmed'] } }),
      Booking.countDocuments({ status: 'completed' }),
      Booking.countDocuments({ status: 'cancelled' }),
      Contact.countDocuments(),
      Service.countDocuments(),
      Booking.find().sort({ createdAt: -1 }).limit(8),
      Contact.find().sort({ createdAt: -1 }).limit(6),
      Booking.countDocuments({ date: { $gte: todayStart, $lt: tomorrowStart }, status: OPEN }),
      Contact.countDocuments({ replied: { $ne: true } }),
      // Next appointments by date (not by when they were booked)
      Booking.find({ date: { $gte: todayStart }, status: OPEN }).sort({ date: 1, time: 1 }).limit(8),
      Booking.countDocuments({ createdAt: { $gte: dayAgo } }),
      Booking.countDocuments({ date: { $gte: todayStart }, status: OPEN }),
    ]);

    res.json({
      success: true,
      data: {
        totals: {
          bookings: totalBookings,
          pending: pendingBookings,
          confirmed: confirmedBookings,
          completed: completedBookings,
          cancelled: cancelledBookings,
          contacts: totalContacts,
          services: totalServices,
          today: bookingsToday,
          unreplied: unrepliedContacts,
          newLast24h: newBookings,
          upcoming: upcomingCount,
        },
        upcomingBookings,
        recentBookings,
        recentContacts,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getStats };
