const Service = require('../models/Service');
const Content = require('../models/Content');
const Booking = require('../models/Booking');

// The studio's own services. Prices set in the admin (Services & Prices) take precedence.
const SERVICE_PRICES = {
  'Microblading Eyebrows': 'RWF 100,000',
  'Ombré, microshading': 'RWF 100,000',
  'Hybrid / Combination Brows': 'RWF 100,000',
  'Brows Lamination': 'RWF 30,000',
  'Lash Lift': 'RWF 30,000',
  'Classic Set': 'RWF 45,000',
  'Hybrid Set': 'RWF 50,000',
  'Volume Set': 'RWF 55,000',
  'Mega Volume Set': 'RWF 60,000',
  'Wispy Sets': 'RWF 45,000 - 60,000',
  'Lash Removal': 'RWF 5,000',
  'Eyebrows Retouch': 'RWF 60,000',
  'Eyelashes Retouch / Infills': 'RWF 20,000',
  'Training Session': 'On Request',
  'Lipbrush': 'RWF 300,000',
};

// Same treatment, different name in the database (as in frontend/src/utils/liveServices.js).
const DB_NAMES = { 'Ombré, microshading': 'Microshading Eyebrows', 'Lipbrush': 'Lip Blush' };

const AMOUNT = /\d[\d,]*/g;
const toNumber = (text) => Number(text.replace(/,/g, ''));
const fmt = (n) => Number(n).toLocaleString('en-US');

/* The admin has a price and a separate price text, and it is easy to change only the first.
   Same rule as liveServices.js, so the client is charged what the website showed. */
const priceText = (db, base) => {
  const text = db.priceFormatted || '';
  const amounts = (text.match(AMOUNT) || []).map(toNumber);
  const basePrice = base && (base.match(AMOUNT) || []).length === 1 ? toNumber(base.match(AMOUNT)[0]) : null;
  const outdated = amounts.length === 1 && amounts[0] !== db.price && db.price !== basePrice;
  return text && !outdated ? text : `RWF ${fmt(db.price)}`;
};

/* The price of a service as text, or null when the studio does not offer it (unknown or hidden). */
const findServicePrice = async (name) => {
  if (!name) return null;
  const base = SERVICE_PRICES[name];
  const found = await Service.find({ name: { $in: [name, DB_NAMES[name]].filter(Boolean) } }).lean();
  const db = found.find((s) => s.name === name) || found[0];
  if (!db) return base || null;
  return db.active === false ? null : priceText(db, base);
};

// Takes a percentage off every amount in a price: "RWF 45,000 - 60,000" -> "RWF 40,500 - 54,000".
const discounted = (price, percent) => price.replace(AMOUNT, (n) => fmt(Math.round((toNumber(n) * (100 - percent)) / 100)));

/* The booking discount, set in the admin (Site Content > Home Page > Booking discount).
   Defaults must match `bookingOffer` in frontend/src/utils/homeBlocks.js. */
const getBookingOffer = async () => {
  const saved = await Content.findOne({ key: 'home.bookingOffer' }).lean();
  const offer = { on: true, percent: 10, who: 'all', ...((saved && saved.data) || {}) };
  const percent = Number(offer.percent);
  return offer.on && percent > 0 && percent <= 90 ? { percent, who: offer.who } : null;
};

// Has this client booked before (same email, or same phone however it was typed)?
const hasBookedBefore = async ({ email, phone }) => {
  const or = [];
  if (email) or.push({ email: String(email).trim().toLowerCase() });
  const digits = String(phone || '').replace(/\D/g, '').slice(-9);
  if (digits.length === 9) or.push({ phone: new RegExp(`${digits.split('').join('\\D*')}\\D*$`) });
  return or.length > 0 && Boolean(await Booking.exists({ status: { $ne: 'cancelled' }, $or: or }));
};

/* The discount for a new booking: { percent, price } or undefined. None when a membership already
   covers the service, or when its price is given on request. */
const discountFor = async ({ price, email, phone, covered }) => {
  if (covered || !/\d/.test(price)) return undefined;
  const offer = await getBookingOffer();
  if (!offer) return undefined;
  if (offer.who === 'first' && await hasBookedBefore({ email, phone })) return undefined;
  return { percent: offer.percent, price: discounted(price, offer.percent) };
};

module.exports = { SERVICE_PRICES, findServicePrice, discountFor };
