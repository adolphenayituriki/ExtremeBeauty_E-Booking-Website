/* The booking discount as shown before booking. The server decides the real one when the booking is
   saved (backend/utils/pricing.js), and that is what the confirmation, receipt and email show. */

const activePercent = (offer) => {
  const percent = Number(offer.percent);
  return offer.on && percent > 0 && percent <= 90 ? percent : 0;
};

// "RWF 45,000 - 60,000" -> "RWF 40,500 - 54,000"
const discounted = (price, percent) => price.replace(/\d[\d,]*/g, (n) =>
  Math.round((Number(n.replace(/,/g, '')) * (100 - percent)) / 100).toLocaleString('en-US'));

/* The reduced price, or null. A first-booking offer is only announced, because this page cannot
   know whether the client has been before. */
export const offerPrice = (offer, price) => {
  const percent = activePercent(offer);
  return percent && offer.who === 'all' && /\d/.test(price || '') ? discounted(price, percent) : null;
};

export const offerText = (offer) => {
  const percent = activePercent(offer);
  if (!percent) return '';
  return offer.who === 'first' ? `${percent}% off your first booking` : `${percent}% off when you book now`;
};
