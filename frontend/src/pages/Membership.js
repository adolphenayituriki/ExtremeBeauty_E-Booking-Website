import React, { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
  FiCheck, FiArrowRight, FiArrowLeft, FiCheckCircle, FiZap, FiCalendar, FiCreditCard, FiTag,
  FiChevronDown, FiMessageCircle, FiGift, FiAlertCircle,
} from 'react-icons/fi';
import Seo, { SeoJsonLd } from '../utils/Seo';
import { SITE_URL } from '../utils/seoData';
import { useSiteInfo } from '../utils/content';
import { requestJson } from '../utils/adminApi';
import { LinkRequestForm } from './MembershipStatus';

// Keep prices in sync with backend/models/PremiumRequest.js (PLANS).
const PLANS = {
  monthly: {
    key: 'monthly',
    name: 'Monthly',
    title: 'Monthly Membership',
    price: 100000,
    period: 'month',
    validity: '1 month',
    perks: ['Unlimited lash appointments for 1 month', 'Priority booking', 'Renew month by month'],
  },
  annual: {
    key: 'annual',
    name: 'Annual VIP',
    title: 'Annual VIP Membership',
    price: 1000000,
    period: 'year',
    validity: '12 months',
    perks: ['Unlimited lash appointments for 12 months', 'VIP priority, even on busy days', 'Birthday treat · price locked for a year'],
  },
};
const SAVING = PLANS.monthly.price * 12 - PLANS.annual.price; // 200,000
const rwf = (n) => `RWF ${Number(n).toLocaleString('en-US')}`;

const INCLUDED = [
  { icon: <FiZap size={15} />, text: 'Unlimited lash visits' },
  { icon: <FiCalendar size={15} />, text: 'Priority booking' },
  { icon: <FiCreditCard size={15} />, text: 'Nothing to pay at visits' },
  { icon: <FiTag size={15} />, text: 'Member offers on other services' },
];
const COVERED = 'Classic, Hybrid, Volume, Mega Volume and Wispy sets, Lash Lift and Lash Removal';

const PAYMENT_OPTIONS = [
  { value: 'momo', label: 'MTN Mobile Money' },
  { value: 'airtel', label: 'Airtel Money' },
  { value: 'bank', label: 'Bank transfer' },
  { value: 'cash', label: 'Cash at the studio' },
];

const STEPS = ['Plan', 'Your details', 'Confirm'];

const FAQS = [
  { q: 'What does “unlimited” mean?', a: 'Book any covered lash service as often as you need while your membership is active. To keep the best slots fair for every member, you hold one upcoming lash appointment at a time.' },
  { q: 'Which services are included?', a: `Lash services only: ${COVERED}. Brows, lips and other services are charged as usual, with member offers and priority booking.` },
  { q: 'When does it start and how do I pay?', a: 'It is paid in full in advance by Mobile Money, bank transfer or cash at the studio. It starts the day your payment is confirmed (or the date you choose) and runs 1 month or 12 months.' },
  { q: 'How do I book as a member?', a: 'Book online with the same email or phone you joined with. We recognise you automatically, give you priority and mark the visit as covered.' },
  { q: 'Can I share or renew it?', a: 'It is personal and cannot be shared. Renew any time: if you renew before it ends, the new period starts the day after, so you never lose a day.' },
];

const EMPTY = { name: '', phone: '', email: '', preferredStart: '', paymentPreference: 'momo', message: '' };
const todayIso = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
const fmtDay = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

// ---------------------------------------------------------------------------

const BLOCKED_TITLES = {
  ALREADY_MEMBER: 'This email already has a membership',
  EMAIL_USED: 'This email has already applied',
  LIMIT: 'Please try again later',
};

// Shown when the email/phone cannot apply (each email can apply only once).
const BlockedAlert = ({ blocked, whatsappUrl, onChangeDetails, email }) => (
  <div role="alert" className="mt-5 rounded-2xl border border-rose-200 bg-rose-50/70 p-5 flex items-start gap-3">
    <span className="w-9 h-9 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shrink-0"><FiAlertCircle size={18} /></span>
    <div className="flex-1 min-w-0">
      <p className="text-[0.95rem] font-semibold text-black m-0">{BLOCKED_TITLES[blocked.code] || 'This email has already applied'}</p>
      <p className="text-[0.84rem] text-gray-600 leading-relaxed mt-1 mb-4">{blocked.message}</p>
      {blocked.code !== 'LIMIT' && (
        <div className="mb-4 rounded-xl bg-white border border-black/[0.06] p-3.5">
          <p className="m-0 mb-2.5 text-[0.8rem] text-gray-700">Is it your email? Get the private link to your membership page:</p>
          <LinkRequestForm defaultEmail={email} compact />
        </div>
      )}
      <div className="flex flex-col sm:flex-row gap-2">
        <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#25d366] text-white text-[0.7rem] font-semibold uppercase tracking-[1.5px] rounded-xl no-underline hover:brightness-95">
          <FiMessageCircle size={14} /> WhatsApp us
        </a>
        {onChangeDetails && (
          <button type="button" onClick={onChangeDetails} className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-white text-gray-700 text-[0.7rem] font-semibold uppercase tracking-[1.5px] rounded-xl border border-gray-200 cursor-pointer hover:border-gold/50">
            <FiArrowLeft size={14} /> Use another email
          </button>
        )}
      </div>
    </div>
  </div>
);

const Membership = () => {
  const { site } = useSiteInfo();
  const [step, setStep] = useState(0);
  const [plan, setPlan] = useState('annual');
  const [form, setForm] = useState(EMPTY);
  const [agree, setAgree] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(null);
  const [blocked, setBlocked] = useState(null); // { code, message } when this email/phone already applied or is a member
  const [openFaq, setOpenFaq] = useState(-1);
  const cardRef = useRef(null);

  const selected = PLANS[plan];
  const whatsappDigits = String(site.phone2 || site.phone1 || '').replace(/\D/g, '');
  const whatsappUrl = `https://wa.me/${whatsappDigits}?text=${encodeURIComponent('Hello Extreme Beauty, I have a question about the Lash Membership.')}`;
  const paymentLabel = PAYMENT_OPTIONS.find((o) => o.value === form.paymentPreference)?.label;

  const goTo = (n) => {
    setStep(n);
    const top = cardRef.current?.getBoundingClientRect().top;
    if (top !== undefined && top < 80) window.scrollTo({ top: window.scrollY + top - 100, behavior: 'smooth' });
  };

  const onChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (blocked && e.target.name === 'email') setBlocked(null);
  };
  const [checking, setChecking] = useState(false);

  // Step 2 -> 3: make sure this email (and phone) has not applied before.
  const toReview = async (e) => {
    e.preventDefault();
    if (!detailsValid()) return;
    setChecking(true);
    try {
      const json = await requestJson('/api/premium/check', {
        method: 'POST',
        body: JSON.stringify({ email: form.email.trim() }),
      });
      if (json.available === false) { setBlocked({ code: json.code, message: json.message }); return; }
      setBlocked(null);
      goTo(2);
    } catch (error) {
      if (error.status === 429) { setBlocked({ code: 'LIMIT', message: error.message }); return; }
      goTo(2); // if the check itself fails, the final submit still enforces the rule
    } finally {
      setChecking(false);
    }
  };

  const detailsValid = () => {
    if (!form.name.trim()) { toast.warning('Please enter your full name'); return false; }
    if (form.phone.replace(/\D/g, '').length < 9) { toast.warning('Please enter a phone number we can call'); return false; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) { toast.warning('Please enter a valid email'); return false; }
    return true;
  };

  const submit = async () => {
    if (!agree) { toast.warning('Please tick the box to confirm'); return; }
    setSubmitting(true);
    try {
      const json = await requestJson('/api/premium', {
        method: 'POST',
        body: JSON.stringify({
          plan,
          name: form.name.trim(),
          phone: form.phone.trim(),
          email: form.email.trim(),
          preferredStart: form.preferredStart || undefined,
          paymentPreference: form.paymentPreference,
          message: form.message.trim() || undefined,
        }),
      });
      setDone(json.data);
    } catch (error) {
      if (error.status === 409) setBlocked({ code: error.code, message: error.message });
      else toast.error(error.message || 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const jsonLd = useMemo(() => ({
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: 'Extreme Beauty Lash Membership',
    description: 'Unlimited lash appointments with priority booking in Kigali. Monthly RWF 100,000 or Annual VIP RWF 1,000,000, paid in advance.',
    brand: { '@type': 'Brand', name: 'Extreme Beauty Lashes & Brows' },
    url: `${SITE_URL}/membership`,
    offers: Object.values(PLANS).map((p) => ({
      '@type': 'Offer', name: p.title, price: String(p.price), priceCurrency: 'RWF', availability: 'https://schema.org/InStock', url: `${SITE_URL}/membership`,
    })),
  }), []);
  const faqLd = useMemo(() => ({
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQS.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  }), []);

  const input = 'w-full px-4 py-3 bg-gray-50 border border-gray-200 text-[0.86rem] text-black outline-none rounded-xl placeholder:text-gray-400 transition-all duration-200 focus:bg-white focus:border-gold focus:ring-2 focus:ring-gold/20';
  const label = 'block text-[0.66rem] font-semibold uppercase tracking-[1.5px] text-gray-500 mb-1.5';
  const primaryBtn = 'group/btn inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-black text-white text-[0.72rem] font-semibold uppercase tracking-[2px] rounded-xl border-none cursor-pointer transition-all duration-300 hover:bg-gold hover:text-black disabled:opacity-50 disabled:cursor-not-allowed';
  const backBtn = 'inline-flex items-center gap-2 px-4 py-3.5 bg-transparent text-gray-500 text-[0.72rem] font-semibold uppercase tracking-[1.5px] rounded-xl border-none cursor-pointer hover:text-black';

  return (
    <>
      <Seo
        title="Lash Membership: Unlimited Lashes from RWF 100,000 | Extreme Beauty Kigali"
        description="Unlimited lash appointments with priority booking at Extreme Beauty Lashes & Brows, Kigali. Monthly RWF 100,000 or Annual VIP RWF 1,000,000 and save RWF 200,000. Paid in advance."
        path="/membership"
      />
      <SeoJsonLd id="membership-page" data={jsonLd} />
      <SeoJsonLd id="membership-faq" data={faqLd} />

      {/* Header */}
      <div className="pt-[112px] pb-28 bg-gray-950 text-white text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(184,149,106,0.2)_0%,transparent_60%)]" />
        <div className="container mx-auto px-5 relative z-10 max-w-[680px]">
          <p className="text-[0.66rem] tracking-[4px] uppercase text-gold mb-3 font-semibold">Extreme Beauty</p>
          <h1 className="text-[2.3rem] md:text-[3rem] font-cormorant font-semibold text-white leading-tight mb-3">Lash Membership</h1>
          <p className="text-gray-300 text-[0.92rem] leading-relaxed">
            Unlimited lash appointments and priority booking. Pay once in advance, monthly or yearly.
          </p>
        </div>
      </div>

      {/* Steps card */}
      <section className="px-4 pb-14 bg-[#f8f5f1] min-h-[60vh]">
        <div ref={cardRef} className="max-w-[880px] mx-auto -mt-20 relative z-10 rounded-3xl bg-white border border-black/[0.06] shadow-[0_24px_70px_rgba(40,32,22,0.12)] overflow-hidden">
          {done ? (
            <div className="p-7 md:p-10 text-center">
              <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-4"><FiCheckCircle size={28} /></div>
              <h2 className="text-[1.7rem] font-cormorant font-semibold mb-2">Thank you, {done.name.split(/\s+/)[0]}!</h2>
              <p className="text-gray-500 text-[0.9rem] leading-relaxed max-w-[460px] mx-auto">
                We received your application for the <strong className="text-black">{done.planLabel}</strong>. We will call you on{' '}
                <strong className="text-black">{form.phone}</strong> within 24 hours to arrange your payment of{' '}
                <strong className="text-black">{rwf(done.amount)}</strong>. Until then your application is <strong className="text-black">pending</strong>; your membership starts once it is paid.
              </p>
              <p className="text-gray-400 text-[0.8rem] mt-3 mb-0">We also sent the details and your private membership page link to <strong className="text-gray-600">{done.email}</strong>.</p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mt-7">
                {done.statusToken && (
                  <Link to={`/membership/status/${done.statusToken}`} className="inline-flex items-center gap-2 px-6 py-3 bg-black text-white text-[0.72rem] font-semibold uppercase tracking-[2px] rounded-xl no-underline hover:bg-gray-800">
                    My membership page <FiArrowRight size={14} />
                  </Link>
                )}
                <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-6 py-3 bg-[#25d366] text-white text-[0.72rem] font-semibold uppercase tracking-[2px] rounded-xl no-underline hover:brightness-95">
                  <FiMessageCircle size={14} /> WhatsApp us
                </a>
                <Link to="/services" className="inline-flex items-center gap-2 px-6 py-3 text-gray-700 text-[0.72rem] font-semibold uppercase tracking-[2px] rounded-xl border border-gray-200 no-underline hover:border-gold/50">
                  See lash styles
                </Link>
              </div>
            </div>
          ) : (
            <>
              {/* Progress */}
              <ol className="flex items-center gap-2 px-5 md:px-8 py-4 border-b border-black/[0.06] bg-[#faf8f5] list-none m-0" aria-label="Application steps">
                {STEPS.map((name, i) => {
                  const state = i < step ? 'done' : i === step ? 'current' : 'todo';
                  return (
                    <li key={name} className="flex items-center gap-2 flex-1 min-w-0" aria-current={state === 'current' ? 'step' : undefined}>
                      <span className={`w-7 h-7 rounded-full flex items-center justify-center text-[0.72rem] font-bold shrink-0 ${state === 'todo' ? 'bg-white border border-gray-200 text-gray-400' : 'bg-black text-gold'}`}>
                        {state === 'done' ? <FiCheck size={13} strokeWidth={3} /> : i + 1}
                      </span>
                      <span className={`text-[0.72rem] font-semibold truncate ${state === 'todo' ? 'text-gray-400' : 'text-black'}`}>{name}</span>
                      {i < STEPS.length - 1 && <span className={`flex-1 h-px min-w-[12px] ${i < step ? 'bg-gold' : 'bg-gray-200'}`} />}
                    </li>
                  );
                })}
              </ol>

              <div className="p-5 md:p-8">
                {/* Step 1: plan */}
                {step === 0 && (
                  <div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4" role="radiogroup" aria-label="Choose a plan">
                      {Object.values(PLANS).map((p) => {
                        const on = plan === p.key;
                        const vip = p.key === 'annual';
                        return (
                          <button
                            key={p.key}
                            type="button"
                            role="radio"
                            aria-checked={on}
                            onClick={() => setPlan(p.key)}
                            className={`relative text-left rounded-2xl p-5 border-2 cursor-pointer transition-all duration-200 ${vip ? 'bg-gray-950 text-white' : 'bg-white text-black'} ${on ? 'border-gold shadow-[0_10px_30px_rgba(184,149,106,0.25)]' : vip ? 'border-gray-950 hover:border-gold/60' : 'border-gray-200 hover:border-gold/50'}`}
                          >
                            <span className={`absolute top-4 right-4 w-5 h-5 rounded-full border-2 flex items-center justify-center ${on ? 'border-gold bg-gold text-black' : vip ? 'border-white/30' : 'border-gray-300'}`}>
                              {on && <FiCheck size={11} strokeWidth={3} />}
                            </span>
                            <span className={`block text-[0.64rem] uppercase tracking-[2px] font-semibold ${vip ? 'text-gold' : 'text-[#8b6b45]'}`}>{p.name}</span>
                            <span className={`block font-cormorant text-[2.1rem] font-bold leading-none mt-2 ${vip ? 'text-white' : 'text-black'}`}>{rwf(p.price)}</span>
                            <span className={`block text-[0.76rem] mt-1 ${vip ? 'text-gray-400' : 'text-gray-500'}`}>
                              per {p.period}
                              {vip && <> · <span className="text-gold font-semibold">save {rwf(SAVING)}</span></>}
                            </span>
                            <ul className="mt-4 space-y-1.5 list-none p-0 m-0">
                              {p.perks.map((perk) => (
                                <li key={perk} className={`flex items-start gap-2 text-[0.8rem] ${vip ? 'text-gray-300' : 'text-gray-600'}`}>
                                  <FiCheck size={13} strokeWidth={3} className="text-gold mt-[3px] shrink-0" /> {perk}
                                </li>
                              ))}
                            </ul>
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 justify-center">
                      {INCLUDED.map((item) => (
                        <span key={item.text} className="inline-flex items-center gap-1.5 text-[0.76rem] text-gray-600">
                          <span className="text-gold">{item.icon}</span> {item.text}
                        </span>
                      ))}
                    </div>
                    <p className="text-center text-[0.72rem] text-gray-400 mt-2">Lash services only: {COVERED}.</p>

                    <div className="mt-6 flex justify-end">
                      <button type="button" onClick={() => goTo(1)} className={`${primaryBtn} w-full sm:w-auto`}>
                        Continue with {selected.name} <FiArrowRight size={14} className="transition-transform duration-300 group-hover/btn:translate-x-0.5" />
                      </button>
                    </div>
                  </div>
                )}

                {/* Step 2: details */}
                {step === 1 && (
                  <form onSubmit={toReview} noValidate>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="m-name" className={label}>Full name *</label>
                        <input id="m-name" name="name" autoComplete="name" value={form.name} onChange={onChange} placeholder="Your full name" className={input} autoFocus />
                      </div>
                      <div>
                        <label htmlFor="m-phone" className={label}>Phone *</label>
                        <input id="m-phone" name="phone" type="tel" autoComplete="tel" value={form.phone} onChange={onChange} placeholder="+250 7XX XXX XXX" className={input} />
                      </div>
                      <div className="sm:col-span-2">
                        <label htmlFor="m-email" className={label}>Email *</label>
                        <input id="m-email" name="email" type="email" autoComplete="email" value={form.email} onChange={onChange} placeholder="your@email.com" className={input} />
                        <p className="text-[0.7rem] text-gray-400 mt-1">Use the email you book with, so we recognise you as a member.</p>
                      </div>
                      <div>
                        <label htmlFor="m-start" className={label}>Start date (optional)</label>
                        <input id="m-start" name="preferredStart" type="date" min={todayIso()} value={form.preferredStart} onChange={onChange} className={`${input} cursor-pointer`} />
                      </div>
                      <div>
                        <label htmlFor="m-pay" className={label}>I will pay by</label>
                        <select id="m-pay" name="paymentPreference" value={form.paymentPreference} onChange={onChange} className={`${input} cursor-pointer`}>
                          {PAYMENT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                        </select>
                      </div>
                      <div className="sm:col-span-2">
                        <label htmlFor="m-msg" className={label}>Note (optional)</label>
                        <input id="m-msg" name="message" value={form.message} onChange={onChange} maxLength={500} placeholder="Favourite lash style, best days for you..." className={input} />
                      </div>
                    </div>
                    {blocked && <BlockedAlert blocked={blocked} whatsappUrl={whatsappUrl} email={form.email.trim()} />}
                    <div className="mt-6 flex items-center justify-between gap-3">
                      <button type="button" onClick={() => goTo(0)} className={backBtn}><FiArrowLeft size={14} /> Back</button>
                      <button type="submit" disabled={checking} className={primaryBtn}>
                        {checking ? 'Checking...' : <>Review <FiArrowRight size={14} className="transition-transform duration-300 group-hover/btn:translate-x-0.5" /></>}
                      </button>
                    </div>
                  </form>
                )}

                {/* Step 3: confirm */}
                {step === 2 && (
                  <div>
                    <div className="grid grid-cols-1 md:grid-cols-[1.2fr_1fr] gap-4">
                      <div className="rounded-2xl bg-gray-950 text-white p-5">
                        <p className="text-[0.62rem] uppercase tracking-[2px] text-gold font-semibold">{selected.title}</p>
                        <p className="font-cormorant text-[2rem] font-bold leading-none mt-2">{rwf(selected.price)}</p>
                        <p className="text-[0.76rem] text-gray-400 mt-1">Paid in advance · valid {selected.validity}</p>
                        {plan === 'annual'
                          ? <p className="mt-3 text-[0.76rem] text-gold flex items-center gap-1.5"><FiGift size={13} /> You save {rwf(SAVING)}</p>
                          : <button type="button" onClick={() => setPlan('annual')} className="mt-3 text-[0.76rem] text-gray-300 hover:text-gold bg-transparent border-none p-0 cursor-pointer flex items-center gap-1.5"><FiGift size={13} className="text-gold" /> Switch to Annual VIP and save {rwf(SAVING)}</button>}
                        <dl className="mt-4 pt-4 border-t border-white/10 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[0.78rem] m-0">
                          <dt className="text-gray-400">Name</dt><dd className="m-0 text-right truncate">{form.name}</dd>
                          <dt className="text-gray-400">Phone</dt><dd className="m-0 text-right">{form.phone}</dd>
                          <dt className="text-gray-400">Email</dt><dd className="m-0 text-right truncate">{form.email}</dd>
                          <dt className="text-gray-400">Starts</dt><dd className="m-0 text-right">{form.preferredStart ? fmtDay(form.preferredStart) : 'When paid'}</dd>
                          <dt className="text-gray-400">Pay by</dt><dd className="m-0 text-right">{paymentLabel}</dd>
                        </dl>
                      </div>
                      <div className="rounded-2xl border border-black/[0.06] bg-[#faf8f5] p-5">
                        <p className="text-[0.62rem] uppercase tracking-[2px] text-[#8b6b45] font-semibold mb-3">What happens next</p>
                        <ol className="space-y-3 list-none p-0 m-0">
                          {['We call you within 24 hours to confirm.', 'You pay in advance. Nothing is paid online now.', 'You get your member number by email and book anytime with priority.'].map((t, i) => (
                            <li key={t} className="flex items-start gap-2.5 text-[0.8rem] text-gray-700">
                              <span className="w-5 h-5 rounded-full bg-black text-gold text-[0.62rem] font-bold flex items-center justify-center shrink-0 mt-[1px]">{i + 1}</span> {t}
                            </li>
                          ))}
                        </ol>
                      </div>
                    </div>

                    {blocked ? (
                      <BlockedAlert blocked={blocked} whatsappUrl={whatsappUrl} email={form.email.trim()} onChangeDetails={() => goTo(1)} />
                    ) : (
                      <>
                        <label className="flex items-start gap-3 mt-5 cursor-pointer text-[0.8rem] text-gray-600 leading-relaxed">
                          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1 w-4 h-4 accent-[#b8956a] cursor-pointer shrink-0" />
                          <span>I understand the membership is for <strong className="text-black">lash services only</strong>, is <strong className="text-black">paid in full in advance</strong> and is personal to me.</span>
                        </label>

                        <div className="mt-6 flex items-center justify-between gap-3">
                          <button type="button" onClick={() => goTo(1)} className={backBtn}><FiArrowLeft size={14} /> Back</button>
                          <button type="button" onClick={submit} disabled={submitting} className={primaryBtn}>
                            {submitting ? 'Sending...' : <>Send application <FiArrowRight size={14} className="transition-transform duration-300 group-hover/btn:translate-x-0.5" /></>}
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {!done && (
          <p className="max-w-[880px] mx-auto mt-4 mb-0 text-center text-[0.82rem] text-gray-500">
            Already applied or a member?{' '}
            <Link to="/membership/status" className="text-[#7a5d3b] font-semibold">See your membership page</Link>
          </p>
        )}

        {/* FAQ */}
        <div className="max-w-[880px] mx-auto mt-12">
          <div className="rounded-2xl bg-white border border-black/[0.06] p-5 sm:p-6 mb-6 flex flex-col sm:flex-row items-center gap-5">
            <img src="/images/membership-apply-qr.png" alt="QR code to apply for lash membership" className="w-28 h-28 rounded-xl border border-black/[0.06] bg-white p-1 shrink-0" loading="lazy" />
            <div className="min-w-0 text-center sm:text-left">
              <p className="text-[0.62rem] tracking-[2px] uppercase text-[#8a6628] font-semibold m-0">Scan to apply</p>
              <h2 className="font-cormorant font-semibold text-2xl text-black m-0 mt-1">Lash Membership</h2>
              <p className="text-sm text-gray-600 m-0 mt-2 leading-relaxed">Scan this QR code to open the membership application on your phone, or share it with a friend. Unlimited lash visits, priority booking.</p>
              <p className="text-xs text-gray-500 m-0 mt-2">Link: <span className="font-medium text-gray-700">extremebeautyrw.com/membership</span></p>
            </div>
          </div>

          <h2 className="text-[1.6rem] font-cormorant font-semibold text-center mb-5">Questions</h2>
          <div className="rounded-2xl bg-white border border-black/[0.06] divide-y divide-black/[0.06]">
            {FAQS.map((f, i) => {
              const open = openFaq === i;
              return (
                <div key={f.q}>
                  <h3 className="m-0">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(open ? -1 : i)}
                      aria-expanded={open}
                      aria-controls={`faq-${i}`}
                      className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left bg-transparent border-none cursor-pointer text-[0.88rem] font-semibold text-black hover:text-[#8b6b45]"
                    >
                      {f.q}
                      <FiChevronDown size={17} className={`shrink-0 text-gold transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
                    </button>
                  </h3>
                  <p id={`faq-${i}`} hidden={!open} className="px-5 pb-4 -mt-1 text-[0.84rem] text-gray-600 leading-relaxed m-0">{f.a}</p>
                </div>
              );
            })}
          </div>
          <p className="text-center text-[0.8rem] text-gray-500 mt-5">
            More questions? <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="text-[#8b6b45] font-semibold hover:underline">WhatsApp us</a>
            {site.phone1 && <> or call <a href={`tel:${site.callRaw || site.phone1.replace(/\s/g, '')}`} className="text-[#8b6b45] font-semibold hover:underline">{site.phone1}</a></>}.
          </p>
        </div>
      </section>
    </>
  );
};

export default Membership;
