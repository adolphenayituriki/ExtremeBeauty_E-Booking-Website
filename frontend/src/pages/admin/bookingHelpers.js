// Booking dates are stored as UTC midnight of the calendar day: compare by "YYYY-MM-DD".
export const dayKey = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');
export const localKey = (offsetDays = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
export const fmtDay = (d, opts) => (d ? new Date(d).toLocaleDateString('en-GB', { ...opts, timeZone: 'UTC' }) : '');
export const fmtLongDate = (d) => fmtDay(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
export const fmtRowDate = (d) => fmtDay(d, { weekday: 'short', day: 'numeric', month: 'short' });

export const clientName = (b) => `${b.firstName || ''} ${b.lastName || ''}`.trim();
export const sortByAppointment = (a, b) => (dayKey(a.date) + (a.time || '')).localeCompare(dayKey(b.date) + (b.time || ''));

// Same rule as the server: every booking that is not cancelled keeps its time.
export const holdsTime = (b) => b.status !== 'cancelled';

// Digits with Rwanda's 250 code for wa.me / tel: links.
export const phoneDigits = (phone) => {
  let d = String(phone || '').replace(/\D/g, '');
  if (d.startsWith('0')) d = `250${d.slice(1)}`;
  else if (d.length === 9 && d.startsWith('7')) d = `250${d}`;
  return d;
};
