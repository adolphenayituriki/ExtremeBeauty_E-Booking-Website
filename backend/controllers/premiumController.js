const crypto = require('crypto');
const mongoose = require('mongoose');
const PremiumRequest = require('../models/PremiumRequest');
const { PLANS, PAYMENT_METHODS, phoneKey } = PremiumRequest;
const { logChange } = require('../utils/audit');
const {
  sendPremiumApplicationReceived,
  sendAdminPremiumApplication,
  sendPremiumActivated,
  sendPremiumClosed,
  sendPremiumStatusLink,
} = require('../utils/mailer');

// Lash services a membership covers (names as used by the Booking model).
const LASH_SERVICES = ['Lash Lift', 'Classic Set', 'Hybrid Set', 'Volume Set', 'Mega Volume Set', 'Wispy Sets', 'Lash Removal', 'Eyelashes Retouch / Infills'];

const OPEN_STATUSES = ['pending', 'contacted', 'awaiting_payment', 'approved'];
const ADMIN_SETTABLE = ['pending', 'contacted', 'awaiting_payment', 'declined', 'cancelled'];
const PAYMENT_LABELS = { momo: 'MTN Mobile Money', airtel: 'Airtel Money', cash: 'Cash at the studio', bank: 'Bank transfer', card: 'Card', other: 'Other' };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TOKEN_RE = /^[A-Za-z0-9_-]{16,64}$/;

// ---------- Private member page links ----------
const newToken = () => crypto.randomBytes(18).toString('base64url');
const siteBase = () => (process.env.SITE_URL || 'https://www.extremebeautyrw.com').replace(/\/$/, '');
const statusUrlFor = (token) => `${siteBase()}/membership/status/${token}`;
const ensureToken = async (doc) => {
  if (!doc.accessToken) {
    doc.accessToken = newToken();
    await doc.save();
  }
  return doc.accessToken;
};

// ---------- Dates: membership days follow Kigali time (UTC+2, no daylight saving) ----------
const KGL_OFFSET_MS = 2 * 60 * 60 * 1000;
const kigaliYmd = (date) => {
  const k = new Date(date.getTime() + KGL_OFFSET_MS);
  return [k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate()];
};
const kigaliDayStart = (y, m, d) => new Date(Date.UTC(y, m, d) - KGL_OFFSET_MS);
// "2026-12-14" -> start of that day in Kigali
const parseDay = (value) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ''));
  if (!match) return null;
  return kigaliDayStart(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
};
// A period starting on `start` (a day start) and lasting `months` calendar months.
// Ends at the last millisecond of the day before the same date N months later
// (14 Dec -> 13 Jan; 31 Jan -> 27/28 Feb, clamped to the shorter month).
const periodFor = (start, months) => {
  const [y, m, d] = kigaliYmd(start);
  const lastDay = new Date(Date.UTC(y, m + months + 1, 0)).getUTCDate();
  const endExclusive = kigaliDayStart(y, m + months, Math.min(d, lastDay));
  return { periodStart: kigaliDayStart(y, m, d), periodEnd: new Date(endExclusive.getTime() - 1) };
};
const todayStart = () => {
  const [y, m, d] = kigaliYmd(new Date());
  return kigaliDayStart(y, m, d);
};

// The status the team and the member should see ('expired' and the legacy 'approved' are derived).
const stateOf = (doc, now = new Date()) => {
  if (doc.status === 'active') return doc.endDate && doc.endDate < now ? 'expired' : 'active';
  if (doc.status === 'approved') return 'awaiting_payment';
  return doc.status;
};

const present = (doc) => {
  const obj = doc.toObject ? doc.toObject() : doc;
  const plan = PLANS[obj.plan] || PLANS.monthly;
  const state = stateOf(obj);
  const daysLeft = state === 'active' && obj.endDate
    ? Math.max(0, Math.ceil((new Date(obj.endDate).getTime() - Date.now()) / 86400000))
    : null;
  const { phoneKey: _pk, __v, ...rest } = obj;
  return { ...rest, state, daysLeft, planLabel: plan.label, planPrice: plan.price };
};

const nextMembershipRef = async () => {
  const last = await PremiumRequest.findOne({ membershipRef: /^PM-\d+$/ }).sort({ membershipRef: -1 }).select('membershipRef').lean();
  const n = last ? parseInt(last.membershipRef.slice(3), 10) + 1 : 1;
  return `PM-${String(n).padStart(4, '0')}`;
};

/**
 * The active membership (if any) for a client, matched by email or phone. Used by bookings.
 * `at` is the appointment date: the membership must be valid on that day.
 */
const findActiveMembership = async ({ email, phone }, at = new Date()) => {
  const or = [];
  if (email) or.push({ email: String(email).trim().toLowerCase() });
  const key = phoneKey(phone);
  if (key) or.push({ phoneKey: key });
  if (!or.length) return null;
  return PremiumRequest.findOne({
    status: 'active',
    startDate: { $lte: at },
    endDate: { $gte: at },
    $or: or,
  }).sort({ endDate: -1 });
};

// What the client sees on their private page: never the team's internal note.
const publicView = (doc) => {
  const p = present(doc);
  const closed = ['declined', 'cancelled'].includes(p.state);
  return {
    name: p.name,
    email: p.email,
    phone: p.phone,
    plan: p.plan,
    planLabel: p.planLabel,
    planPrice: p.planPrice,
    state: p.state,
    contacted: p.status === 'contacted',
    daysLeft: p.daysLeft,
    membershipRef: p.membershipRef,
    startDate: p.startDate,
    endDate: p.endDate,
    preferredStart: p.preferredStart,
    paymentPreference: p.paymentPreference,
    createdAt: p.createdAt,
    closedReason: closed ? p.closedReason : undefined,
    services: LASH_SERVICES,
    payments: (p.payments || []).map(({ plan, amount, method, reference, paidAt, periodStart, periodEnd }) => ({
      plan, planLabel: (PLANS[plan] || PLANS.monthly).label, amount, method, reference, paidAt, periodStart, periodEnd,
    })),
  };
};

// ---------- Public ----------

// The client's private membership page.
const getMembershipStatus = async (req, res) => {
  try {
    const token = String(req.params.token || '');
    const doc = TOKEN_RE.test(token) ? await PremiumRequest.findOne({ accessToken: token }) : null;
    if (!doc) return res.status(404).json({ success: false, message: 'This membership link is not valid. Ask us for a new one.' });
    res.json({ success: true, data: publicView(doc) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// "I lost my link": emails the private page link. Same answer whether or not the email exists.
const requestStatusLink = async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!EMAIL_RE.test(email)) return res.status(400).json({ success: false, message: 'Enter a valid email address' });
    const doc = await PremiumRequest.findOne({ email }).sort({ createdAt: -1 });
    if (doc) {
      const token = await ensureToken(doc);
      sendPremiumStatusLink(email, { name: doc.name, url: statusUrlFor(token) }).catch(() => {});
    }
    res.json({ success: true, message: 'If this email has applied, we have just sent it the link to its membership page. Check your inbox and spam folder.' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const TAKEN = {
  member: {
    code: 'ALREADY_MEMBER',
    message: 'This email already has an active membership. To renew or change your plan, please call or WhatsApp us.',
  },
  email: {
    code: 'EMAIL_USED',
    message: 'This email has already applied for a membership. Each email can apply only once. Please call or WhatsApp us if you need help.',
  },
};

/**
 * Why this applicant cannot apply, or null.
 * - An email can apply only once, ever (whatever happened to the earlier application).
 * Messages are generic on purpose: they never reveal someone else's plan or dates.
 */
const findTaken = async ({ email }) => {
  if (email) {
    const byEmail = await PremiumRequest.find({ email: String(email).trim().toLowerCase() }).select('status endDate');
    if (byEmail.some((doc) => stateOf(doc) === 'active')) return TAKEN.member;
    if (byEmail.length) return TAKEN.email;
  }
  return null;
};

// Lets the form warn at the details step, before the visitor reaches the end.
const checkApplicant = async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!EMAIL_RE.test(email)) return res.status(400).json({ success: false, message: 'Enter a valid email address' });
    const taken = await findTaken({ email });
    res.json({ success: true, available: !taken, ...(taken || {}) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const createPremiumRequest = async (req, res) => {
  try {
    const body = req.body || {};
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const phone = String(body.phone || '').trim();
    const plan = PLANS[body.plan] ? body.plan : null;

    if (!plan) return res.status(400).json({ success: false, message: 'Please choose a plan: Monthly or Annual VIP' });
    if (!name) return res.status(400).json({ success: false, message: 'Name is required' });
    if (!EMAIL_RE.test(email)) return res.status(400).json({ success: false, message: 'Enter a valid email address' });
    if (!phoneKey(phone)) return res.status(400).json({ success: false, message: 'Enter a valid phone number so we can call you' });

    let preferredStart;
    if (body.preferredStart) {
      preferredStart = parseDay(body.preferredStart);
      if (!preferredStart) return res.status(400).json({ success: false, message: 'Preferred start date is not valid' });
      if (preferredStart < todayStart()) return res.status(400).json({ success: false, message: 'Preferred start date cannot be in the past' });
    }
    const paymentPreference = PAYMENT_METHODS.includes(body.paymentPreference) ? body.paymentPreference : undefined;

    const taken = await findTaken({ email });
    if (taken) return res.status(409).json({ success: false, ...taken });

    const request = new PremiumRequest({
      name,
      email,
      phone,
      plan,
      preferredStart,
      paymentPreference,
      message: body.message ? String(body.message).trim().slice(0, 2000) : undefined,
      accessToken: newToken(),
    });
    await request.save();

    const planInfo = PLANS[plan];
    // Emails must never block or fail the application.
    Promise.allSettled([
      sendPremiumApplicationReceived(email, { name, planLabel: planInfo.label, price: planInfo.price, statusUrl: statusUrlFor(request.accessToken) }),
      sendAdminPremiumApplication({
        name,
        email,
        phone,
        planLabel: planInfo.label,
        price: planInfo.price,
        preferredStart,
        paymentPreference: paymentPreference ? PAYMENT_LABELS[paymentPreference] : undefined,
        message: request.message,
      }),
    ]).catch(() => {});

    res.status(201).json({
      success: true,
      data: { _id: request._id, name, email, plan, planLabel: planInfo.label, amount: planInfo.price, preferredStart, statusToken: request.accessToken },
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// ---------- Admin ----------

const getPremiumRequests = async (req, res) => {
  try {
    const requests = await PremiumRequest.find().sort({ createdAt: -1 });
    // Older records get their private page link the first time the team opens the list.
    await Promise.all(requests.filter((r) => !r.accessToken).map((r) => ensureToken(r)));
    res.json({ success: true, data: requests.map(present) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const updatePremiumRequest = async (req, res) => {
  try {
    const { status, adminNote, plan, reason } = req.body || {};
    const request = await PremiumRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ success: false, message: 'Membership not found' });

    const changes = {};
    let notifyClosed = false;
    if (status !== undefined) {
      if (!ADMIN_SETTABLE.includes(status)) {
        return res.status(400).json({ success: false, message: 'Invalid status value. Use "Record payment" to activate a membership.' });
      }
      // A paid, running membership can only be cancelled (its payments stay on record).
      if (stateOf(request) === 'active' && status !== 'cancelled') {
        return res.status(400).json({ success: false, message: 'This membership is active and paid. Cancel it first if you need to change its status.' });
      }
      const closing = ['declined', 'cancelled'].includes(status) && request.status !== status;
      if (closing) {
        request.closedReason = reason ? String(reason).trim().slice(0, 500) : undefined;
        if (request.closedReason) changes.reason = request.closedReason;
        notifyClosed = true;
      } else if (!['declined', 'cancelled'].includes(status)) {
        request.closedReason = undefined;
      }
      request.status = status;
      changes.status = status;
    }
    if (plan !== undefined) {
      if (!PLANS[plan]) return res.status(400).json({ success: false, message: 'Invalid plan' });
      request.plan = plan;
      changes.plan = plan;
    }
    if (adminNote !== undefined) {
      request.adminNote = String(adminNote || '').trim();
      changes.adminNote = request.adminNote;
    }
    if (!Object.keys(changes).length) return res.status(400).json({ success: false, message: 'Nothing to update' });

    if (notifyClosed && !request.accessToken) request.accessToken = newToken();
    await request.save();
    if (notifyClosed) {
      // The client is told politely, with the reason if the team gave one.
      sendPremiumClosed(request.email, {
        name: request.name,
        planLabel: (PLANS[request.plan] || PLANS.monthly).label,
        reason: request.closedReason,
        cancelled: request.status === 'cancelled',
        statusUrl: statusUrlFor(request.accessToken),
      }).catch(() => {});
    }
    logChange(req, changes.status ? 'updated status' : 'updated', 'PremiumRequest', request._id, {
      name: request.name,
      email: request.email,
      ...changes,
    });
    res.json({ success: true, data: present(request) });
  } catch (error) {
    if (error instanceof mongoose.Error.CastError) return res.status(404).json({ success: false, message: 'Membership not found' });
    res.status(400).json({ success: false, message: error.message });
  }
};

// Record an advance payment: activates the membership, or extends it when it is still running.
const recordPayment = async (req, res) => {
  try {
    const request = await PremiumRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ success: false, message: 'Membership not found' });
    if (['declined', 'cancelled'].includes(request.status)) {
      return res.status(400).json({ success: false, message: 'Reopen this application before recording a payment' });
    }

    const body = req.body || {};
    const planKey = PLANS[body.plan] ? body.plan : request.plan || 'monthly';
    const plan = PLANS[planKey];
    const amount = body.amount === undefined || body.amount === '' ? plan.price : Number(body.amount);
    if (!Number.isFinite(amount) || amount < 0) return res.status(400).json({ success: false, message: 'Amount must be a positive number' });
    const method = PAYMENT_METHODS.includes(body.method) ? body.method : 'momo';

    const running = stateOf(request) === 'active';
    let start;
    if (running) {
      start = new Date(request.endDate.getTime() + 1); // renewal continues right after the current period
    } else if (body.startDate) {
      start = parseDay(body.startDate);
      if (!start) return res.status(400).json({ success: false, message: 'Start date is not valid' });
    } else {
      start = todayStart();
    }
    const { periodStart, periodEnd } = periodFor(start, plan.months);

    if (!request.membershipRef) {
      for (let attempt = 0; attempt < 5 && !request.membershipRef; attempt += 1) {
        const ref = await nextMembershipRef();
        // eslint-disable-next-line no-await-in-loop
        if (!(await PremiumRequest.exists({ membershipRef: ref }))) request.membershipRef = ref;
      }
    }

    request.payments.push({
      plan: planKey,
      amount,
      method,
      reference: body.reference ? String(body.reference).trim().slice(0, 120) : undefined,
      paidAt: new Date(),
      periodStart,
      periodEnd,
      recordedBy: req.admin?.name || req.admin?.email,
    });
    request.plan = planKey;
    request.status = 'active';
    if (!running) request.startDate = periodStart;
    request.endDate = periodEnd;
    request.closedReason = undefined;
    if (!request.accessToken) request.accessToken = newToken();
    await request.save();

    logChange(req, running ? 'renewed membership' : 'activated membership', 'PremiumRequest', request._id, {
      name: request.name,
      membershipRef: request.membershipRef,
      plan: planKey,
      amount,
      until: periodEnd,
    });

    sendPremiumActivated(request.email, {
      name: request.name,
      planLabel: plan.label,
      membershipRef: request.membershipRef,
      startDate: running ? periodStart : request.startDate,
      endDate: request.endDate,
      amount,
      renewal: running,
      statusUrl: statusUrlFor(request.accessToken),
    }).catch(() => {});

    res.json({ success: true, data: present(request), renewal: running });
  } catch (error) {
    if (error instanceof mongoose.Error.CastError) return res.status(404).json({ success: false, message: 'Membership not found' });
    res.status(400).json({ success: false, message: error.message });
  }
};

// Undo a payment recorded by mistake: the membership dates are rebuilt from the remaining payments.
const deletePayment = async (req, res) => {
  try {
    const request = await PremiumRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ success: false, message: 'Membership not found' });
    const payment = request.payments.id(req.params.paymentId);
    if (!payment) return res.status(404).json({ success: false, message: 'Payment not found' });

    const removed = payment.toObject();
    payment.deleteOne();
    if (request.payments.length) {
      const sorted = [...request.payments].sort((a, b) => a.periodStart - b.periodStart);
      request.startDate = sorted[0].periodStart;
      request.endDate = sorted.reduce((max, p) => (p.periodEnd > max ? p.periodEnd : max), sorted[0].periodEnd);
      if (request.status !== 'cancelled') request.status = 'active';
    } else {
      request.startDate = undefined;
      request.endDate = undefined;
      if (request.status === 'active') request.status = 'pending';
    }
    await request.save();

    logChange(req, 'removed payment', 'PremiumRequest', request._id, {
      name: request.name,
      amount: removed.amount,
      periodStart: removed.periodStart,
    });
    res.json({ success: true, data: present(request) });
  } catch (error) {
    if (error instanceof mongoose.Error.CastError) return res.status(404).json({ success: false, message: 'Not found' });
    res.status(400).json({ success: false, message: error.message });
  }
};

const deletePremiumRequest = async (req, res) => {
  try {
    const request = await PremiumRequest.findByIdAndDelete(req.params.id);
    if (!request) return res.status(404).json({ success: false, message: 'Membership not found' });
    logChange(req, 'deleted', 'PremiumRequest', request._id, {
      name: request.name,
      email: request.email,
      status: request.status,
      payments: request.payments.length,
    });
    res.json({ success: true, message: 'Deleted' });
  } catch (error) {
    if (error instanceof mongoose.Error.CastError) return res.status(404).json({ success: false, message: 'Membership not found' });
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  createPremiumRequest,
  checkApplicant,
  getMembershipStatus,
  requestStatusLink,
  getPremiumRequests,
  updatePremiumRequest,
  recordPayment,
  deletePayment,
  deletePremiumRequest,
  findActiveMembership,
  LASH_SERVICES,
  periodFor,
  parseDay,
};
