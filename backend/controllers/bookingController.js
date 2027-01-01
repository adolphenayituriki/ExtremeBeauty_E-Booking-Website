const Booking = require('../models/Booking');
const { logChange } = require('../utils/audit');
const { findActiveMembership, LASH_SERVICES } = require('./premiumController');
const { findServicePrice, discountFor } = require('../utils/pricing');
const { sendBookingConfirmation, sendBookingStatusUpdate, sendAdminNewBooking, sendAdminStatusUpdate } = require('../utils/mailer');

// Opening hours: every day 08:00-23:00. For a day with other hours, add its number (0 = Sunday),
// e.g. 0: { open: '08:00', close: '21:00' }.
// Appointments start every hour, on the hour; the last one starts one hour before closing.
// The booking page reads the free times from /availability, so this is the only place to change them.
const OPENING_HOURS = { default: { open: '08:00', close: '23:00' } };
const SLOT_MINUTES = 60;

const toMinutes = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
const toHHMM = (mins) => `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;

// The appointment start times offered on a calendar day ("YYYY-MM-DD" or a stored booking date).
const slotsForDay = (value) => {
  const ymd = typeof value === 'string' ? value.slice(0, 10) : new Date(value).toISOString().slice(0, 10);
  const weekday = new Date(`${ymd}T00:00:00.000Z`).getUTCDay();
  const { open, close } = OPENING_HOURS[weekday] || OPENING_HOURS.default;
  const slots = [];
  for (let t = toMinutes(open); t + SLOT_MINUTES <= toMinutes(close); t += SLOT_MINUTES) slots.push(toHHMM(t));
  return slots;
};

// True when a start time overlaps a booked one. Older bookings made at half past (e.g. 10:30)
// therefore block both hours they touch (10:00 and 11:00).
const isTaken = (slot, taken) => taken.some((t) => Math.abs(toMinutes(t) - toMinutes(slot)) < SLOT_MINUTES);

// A cancelled booking frees its time; every other status keeps it taken.
const ACTIVE_STATUS = { $ne: 'cancelled' };

// Bookings store the date as UTC midnight of the chosen day ("YYYY-MM-DD").
const dayRange = (value) => {
  const ymd = typeof value === 'string' ? value.slice(0, 10) : new Date(value).toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return null;
  const start = new Date(`${ymd}T00:00:00.000Z`);
  if (Number.isNaN(start.getTime())) return null;
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return { $gte: start, $lt: end };
};

// Public: which times are already taken on a day. Returns times only, no client details.
const getAvailability = async (req, res) => {
  try {
    const range = dayRange(req.query.date || '');
    if (!range) {
      return res.status(400).json({ success: false, message: 'A valid date (YYYY-MM-DD) is required.' });
    }
    const slots = slotsForDay(req.query.date);
    const taken = await Booking.distinct('time', { date: range, status: ACTIVE_STATUS });
    const bookedTimes = slots.filter((t) => isTaken(t, taken));
    const availableTimes = slots.filter((t) => !isTaken(t, taken));
    res.json({ success: true, data: { date: req.query.date, bookedTimes, availableTimes } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getBookings = async (req, res) => {
  try {
    const bookings = await Booking.find().sort({ createdAt: -1 });
    res.json({ success: true, data: bookings });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    res.json({ success: true, data: booking });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const trackBooking = async (req, res) => {
  try {
    const ref = (req.params.ref || '').trim().toUpperCase();
    if (!ref) {
      return res.status(400).json({ success: false, message: 'Booking reference is required' });
    }
    const booking = await Booking.findOne({ bookingRef: ref }).select('-trackingPin -createdBy');
    if (!booking) return res.status(404).json({ success: false, message: 'No booking found with this reference.' });
    res.json({ success: true, data: booking });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const trackByPhone = async (req, res) => {
  try {
    const phone = (req.params.phone || '').trim();
    if (!phone) {
      return res.status(400).json({ success: false, message: 'Phone number is required' });
    }
    const bookings = await Booking.find({ phone }).sort({ createdAt: -1 }).select('-trackingPin -createdBy');
    if (!bookings.length) return res.status(404).json({ success: false, message: 'No bookings found for this phone number.' });
    res.json({ success: true, data: bookings });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// "Fri, 18 Dec 2026": the booking's calendar day (stored as UTC midnight).
const formatBookingDay = (date) => (date
  ? new Date(date).toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' })
  : '');

const discountOf = (saved) => (saved.discount && saved.discount.price ? saved.discount : undefined);

const sendClientConfirmation = (saved) => sendBookingConfirmation(saved.email, {
  name: `${saved.firstName || ''} ${saved.lastName || ''}`.trim(),
  service: saved.service || 'Salon service',
  date: formatBookingDay(saved.date),
  time: saved.time || '',
  bookingRef: saved.bookingRef,
  phone: saved.phone || '',
  premiumCovered: Boolean(saved.premium && saved.premium.covered),
  price: saved.price,
  discount: discountOf(saved),
});

// Client confirmation + studio notification, sent in parallel. Never throws.
async function sendBookingEmails(saved) {
  const name = `${saved.firstName || ''} ${saved.lastName || ''}`.trim();
  const date = formatBookingDay(saved.date);
  const isMember = Boolean(saved.premium && saved.premium.membershipRef);

  let daySchedule = [];
  const range = saved.date ? dayRange(saved.date) : null;
  if (range) {
    try {
      const sameDay = await Booking.find({ date: range, status: ACTIVE_STATUS, _id: { $ne: saved._id } })
        .select('time service firstName lastName').lean();
      daySchedule = sameDay
        .map((b) => ({ time: b.time, service: b.service, name: `${b.firstName || ''} ${b.lastName || ''}`.trim() }))
        .sort((a, b) => a.time.localeCompare(b.time));
    } catch (e) {
      console.log(`[Booking] Day schedule lookup failed: ${e.message}`);
    }
  }

  const jobs = [
    sendAdminNewBooking({
      id: saved._id,
      name,
      service: saved.service || 'Salon service',
      date,
      time: saved.time || '',
      bookingRef: saved.bookingRef,
      email: saved.email || '',
      phone: saved.phone || '',
      message: saved.message || '',
      premium: isMember ? saved.premium : undefined,
      price: saved.price,
      discount: discountOf(saved),
      createdAt: saved.createdAt,
      daySchedule,
    }),
  ];
  if (saved.email) jobs.push(sendClientConfirmation(saved));
  const results = await Promise.allSettled(jobs);
  results.forEach((r) => {
    if (r.status === 'rejected') console.log(`[Booking] Email failed for ${saved.bookingRef}: ${r.reason && r.reason.message}`);
    else if (r.value && r.value.delivered === false) console.log(`[Booking] Email not delivered for ${saved.bookingRef}: ${r.value.error || 'not configured'}`);
  });
}

// Why a start time can't be booked: { status, body } to answer with, or null when it is free.
const slotProblem = async (date, time) => {
  const range = date ? dayRange(date) : null;
  if (!range || !time) return null; // the model reports missing fields
  if (!slotsForDay(date).includes(time)) {
    return { status: 400, body: { success: false, message: 'That time is not offered on this day. Please choose one of the available times.' } };
  }
  const taken = await Booking.distinct('time', { date: range, status: ACTIVE_STATUS });
  if (!isTaken(time, taken)) return null;
  return {
    status: 409,
    body: {
      success: false,
      code: 'SLOT_TAKEN',
      message: `Sorry, ${time} on this date has just been booked by someone else. Please choose another time.`,
    },
  };
};

// Saves a new booking with its reference, membership, price and discount. Returns it without the tracking PIN.
const saveNewBooking = async (fields) => {
  const booking = new Booking(fields);
  const price = await findServicePrice(booking.service);
  if (booking.service && !price) throw new Error('This service is not available at the moment. Please choose another one.');
  booking.price = price || undefined;
  booking.bookingRef = 'EB-' + require('crypto').randomBytes(3).toString('hex').toUpperCase();
  booking.status = 'approved';
  try {
    const membership = await findActiveMembership({ email: booking.email, phone: booking.phone }, booking.date || new Date());
    if (membership) {
      booking.premium = {
        membershipRef: membership.membershipRef,
        plan: membership.plan,
        covered: LASH_SERVICES.includes(booking.service),
      };
    }
  } catch (e) {
    console.log(`[Booking] Membership lookup failed: ${e.message}`);
  }
  if (price) {
    booking.discount = await discountFor({
      price,
      email: booking.email,
      phone: booking.phone,
      covered: Boolean(booking.premium && booking.premium.covered),
    });
  }
  const saved = await booking.save();
  const { trackingPin: _pin, ...safe } = saved.toObject();
  return { saved, safe };
};

const createBooking = async (req, res) => {
  try {
    // These are decided by the server, never taken from the request.
    const {
      trackingPin, premium: _premium, status: _status, bookingRef: _ref, source: _source, createdBy: _by,
      price: _price, discount: _discount, ...rest
    } = req.body || {};
    const problem = await slotProblem(rest.date, rest.time);
    if (problem) return res.status(problem.status).json(problem.body);
    const { saved, safe } = await saveNewBooking(rest);

    // Answer the client straight away; the emails go out in the background, both at once,
    // so a slow mail provider never delays the confirmation screen.
    res.status(201).json({ success: true, data: safe });
    sendBookingEmails(saved).catch((e) => console.log(`[Booking] Email dispatch error: ${e.message}`));
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// Today in Kigali (UTC+2 all year), as "YYYY-MM-DD".
const kigaliToday = () => new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString().slice(0, 10);

// Admin: records the booking of a client who called. It takes the time like any online booking,
// so the booking page stops offering it at once.
const createPhoneBooking = async (req, res) => {
  try {
    const text = (key) => String((req.body && req.body[key]) || '').trim();
    const date = text('date');
    const time = text('time');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !dayRange(date) || !time) {
      return res.status(400).json({ success: false, message: 'Choose the date and time of the appointment.' });
    }
    if (date < kigaliToday()) {
      return res.status(400).json({ success: false, message: 'That date has already passed. Choose today or a later day.' });
    }
    const problem = await slotProblem(date, time);
    if (problem) return res.status(problem.status).json(problem.body);

    const { saved, safe } = await saveNewBooking({
      firstName: text('firstName'),
      lastName: text('lastName'),
      phone: text('phone'),
      email: text('email') || undefined,
      service: text('service'),
      message: text('message'),
      date,
      time,
      source: 'phone',
      createdBy: req.admin && req.admin.name,
    });
    res.status(201).json({ success: true, data: safe });

    logChange(req, 'created', 'Booking', saved._id, {
      bookingRef: saved.bookingRef,
      name: `${saved.firstName} ${saved.lastName || ''}`.trim(),
      source: 'phone',
    });
    if (saved.email) {
      sendClientConfirmation(saved).catch((e) => console.log(`[Booking] Email failed for ${saved.bookingRef}: ${e.message}`));
    }
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

const updateBooking = async (req, res) => {
  try {
    // Bringing back a cancelled booking takes its time again: refuse if someone else has it now.
    if (req.body.status && req.body.status !== 'cancelled') {
      const current = await Booking.findById(req.params.id);
      if (current && current.status === 'cancelled' && current.date && current.time) {
        const taken = await Booking.distinct('time', { date: dayRange(current.date), status: ACTIVE_STATUS, _id: { $ne: current._id } });
        if (isTaken(current.time, taken)) {
          return res.status(409).json({
            success: false,
            code: 'SLOT_TAKEN',
            message: `This booking can't be brought back: ${current.time} on ${formatBookingDay(current.date)} now belongs to another client.`,
          });
        }
      }
    }
    const booking = await Booking.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    logChange(req, 'updated', 'Booking', booking._id, {
      bookingRef: booking.bookingRef,
      status: req.body.status,
      name: `${req.body.firstName || ''} ${req.body.lastName || ''}`.trim() || undefined,
    });
    if (req.body.status && booking.email && req.body.status !== 'approved') {
      try {
        await sendBookingStatusUpdate(booking.email, {
          name: `${booking.firstName || ''} ${booking.lastName || ''}`.trim(),
          bookingRef: booking.bookingRef,
          status: req.body.status,
        });
      } catch (e) {
        console.log(`[Booking] Status update email error: ${e.message}`);
      }
    }
    if (req.body.status && req.body.status !== 'approved') {
      try {
        const adminName = `${booking.firstName || ''} ${booking.lastName || ''}`.trim();
        await sendAdminStatusUpdate({
          name: adminName,
          bookingRef: booking.bookingRef,
          status: req.body.status,
          email: booking.email || '',
          phone: booking.phone || '',
        });
      } catch (e) {
        console.log(`[Booking] Admin status notification error: ${e.message}`);
      }
    }
    res.json({ success: true, data: booking });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

const deleteBooking = async (req, res) => {
  try {
    const booking = await Booking.findByIdAndDelete(req.params.id);
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    logChange(req, 'deleted', 'Booking', req.params.id, { bookingRef: booking.bookingRef });
    res.json({ success: true, message: 'Booking deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getAvailability, getBookings, getBooking, trackBooking, trackByPhone, createBooking, createPhoneBooking, updateBooking, deleteBooking };
