import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
  FiAward, FiCheck, FiStar, FiCalendar, FiTag, FiGift, FiHeart,
  FiMessageSquare, FiArrowRight, FiSend, FiCheckCircle, FiClock,
} from 'react-icons/fi';
import Seo, { SeoJsonLd } from '../utils/Seo';
import { SITE_URL } from '../utils/seoData';
import { useSiteInfo } from '../utils/content';
import { requestJson } from '../utils/adminApi';

const PREMIUM_PRICE = 'RWF 75,000';
const PREMIUM_PERIOD = 'per 3 months';
const PREMIUM_NOTE = 'Limited spots each month. Every request is reviewed within 24 hours.';

const BENEFITS = [
  {
    icon: <FiCalendar size={18} />,
    title: 'Priority Booking',
    text: 'First choice of appointment times, even at short notice.',
  },
  {
    icon: <FiTag size={18} />,
    title: 'Member Pricing',
    text: 'Exclusive rates on lashes, lips and brows services.',
  },
  {
    icon: <FiHeart size={18} />,
    title: 'Dedicated Specialist',
    text: 'The same expert artist looks after you at every visit.',
  },
  {
    icon: <FiStar size={18} />,
    title: 'Complimentary Touch-up',
    text: 'One free touch-up within 14 days of each appointment.',
  },
  {
    icon: <FiGift size={18} />,
    title: 'Birthday Reward',
    text: 'A complimentary treatment during your birthday month.',
  },
  {
    icon: <FiMessageSquare size={18} />,
    title: 'Concierge Support',
    text: 'A direct WhatsApp line to the studio for anything you need.',
  },
];

const STEPS = [
  {
    title: 'Request an invitation',
    text: 'Tell us a little about yourself and the services you love using the short form below.',
  },
  {
    title: 'We review your request',
    text: 'Our team personally reviews every request and contacts you within 24 hours.',
  },
  {
    title: 'Enjoy your privileges',
    text: 'Once approved, your membership is activated and your perks start immediately.',
  },
];

const INTERESTS = ['Lashes', 'Lips', 'Brows', 'Full premium experience'];

const Premium = () => {
  const { site } = useSiteInfo();
  const [form, setForm] = useState({ name: '', email: '', phone: '', interest: 'Full premium experience', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleChange = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) { toast.warning('Please enter your name'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) { toast.warning('Please enter a valid email'); return; }
    setSubmitting(true);
    try {
      await requestJson('/api/premium', { method: 'POST', body: JSON.stringify(form) });
      setSent(true);
      toast.success('Your premium request has been received.');
    } catch (error) {
      toast.error(error.message || 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputBase = 'w-full px-4 py-3 glass-input text-[0.85rem] text-black outline-none rounded-xl placeholder:text-gray-400';
  const labelBase = 'block text-[0.7rem] font-semibold uppercase tracking-[1.5px] text-gray-500 mb-2';

  const premiumJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: 'Extreme Beauty Premium Membership',
    description:
      'A premium beauty experience offering exclusive privileges, personalised care, and professional services in lashes, lips, and brows at Extreme Beauty Lashes & Brows in Kigali.',
    brand: { '@type': 'Brand', name: 'Extreme Beauty Lashes & Brows' },
    url: `${SITE_URL}/premium`,
    offers: {
      '@type': 'Offer',
      price: '75000',
      priceCurrency: 'RWF',
      availability: 'https://schema.org/InStock',
      url: `${SITE_URL}/premium`,
    },
  };

  return (
    <>
      <Seo
        title="Premium Membership | Extreme Beauty Lashes & Brows Kigali"
        description="Join the Extreme Beauty Premium Membership for priority booking, member pricing, a dedicated specialist and exclusive privileges on lashes, lips and brows in Kigali."
        path="/premium"
      />
      <SeoJsonLd id="premium-page" data={premiumJsonLd} />

      <div className="pt-[110px] pb-16 bg-gray-950 text-white text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(184,149,106,0.12)_0%,transparent_70%)]" />
        <div className="container mx-auto px-5 relative z-10">
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-gold/30 bg-gold/10 text-gold text-[0.62rem] font-semibold uppercase tracking-[3px] mb-5">
            <FiAward size={13} /> Exclusive Membership
          </span>
          <h1 className="text-[2.4rem] md:text-[3rem] mb-3 font-cormorant font-semibold text-white leading-tight">
            The Premium Experience
          </h1>
          <p className="text-gray-400 text-[0.92rem] leading-relaxed max-w-[620px] mx-auto">
            A premium beauty experience offering exclusive privileges, personalised care and professional
            services in lashes, lips and brows.
          </p>
          <a
            href="#premium-request"
            className="group/btn inline-flex items-center gap-2 mt-8 px-7 py-3.5 bg-gold text-black text-[0.75rem] font-semibold uppercase tracking-[2px] rounded-xl transition-all duration-300 hover:bg-gold-light"
          >
            Request an Invitation <FiArrowRight size={14} className="transition-transform duration-300 group-hover/btn:translate-x-0.5" />
          </a>
        </div>
      </div>

      <section className="py-14 px-5 bg-white">
        <div className="max-w-[1100px] mx-auto grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] gap-10 items-start">
          <div>
            <p className="text-[0.68rem] tracking-[4px] uppercase text-gold mb-2 font-medium">Membership Privileges</p>
            <h2 className="text-[1.8rem] mb-3 font-cormorant font-semibold">More Than an Appointment</h2>
            <p className="text-gray-500 text-[0.88rem] leading-relaxed mb-8">
              Premium members enjoy a more personal, more flexible way to experience Extreme Beauty.
              Every detail is designed around your routine, your features and your time.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {BENEFITS.map((benefit) => (
                <div key={benefit.title} className="glass-card p-5 rounded-2xl hover:border-gold/30 transition-all duration-300 group">
                  <div className="w-10 h-10 rounded-xl bg-gold/10 text-gold flex items-center justify-center mb-3">
                    {benefit.icon}
                  </div>
                  <h3 className="text-[0.95rem] font-semibold text-black mb-1">{benefit.title}</h3>
                  <p className="text-gray-500 text-[0.8rem] leading-relaxed">{benefit.text}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:sticky lg:top-[130px]">
            <div className="rounded-3xl p-[1px] bg-gradient-to-b from-gold/70 via-gold/20 to-transparent">
              <div className="rounded-3xl bg-gray-950 text-white p-7 relative overflow-hidden">
                <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-gold/10 blur-2xl" />
                <div className="relative">
                  <p className="text-[0.62rem] tracking-[3px] uppercase text-gold font-semibold mb-2">Premium Membership</p>
                  <div className="flex items-end gap-2 mb-1">
                    <span className="font-cormorant font-bold text-[2.6rem] leading-none text-white">{PREMIUM_PRICE}</span>
                  </div>
                  <p className="text-gray-400 text-[0.8rem] mb-6">{PREMIUM_PERIOD}</p>

                  <div className="h-px bg-white/10 mb-5" />

                  <ul className="space-y-3 mb-7">
                    {['Priority booking & member pricing', 'Dedicated specialist every visit', 'Complimentary touch-up', 'Birthday treatment reward'].map((item) => (
                      <li key={item} className="flex items-start gap-2.5 text-[0.82rem] text-gray-300">
                        <span className="w-5 h-5 rounded-full bg-gold/15 text-gold flex items-center justify-center shrink-0 mt-[1px]">
                          <FiCheck size={11} strokeWidth={3} />
                        </span>
                        {item}
                      </li>
                    ))}
                  </ul>

                  <a
                    href="#premium-request"
                    className="inline-flex items-center justify-center gap-2 w-full py-3.5 bg-gold text-black text-[0.72rem] font-semibold uppercase tracking-[2px] rounded-xl transition-all duration-300 hover:bg-gold-light"
                  >
                    Request Membership
                  </a>
                  <p className="flex items-start gap-2 text-gray-500 text-[0.7rem] leading-relaxed mt-4">
                    <FiClock size={12} className="shrink-0 mt-[2px]" /> {PREMIUM_NOTE}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-14 px-5 bg-gray-50 border-y border-gray-100">
        <div className="max-w-[1100px] mx-auto">
          <div className="text-center mb-10">
            <p className="text-[0.68rem] tracking-[4px] uppercase text-gold mb-2 font-medium">How It Works</p>
            <h2 className="text-[1.8rem] font-cormorant font-semibold">Three Simple Steps</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {STEPS.map((step, i) => (
              <div key={step.title} className="relative bg-white rounded-2xl border border-black/[0.05] p-6">
                <span className="font-cormorant text-[2.2rem] font-bold text-gold/30 leading-none block mb-2">
                  0{i + 1}
                </span>
                <h3 className="text-[1rem] font-semibold text-black mb-1.5">{step.title}</h3>
                <p className="text-gray-500 text-[0.82rem] leading-relaxed">{step.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="premium-request" className="py-14 px-5 bg-white scroll-mt-[110px]">
        <div className="max-w-[720px] mx-auto">
          {sent ? (
            <div className="glass rounded-3xl p-8 md:p-10 text-center">
              <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-5">
                <FiCheckCircle size={30} />
              </div>
              <h2 className="text-[1.6rem] font-cormorant font-semibold mb-2">You&apos;re on the List</h2>
              <p className="text-gray-500 text-[0.88rem] leading-relaxed max-w-[440px] mx-auto mb-7">
                Thank you, {form.name.trim().split(/\s+/)[0] || 'beautiful'}. Your premium membership request has
                been received. Our team will contact you at <span className="text-black font-medium">{form.email}</span> within
                24 hours.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                <Link to="/booking" className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-black text-white text-[0.72rem] font-semibold uppercase tracking-[2px] rounded-xl transition-all duration-300 hover:bg-gold">
                  Book an Appointment <FiArrowRight size={13} />
                </Link>
                <button
                  type="button"
                  onClick={() => { setSent(false); setForm({ name: '', email: '', phone: '', interest: 'Full premium experience', message: '' }); }}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-white text-gray-600 text-[0.72rem] font-semibold uppercase tracking-[2px] rounded-xl border border-gray-200 transition-all duration-300 hover:text-gold hover:border-gold/40"
                >
                  Submit Another Request
                </button>
              </div>
            </div>
          ) : (
            <div className="glass rounded-3xl p-6 md:p-9">
              <div className="mb-7 text-center">
                <p className="text-[0.68rem] tracking-[4px] uppercase text-gold mb-2 font-medium">Request an Invitation</p>
                <h2 className="text-[1.6rem] font-cormorant font-semibold mb-2">Join the Premium Circle</h2>
                <p className="text-gray-500 text-[0.85rem] leading-relaxed max-w-[480px] mx-auto">
                  Fill in your details and we will personally review your request. Membership is limited, so we can
                  give every member the attention they deserve.
                </p>
              </div>

              <form onSubmit={handleSubmit}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                  <div>
                    <label htmlFor="name" className={labelBase}>Full Name *</label>
                    <input type="text" id="name" name="name" value={form.name} onChange={handleChange} required placeholder="Your full name" className={inputBase} />
                  </div>
                  <div>
                    <label htmlFor="phone" className={labelBase}>Phone</label>
                    <input type="tel" id="phone" name="phone" value={form.phone} onChange={handleChange} placeholder="+250 7XX XXX XXX" className={inputBase} />
                  </div>
                </div>
                <div className="mb-4">
                  <label htmlFor="email" className={labelBase}>Email *</label>
                  <input type="email" id="email" name="email" value={form.email} onChange={handleChange} required placeholder="your@email.com" className={inputBase} />
                </div>
                <div className="mb-4">
                  <label htmlFor="interest" className={labelBase}>Main Interest</label>
                  <select id="interest" name="interest" value={form.interest} onChange={handleChange} className={`${inputBase} cursor-pointer`}>
                    {INTERESTS.map((interest) => (
                      <option key={interest} value={interest}>{interest}</option>
                    ))}
                  </select>
                </div>
                <div className="mb-6">
                  <label htmlFor="message" className={labelBase}>Anything We Should Know?</label>
                  <textarea id="message" name="message" value={form.message} onChange={handleChange} rows="4" placeholder="Tell us about the services you love, your schedule, or what you are looking for..." className={`${inputBase} resize-y min-h-[100px]`} />
                </div>
                <button type="submit" className="group/btn inline-flex items-center justify-center gap-2 w-full py-3.5 bg-black text-white text-[0.75rem] font-semibold uppercase tracking-[2px] rounded-xl border-none cursor-pointer transition-all duration-300 hover:bg-gold disabled:opacity-50 disabled:cursor-not-allowed" disabled={submitting}>
                  {submitting ? 'Sending Request...' : <>Request Membership <FiSend size={14} className="transition-transform duration-300 group-hover/btn:translate-x-0.5" /></>}
                </button>
                <p className="text-center text-gray-400 text-[0.72rem] mt-4">
                  Prefer to talk first? Call <a href={`tel:${site.callRaw}`} className="text-gold hover:underline">{site.phone1}</a>.
                </p>
              </form>
            </div>
          )}
        </div>
      </section>
    </>
  );
};

export default Premium;
