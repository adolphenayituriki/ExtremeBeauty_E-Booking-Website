import React, { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { FiX, FiCheckCircle, FiMessageCircle, FiPlus } from 'react-icons/fi';
import { adminFetch } from '../../utils/adminApi';
import { categories } from '../../data/services';
import { useServices } from '../../utils/liveServices';
import { clientName, dayKey, fmtLongDate, holdsTime, localKey, phoneDigits } from './bookingHelpers';

const EMPTY = { date: '', time: '', firstName: '', lastName: '', phone: '', email: '', service: '', message: '' };
const SLOT_MINUTES = 60;
const toMinutes = (hhmm) => { const [h, m] = String(hhmm || '').split(':').map(Number); return h * 60 + m; };

const inputClass = 'w-full rounded-xl border border-black/10 bg-white px-3.5 py-2.5 text-[0.88rem] text-black outline-none focus:border-[#b8956a]';

const Field = ({ label, optional, children }) => (
  <label className="block">
    <span className="block text-[0.72rem] font-semibold text-gray-600 mb-1">{label}{optional && <span className="font-normal text-gray-500"> (optional)</span>}</span>
    {children}
  </label>
);

// Records the booking of a client who called. The free and booked times come from the same
// place as the public booking page, so a time saved here is no longer offered online.
const AddBookingModal = ({ bookings, onClose, onCreated }) => {
  const [form, setForm] = useState(EMPTY);
  const { services } = useServices();
  const [day, setDay] = useState(null); // { date, slots: [{ time, free }] } or { date, error }
  const [reload, setReload] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(null);

  const today = localKey(0);
  const { date } = form;
  const validDate = Boolean(date) && date >= today;
  const set = (key) => (e) => { const { value } = e.target; setForm((prev) => ({ ...prev, [key]: value })); };
  const pickDate = (value) => setForm((prev) => ({ ...prev, date: value, time: '' }));

  // Reloads when the list behind it refreshes too, so a time booked online meanwhile shows as booked.
  useEffect(() => {
    if (!validDate) return undefined;
    let current = true;
    adminFetch(`/api/bookings/availability?date=${date}`)
      .then(({ availableTimes = [], bookedTimes = [] }) => {
        if (!current) return;
        const slots = [
          ...availableTimes.map((time) => ({ time, free: true })),
          ...bookedTimes.map((time) => ({ time, free: false })),
        ].sort((a, b) => a.time.localeCompare(b.time));
        setDay({ date, slots });
        setForm((prev) => (prev.date === date && prev.time && !availableTimes.includes(prev.time) ? { ...prev, time: '' } : prev));
      })
      // Keep the times already on screen if only a background refresh failed.
      .catch((error) => { if (current) setDay((prev) => (prev && prev.date === date && prev.slots ? prev : { date, error: error.message })); });
    return () => { current = false; };
  }, [date, validDate, bookings, reload]);

  const dayBookings = useMemo(
    () => bookings.filter((b) => holdsTime(b) && dayKey(b.date) === date),
    [bookings, date],
  );
  const holderOf = (time) => dayBookings.find((b) => Math.abs(toMinutes(b.time) - toMinutes(time)) < SLOT_MINUTES);

  const shown = day && day.date === date ? day : null;
  const currentHour = new Date().getHours();
  const slots = (shown?.slots || []).map((s) => ({ ...s, passed: date === today && toMinutes(s.time) < currentHour * 60 }));
  const freeCount = slots.filter((s) => s.free && !s.passed).length;

  const submit = async (e) => {
    e.preventDefault();
    if (saving) return;
    if (!validDate) { toast.warning('Choose the date the client wants'); return; }
    if (!form.time) { toast.warning('Choose a free time'); return; }
    if (!form.firstName.trim()) { toast.warning("Enter the client's first name"); return; }
    if (form.phone.replace(/\D/g, '').length < 9) { toast.warning("Enter the client's phone number"); return; }
    if (!form.service) { toast.warning('Choose the service'); return; }
    setSaving(true);
    try {
      const booking = await adminFetch('/api/bookings/manual', { method: 'POST', body: JSON.stringify(form) });
      onCreated(booking);
      setSaved(booking);
    } catch (error) {
      toast.error(error.code === 'SLOT_TAKEN' ? `${form.time} has just been booked by someone else. Choose another time.` : error.message);
      if (error.code === 'SLOT_TAKEN') {
        setForm((prev) => ({ ...prev, time: '' }));
        setReload((n) => n + 1);
      }
    } finally {
      setSaving(false);
    }
  };

  const addAnother = () => { setForm(EMPTY); setDay(null); setSaved(null); };

  const toPay = !saved?.price || saved.premium?.covered ? ''
    : saved.discount?.price ? `${saved.discount.price} (${saved.discount.percent}% off, instead of ${saved.price})` : saved.price;

  const whatsappLink = () => {
    const digits = phoneDigits(saved.phone);
    const text = `Hello ${saved.firstName}, your appointment at Extreme Beauty Lashes & Brows is booked.\n\n`
      + `Service: ${saved.service}\n${toPay ? `Price: ${toPay}\n` : ''}Date: ${fmtLongDate(saved.date)}\nTime: ${saved.time}\nBooking reference: ${saved.bookingRef}\n\n`
      + 'See you soon!';
    return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4" role="dialog" aria-modal="true" aria-label="Add a phone booking">
      {/* A click outside does not close it: the details typed during a call would be lost. */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

      <div className="relative w-full sm:max-w-[560px] bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col animate-fade-in-up">
        <div className="bg-gray-950 text-white px-5 py-3.5 shrink-0 flex items-start justify-between gap-3">
          <div>
            <h3 className="text-[1.2rem] font-cormorant font-semibold leading-tight m-0 text-white">{saved ? 'Booking saved' : 'Add a phone booking'}</h3>
            <p className="text-[0.72rem] text-gray-300 m-0 mt-0.5">{saved ? 'This time is no longer offered on the website.' : 'For a client who called. The time is then closed on the website.'}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="text-gray-400 hover:text-white bg-transparent border-none cursor-pointer p-1"><FiX size={20} /></button>
        </div>

        {saved ? (
          <div className="px-5 py-6 text-center overflow-y-auto">
            <FiCheckCircle size={36} className="text-emerald-600 mx-auto" />
            <p className="text-[1.05rem] font-semibold text-black mt-3 mb-0">{clientName(saved)} · {saved.service}</p>
            <p className="text-[0.9rem] text-gray-600 mt-1 mb-0">{fmtLongDate(saved.date)} at {saved.time}</p>
            {toPay && <p className="text-[0.9rem] text-gray-600 mt-1 mb-0">To pay: <strong className="text-black">{toPay}</strong></p>}
            <p className="text-[0.82rem] text-gray-500 mt-3 mb-5">Reference to give the client: <strong className="text-black">{saved.bookingRef}</strong></p>
            <div className="flex flex-col gap-2">
              <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#25D366] text-white text-[0.82rem] font-semibold no-underline hover:brightness-95">
                <FiMessageCircle size={16} /> Send confirmation on WhatsApp
              </a>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={addAnother} className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-white border border-black/10 text-[0.82rem] font-semibold text-gray-700 cursor-pointer hover:border-[#b8956a]"><FiPlus size={15} /> Add another</button>
                <button type="button" onClick={onClose} className="py-2.5 rounded-xl bg-[#111111] border-none text-[#e3cfae] text-[0.82rem] font-semibold cursor-pointer hover:bg-[#2b2b2b]">Done</button>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="flex flex-col min-h-0">
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
              <div className="flex items-end gap-2 flex-wrap">
                <div className="flex-1 min-w-[170px]">
                  <Field label="Date the client wants">
                    <input type="date" min={today} value={date} onChange={(e) => pickDate(e.target.value)} className={inputClass} />
                  </Field>
                </div>
                {[['Today', today], ['Tomorrow', localKey(1)]].map(([label, key]) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => { if (date !== key) pickDate(key); }}
                    className={`px-3.5 py-2.5 rounded-xl text-[0.8rem] font-semibold border cursor-pointer ${date === key ? 'bg-[#111111] text-[#e3cfae] border-[#111111]' : 'bg-white text-gray-600 border-black/10 hover:border-[#b8956a]'}`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div aria-live="polite">
                {!date && <p className="text-[0.82rem] text-gray-500 m-0">Choose a date to see which times are free and which are booked.</p>}
                {date && !validDate && <p className="text-[0.82rem] text-red-600 m-0">That date has already passed. Choose today or a later day.</p>}
                {validDate && !shown && <p className="text-[0.82rem] text-gray-500 m-0">Checking the times...</p>}
                {validDate && shown?.error && (
                  <p className="text-[0.82rem] text-red-600 m-0">
                    The times could not be loaded. {shown.error}{' '}
                    <button type="button" onClick={() => { setDay(null); setReload((n) => n + 1); }} className="underline bg-transparent border-none p-0 text-red-600 font-semibold cursor-pointer">Try again</button>
                  </p>
                )}
                {validDate && shown?.slots && (
                  <>
                    <p className="text-[0.82rem] text-gray-700 m-0 mb-2">
                      <strong>{fmtLongDate(date)}</strong>: {freeCount ? `${freeCount} free time${freeCount === 1 ? '' : 's'}` : 'no free time left'}
                    </p>
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                      {slots.map(({ time, free, passed }) => {
                        const holder = free ? null : holderOf(time);
                        const on = form.time === time;
                        const open = free && !passed;
                        const note = !free ? (holder ? clientName(holder) : 'Booked') : passed ? 'Passed' : on ? 'Selected' : 'Free';
                        return (
                          <button
                            key={time}
                            type="button"
                            disabled={!open}
                            aria-pressed={on}
                            title={holder ? `Booked: ${clientName(holder)}, ${holder.service} at ${holder.time}` : undefined}
                            onClick={() => setForm((prev) => ({ ...prev, time }))}
                            className={`rounded-xl border px-1.5 py-2 text-center min-w-0 ${
                              on ? 'bg-[#111111] border-[#111111] text-[#e3cfae] cursor-pointer'
                                : open ? 'bg-white border-emerald-300 text-black cursor-pointer hover:border-emerald-600'
                                  : 'bg-gray-100 border-transparent text-gray-500 cursor-not-allowed'
                            }`}
                          >
                            <span className={`block text-[0.9rem] font-bold leading-tight ${!free ? 'line-through' : ''}`}>{time}</span>
                            <span className={`block text-[0.66rem] truncate ${open && !on ? 'text-emerald-700' : ''}`}>{note}</span>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field label="First name"><input value={form.firstName} onChange={set('firstName')} autoComplete="off" className={inputClass} /></Field>
                <Field label="Last name" optional><input value={form.lastName} onChange={set('lastName')} autoComplete="off" className={inputClass} /></Field>
                <Field label="Phone number"><input type="tel" value={form.phone} onChange={set('phone')} autoComplete="off" placeholder="07..." className={inputClass} /></Field>
                <Field label="Service">
                  <select value={form.service} onChange={set('service')} className={inputClass}>
                    <option value="">Choose a service</option>
                    {categories.map((cat) => (
                      <optgroup key={cat.key} label={cat.label}>
                        {services.filter((s) => s.category === cat.key).map((s) => <option key={s.name} value={s.name}>{s.name} · {s.priceFormatted}</option>)}
                      </optgroup>
                    ))}
                  </select>
                </Field>
              </div>
              <Field label="Email, to send the client a confirmation" optional><input type="email" value={form.email} onChange={set('email')} autoComplete="off" className={inputClass} /></Field>
              <Field label="Notes" optional><textarea rows={2} value={form.message} onChange={set('message')} className={`${inputClass} resize-y`} /></Field>
            </div>

            <div className="shrink-0 border-t border-black/5 px-5 py-3 flex items-center justify-between gap-3">
              <p className="text-[0.78rem] text-gray-600 m-0">{validDate && form.time ? <strong className="text-black">{fmtLongDate(date)} at {form.time}</strong> : 'No time chosen yet'}</p>
              <div className="flex gap-2 shrink-0">
                <button type="button" onClick={onClose} className="px-4 py-2.5 rounded-xl bg-white border border-black/10 text-[0.82rem] font-semibold text-gray-600 cursor-pointer">Cancel</button>
                <button type="submit" disabled={saving} className="px-5 py-2.5 rounded-xl bg-[#d4b896] border-none text-[#111111] text-[0.82rem] font-bold cursor-pointer hover:brightness-95 disabled:opacity-60">{saving ? 'Saving...' : 'Save booking'}</button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default AddBookingModal;
