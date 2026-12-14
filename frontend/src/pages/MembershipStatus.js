import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  FiCheck, FiClock, FiPhone, FiMessageCircle, FiCalendar, FiAward, FiAlertCircle, FiMail, FiShield, FiArrowRight, FiXCircle,
} from 'react-icons/fi';
import { SeoNoindex } from '../utils/Seo';
import { useSiteInfo } from '../utils/content';
import { requestJson } from '../utils/adminApi';

const rwf = (n) => `RWF ${Number(n || 0).toLocaleString('en-US')}`;
const day = (d) => (d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
const METHODS = { momo: 'MTN Mobile Money', airtel: 'Airtel Money', cash: 'Cash at the studio', bank: 'Bank transfer', card: 'Card', other: 'Other' };
const PENDING = ['pending', 'contacted', 'awaiting_payment'];

/** "Email me my membership page": used here and on the membership page. */
export const LinkRequestForm = ({ defaultEmail = '', compact = false }) => {
  const [email, setEmail] = useState(defaultEmail);
  const [state, setState] = useState({ sending: false, sent: '', error: '' });

  const submit = async (e) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setState({ sending: false, sent: '', error: 'Enter a valid email address' }); return; }
    setState({ sending: true, sent: '', error: '' });
    try {
      const json = await requestJson('/api/premium/link', { method: 'POST', body: JSON.stringify({ email: email.trim() }) });
      setState({ sending: false, sent: json.message || 'Check your inbox.', error: '' });
    } catch (error) {
      setState({ sending: false, sent: '', error: error.message || 'Could not send the link. Please try again.' });
    }
  };

  if (state.sent) {
    return (
      <p role="status" className={`m-0 flex items-start gap-2 text-[0.82rem] text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl ${compact ? 'p-3' : 'p-4'}`}>
        <FiCheck size={16} className="shrink-0 mt-[2px]" /> {state.sent}
      </p>
    );
  }
  return (
    <form onSubmit={submit} className="flex flex-col sm:flex-row gap-2">
      <label htmlFor="link-email" className="sr-only">Email you applied with</label>
      <input id="link-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="The email you applied with" required
        className="flex-1 min-w-0 px-4 py-2.5 rounded-xl border border-black/10 bg-white text-[0.88rem] text-black outline-none focus:border-gold" />
      <button type="submit" disabled={state.sending} className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-black text-white text-[0.7rem] font-semibold uppercase tracking-[1.5px] rounded-xl border-none cursor-pointer hover:bg-gray-800 disabled:opacity-60">
        <FiMail size={13} /> {state.sending ? 'Sending...' : 'Email me my link'}
      </button>
      {state.error && <p role="alert" className="m-0 sm:basis-full text-[0.78rem] text-rose-600">{state.error}</p>}
    </form>
  );
};

const Row = ({ label, children }) => (
  <div className="min-w-0">
    <dt className="text-[0.6rem] uppercase tracking-[1.4px] text-gray-400 font-semibold">{label}</dt>
    <dd className="m-0 mt-0.5 text-[0.88rem] text-black break-words">{children}</dd>
  </div>
);

// Applied -> Called -> Paid -> Active
const Progress = ({ m }) => {
  const steps = [
    { label: 'Applied', done: true, note: day(m.createdAt) },
    { label: 'We call you', done: m.contacted || m.state === 'awaiting_payment', note: m.contacted ? 'Done' : 'Within 24 h' },
    { label: 'Payment', done: false, note: rwf(m.planPrice) },
    { label: 'Active', done: false, note: 'Starts when paid' },
  ];
  return (
    <ol className="m-0 p-0 list-none grid grid-cols-4 gap-1 mt-5">
      {steps.map((s, i) => (
        <li key={s.label} className="text-center relative">
          {i > 0 && <span className={`absolute top-[13px] right-1/2 w-full h-[2px] ${s.done ? 'bg-gold' : 'bg-black/[0.08]'}`} aria-hidden="true" />}
          <span className={`relative z-10 mx-auto w-7 h-7 rounded-full flex items-center justify-center text-[0.7rem] font-bold ${s.done ? 'bg-black text-gold' : 'bg-white border-2 border-black/10 text-gray-400'}`}>
            {s.done ? <FiCheck size={13} strokeWidth={3} /> : i + 1}
          </span>
          <span className={`block mt-1.5 text-[0.72rem] font-semibold ${s.done ? 'text-black' : 'text-gray-500'}`}>{s.label}</span>
          <span className="block text-[0.66rem] text-gray-400">{s.note}</span>
        </li>
      ))}
    </ol>
  );
};

const MemberCard = ({ m }) => {
  const start = new Date(m.startDate).getTime();
  const end = new Date(m.endDate).getTime();
  const expired = m.state === 'expired';
  const pct = expired ? 100 : Math.min(100, Math.max(0, ((Date.now() - start) / (end - start)) * 100));
  return (
    <div className="rounded-2xl bg-gradient-to-br from-[#111111] to-[#2b2b2b] text-white p-5 md:p-6 relative overflow-hidden">
      <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-gold/10" aria-hidden="true" />
      <div className="flex items-start justify-between gap-3 relative">
        <div>
          <p className="m-0 text-[0.6rem] tracking-[3px] uppercase text-gold font-semibold">{m.plan === 'annual' ? 'Annual VIP Member' : 'Lash Member'}</p>
          <p className="m-0 mt-1.5 text-[1.3rem] font-cormorant font-semibold text-white">{m.name}</p>
        </div>
        <span className="font-mono text-[0.8rem] font-bold text-gold tracking-wider">{m.membershipRef}</span>
      </div>
      <div className="mt-5 flex items-end justify-between gap-3 relative">
        <div>
          <p className="m-0 text-[0.6rem] uppercase tracking-[1.5px] text-white/50">Valid</p>
          <p className="m-0 mt-0.5 text-[0.9rem] text-white">{day(m.startDate)} → <strong>{day(m.endDate)}</strong></p>
        </div>
        <p className={`m-0 text-[0.8rem] font-semibold ${expired ? 'text-white/60' : 'text-gold'}`}>
          {expired ? 'Expired' : `${m.daysLeft} day${m.daysLeft === 1 ? '' : 's'} left`}
        </p>
      </div>
      <div className="mt-2.5 h-1.5 rounded-full bg-white/10 overflow-hidden relative">
        <div className={`h-full rounded-full ${expired ? 'bg-white/30' : 'bg-gradient-to-r from-[#d4b896] to-[#b8956a]'}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
};

const MembershipStatus = () => {
  const { token } = useParams();
  const { site } = useSiteInfo();
  const [m, setM] = useState(null);
  const [loading, setLoading] = useState(Boolean(token));
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) return undefined;
    let alive = true;
    (async () => {
      try {
        const json = await requestJson(`/api/premium/status/${encodeURIComponent(token)}`);
        if (alive) setM(json.data);
      } catch (e) {
        if (alive) setError(e.message || 'This membership link is not valid.');
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [token]);

  const whatsappDigits = String(site.phone2 || site.phone1 || '').replace(/\D/g, '');
  const ref = m ? (m.membershipRef || m.email) : '';
  const whatsappUrl = `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(`Hello Extreme Beauty, about my Lash Membership${ref ? ` (${ref})` : ''}.`)}`;
  const callNumber = String(site.phone1 || site.phone2 || '').replace(/\s/g, '');

  let banner = null;
  if (m) {
    if (PENDING.includes(m.state)) {
      banner = { tone: 'amber', icon: FiClock, title: 'Pending: not paid yet', text: `Your application is received. Your membership starts once your advance payment of ${rwf(m.planPrice)} is confirmed by our team.` };
    } else if (m.state === 'active') {
      banner = { tone: 'green', icon: FiShield, title: 'Active membership', text: 'Book any covered lash service with this email or phone number: we recognise you as a member and give you priority.' };
    } else if (m.state === 'expired') {
      banner = { tone: 'gray', icon: FiCalendar, title: `Expired on ${day(m.endDate)}`, text: 'Renew any time: message us and we will confirm your new period as soon as your payment is received.' };
    } else if (m.state === 'declined') {
      banner = { tone: 'rose', icon: FiXCircle, title: 'Application not accepted', text: m.closedReason ? `Reason: ${m.closedReason}` : 'Please contact us if you have any question.' };
    } else if (m.state === 'cancelled') {
      banner = { tone: 'rose', icon: FiXCircle, title: 'Membership cancelled', text: m.closedReason ? `Reason: ${m.closedReason}` : 'Please contact us if you have any question.' };
    }
  }
  const tones = {
    amber: 'bg-amber-50 border-amber-200 text-amber-900',
    green: 'bg-emerald-50 border-emerald-200 text-emerald-900',
    gray: 'bg-gray-50 border-gray-200 text-gray-800',
    rose: 'bg-rose-50 border-rose-200 text-rose-900',
  };

  return (
    <>
      <SeoNoindex />
      <div className="pt-[104px] pb-24 bg-gray-950 text-white text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(184,149,106,0.2)_0%,transparent_60%)]" />
        <div className="container mx-auto px-5 relative z-10 max-w-[640px]">
          <p className="text-[0.64rem] tracking-[4px] uppercase text-gold mb-2 font-semibold">Lash Membership</p>
          <h1 className="text-[2rem] md:text-[2.5rem] font-cormorant font-semibold text-white leading-tight m-0">
            {m ? `Hello, ${m.name.split(/\s+/)[0]}` : 'Your membership'}
          </h1>
          <p className="text-gray-400 text-[0.82rem] mt-2 mb-0 inline-flex items-center gap-1.5"><FiShield size={13} /> Private page: only people with this link can see it</p>
        </div>
      </div>

      <section className="px-4 pb-14 bg-[#f8f5f1] min-h-[50vh]">
        <div className="max-w-[720px] mx-auto -mt-16 relative z-10 rounded-3xl bg-white border border-black/[0.06] shadow-[0_24px_70px_rgba(40,32,22,0.12)] overflow-hidden">
          {loading ? (
            <div className="py-20 flex justify-center"><div className="w-8 h-8 border-2 border-gray-200 border-t-gold rounded-full animate-spin" role="status" aria-label="Loading" /></div>
          ) : !m ? (
            <div className="p-6 md:p-9">
              {token && (
                <p className="m-0 mb-5 flex items-start gap-2 text-[0.85rem] text-rose-800 bg-rose-50 border border-rose-200 rounded-xl p-3.5">
                  <FiAlertCircle size={16} className="shrink-0 mt-[2px]" /> {error || 'This membership link is not valid.'}
                </p>
              )}
              <h2 className="m-0 text-[1.4rem] font-cormorant font-semibold text-black">Get your membership page</h2>
              <p className="mt-1 mb-4 text-[0.86rem] text-gray-500 leading-relaxed">Enter the email you applied with and we will send you a private link to see your application, membership and receipts.</p>
              <LinkRequestForm />
              <p className="mt-5 mb-0 text-[0.8rem] text-gray-500">Not a member yet? <Link to="/membership" className="text-[#7a5d3b] font-semibold">See the Lash Membership</Link></p>
            </div>
          ) : (
            <div className="p-5 md:p-8 space-y-5">
              {banner && (
                <div className={`rounded-2xl border p-4 flex items-start gap-3 ${tones[banner.tone]}`}>
                  <banner.icon size={20} className="shrink-0 mt-[1px]" />
                  <div>
                    <p className="m-0 font-semibold text-[0.95rem]">{banner.title}</p>
                    <p className="m-0 mt-0.5 text-[0.84rem] opacity-90 leading-relaxed">{banner.text}</p>
                  </div>
                </div>
              )}

              {PENDING.includes(m.state) && <Progress m={m} />}
              {m.startDate && ['active', 'expired'].includes(m.state) && <MemberCard m={m} />}

              {m.state === 'active' && (
                <Link to="/booking" className="flex items-center justify-center gap-2 w-full py-3.5 bg-gold text-white text-[0.74rem] font-semibold uppercase tracking-[2px] rounded-xl no-underline hover:brightness-95">
                  Book a lash appointment <FiArrowRight size={14} />
                </Link>
              )}

              {/* Details */}
              <dl className="m-0 grid grid-cols-2 gap-x-5 gap-y-3.5 rounded-2xl bg-[#faf8f5] border border-black/[0.05] p-4 md:p-5">
                <Row label="Plan">{m.planLabel}</Row>
                <Row label="Price (paid in advance)">{rwf(m.planPrice)}</Row>
                {m.membershipRef && <Row label="Member number"><span className="font-mono font-bold">{m.membershipRef}</span></Row>}
                <Row label="Applied on">{day(m.createdAt)}</Row>
                {PENDING.includes(m.state) && <Row label="Wanted start">{m.preferredStart ? day(m.preferredStart) : 'As soon as paid'}</Row>}
                {PENDING.includes(m.state) && <Row label="Paying by">{METHODS[m.paymentPreference] || '—'}</Row>}
                <Row label="Email">{m.email}</Row>
                <Row label="Phone">{m.phone || '—'}</Row>
              </dl>

              {/* What's included */}
              <div>
                <p className="m-0 text-[0.62rem] uppercase tracking-[1.5px] text-gray-500 font-semibold flex items-center gap-1.5"><FiAward size={12} /> Included</p>
                <p className="m-0 mt-1.5 text-[0.84rem] text-gray-600 leading-relaxed">
                  Unlimited covered lash appointments while active, priority booking and member offers. Covered: {(m.services || []).join(', ')}.
                </p>
              </div>

              {/* Receipts */}
              {m.payments?.length > 0 && (
                <div>
                  <p className="m-0 mb-2 text-[0.62rem] uppercase tracking-[1.5px] text-gray-500 font-semibold">Payment receipts</p>
                  <ul className="m-0 p-0 list-none rounded-2xl border border-black/[0.06] divide-y divide-black/[0.05]">
                    {[...m.payments].reverse().map((p, i) => (
                      <li key={`${p.paidAt}-${i}`} className="px-4 py-3 flex items-start gap-3">
                        <span className="w-7 h-7 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0"><FiCheck size={14} strokeWidth={3} /></span>
                        <div className="flex-1 min-w-0">
                          <p className="m-0 text-[0.88rem] font-semibold text-black">{rwf(p.amount)} <span className="font-normal text-gray-500 text-[0.8rem]">· {p.planLabel}</span></p>
                          <p className="m-0 text-[0.76rem] text-gray-500">
                            Paid {day(p.paidAt)} by {METHODS[p.method] || p.method}{p.reference ? ` · Ref ${p.reference}` : ''}
                          </p>
                          <p className="m-0 text-[0.76rem] text-gray-400">Covers {day(p.periodStart)} → {day(p.periodEnd)}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Help */}
              <div className="pt-4 border-t border-black/[0.06] flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <p className="m-0 flex-1 text-[0.8rem] text-gray-500">Questions about your membership or payment?</p>
                <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#25d366] text-white text-[0.7rem] font-semibold uppercase tracking-[1.5px] rounded-xl no-underline hover:brightness-95">
                  <FiMessageCircle size={14} /> WhatsApp
                </a>
                {callNumber && (
                  <a href={`tel:${callNumber}`} className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white text-gray-700 text-[0.7rem] font-semibold uppercase tracking-[1.5px] rounded-xl border border-gray-200 no-underline hover:border-gold/50">
                    <FiPhone size={14} /> Call
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
};

export default MembershipStatus;
