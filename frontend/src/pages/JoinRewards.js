import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { FiUser, FiMail, FiArrowRight, FiLoader, FiGift, FiCopy, FiShare2, FiCheck } from 'react-icons/fi';
import { useLoyaltyAuth } from '../context/LoyaltyAuthContext';
import Seo from '../utils/Seo';

const FireBurst = () => {
  const pieces = Array.from({ length: 26 });
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {pieces.map((_, i) => {
        const angle = (i / pieces.length) * Math.PI * 2;
        const dist = 70 + (i % 6) * 22;
        const x = Math.cos(angle) * dist;
        const y = Math.sin(angle) * dist - 40;
        const colors = ['#ffcf5a', '#ff9a3c', '#ff5e3a', '#ffd86b', '#ff7a45'];
        return (
          <span
            key={i}
            className="jr-fire"
            style={{
              left: '50%',
              top: '45%',
              background: colors[i % colors.length],
              width: `${6 + (i % 4) * 3}px`,
              height: `${10 + (i % 5) * 4}px`,
              animationDelay: `${(i % 8) * 0.03}s`,
              '--x': `${x}px`,
              '--y': `${y}px`,
              '--r': `${(i * 37) % 360}deg`,
            }}
          />
        );
      })}
      <span className="jr-ring" />
      <span className="jr-ring jr-ring-2" />
    </div>
  );
};

const JOIN_URL = 'https://www.extremebeautyrw.com/join-rewards';

const JoinRewards = () => {
  const { register, member } = useLoyaltyAuth();
  const navigate = useNavigate();

  useEffect(() => { if (member) navigate('/my-rewards', { replace: true }); }, [member, navigate]);
  const [form, setForm] = useState({ fullName: '', email: '' });
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [celebrate, setCelebrate] = useState(false);
  const [copied, setCopied] = useState(false);

  const onChange = (e) => {
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));
    if (errors[e.target.name]) setErrors((p) => ({ ...p, [e.target.name]: '' }));
  };

  const validate = () => {
    const e = {};
    const email = form.email.trim();
    if (!form.fullName.trim()) e.fullName = 'Full name is required';
    if (!email) e.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = 'Enter a valid email';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      const fullName = form.fullName.trim();
      const parts = fullName.split(/\s+/).filter(Boolean);
      const firstName = parts[0] || fullName;
      const lastName = parts.slice(1).join(' ') || firstName;
      await register({
        fullName,
        firstName,
        lastName,
        email: form.email.trim(),
        phone: 'N/A',
        password: 'loyalty-card',
      });
      setCelebrate(true);
      toast.success('Your loyalty card is ready!');
      setTimeout(() => navigate('/my-rewards'), 1700);
    } catch (err) {
      const msg = err.message || 'Could not create card. Please try again.';
      toast.error(msg);
      if (/already|exist/i.test(msg)) setErrors((p) => ({ ...p, email: 'This email already has a card. Use Sign in.' }));
    } finally {
      setSubmitting(false);
    }
  };

  const copyJoinLink = async () => {
    try {
      await navigator.clipboard.writeText(JOIN_URL);
      setCopied(true);
      toast.success('Join link copied');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error('Could not copy the link.');
    }
  };

  const shareJoinLink = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Extreme Beauty Royal Card',
          text: 'Join the Extreme Beauty Royal Card — 3 visits, 4th free.',
          url: JOIN_URL,
        });
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }
    await copyJoinLink();
  };

  const field = (name, label, type, placeholder, Icon) => (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      <div className="relative">
        <Icon className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
        <input
          type={type}
          name={name}
          value={form[name]}
          onChange={onChange}
          placeholder={placeholder}
          className={`glass-input w-full pl-10 pr-4 py-3 rounded-lg text-black placeholder:text-gray-400 focus:border-gold/50 ${errors[name] ? 'border-red-300' : ''}`}
        />
      </div>
      {errors[name] && <p className="text-red-500 text-xs mt-1">{errors[name]}</p>}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f8f5f1] relative overflow-hidden">
      <Seo
        title="Free Beauty Loyalty Card in Kigali | Extreme Beauty Rewards"
        description="Get a free digital loyalty card from Extreme Beauty Lashes & Brows, Kigali. Collect a stamp on every visit and enjoy your 4th service free."
        path="/join-rewards"
      />
      <style>{`
        @keyframes jr-fire { 0% { transform: translate(-50%,-50%) scale(0.4) rotate(0deg); opacity: 0; } 10% { opacity: 1; } 100% { transform: translate(calc(-50% + var(--x)), calc(-50% + var(--y))) scale(0.9) rotate(var(--r)); opacity: 0; } }
        @keyframes jr-ring { 0% { transform: translate(-50%,-50%) scale(0.2); opacity: .9; } 100% { transform: translate(-50%,-50%) scale(2.2); opacity: 0; } }
        @keyframes jr-pop { 0% { transform: scale(.8); opacity: 0; } 60% { transform: scale(1.03); opacity: 1; } 100% { transform: scale(1); opacity: 1; } }
        .jr-fire { position:absolute; border-radius: 999px 999px 999px 2px; filter: blur(0.2px); animation: jr-fire 1.1s cubic-bezier(.16,1,.3,1) forwards; }
        .jr-ring { position:absolute; left:50%; top:45%; width:90px; height:90px; border-radius:999px; border:2px solid rgba(255,176,72,.8); box-shadow:0 0 30px rgba(255,140,64,.35); animation: jr-ring 1s ease-out forwards; }
        .jr-ring-2 { width:60px; height:60px; animation-delay:.08s; border-color: rgba(255,220,120,.9); }
        .jr-pop { animation: jr-pop .45s cubic-bezier(.16,1,.3,1) forwards; }
      `}</style>

      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div className="absolute -top-20 -left-16 w-64 h-64 rounded-full bg-gold/10 blur-3xl" />
        <div className="absolute bottom-0 right-0 w-72 h-72 rounded-full bg-[#e8d6b8]/25 blur-3xl" />
      </div>

      <div className="relative max-w-md mx-auto px-4 py-10 sm:py-12">
        <div className="text-center mb-6">
          <Link to="/"><img src="/logo/removebg-preview.png" alt="Extreme Beauty" className="w-24 h-24 mx-auto object-contain" /></Link>
          <p className="text-[0.62rem] tracking-[3px] uppercase text-gold font-semibold mt-4">Extreme Beauty Rewards</p>
          <h1 className="font-cormorant font-bold text-3xl sm:text-4xl text-black mt-1">Get Your Loyalty Card</h1>
          <p className="text-gray-500 mt-2 text-sm">Enter your name and email. Free & instant.</p>
        </div>

        <div className="glass-card rounded-2xl p-6 relative overflow-hidden">
          {celebrate && (
            <div className="absolute inset-0 z-20 bg-white/90 backdrop-blur-[2px] flex items-center justify-center">
              <FireBurst />
              <div className="relative z-10 text-center px-6 jr-pop">
                <div className="w-14 h-14 rounded-full mx-auto mb-3 flex items-center justify-center text-white" style={{ background: 'linear-gradient(135deg,#ffb347,#ff5e3a)' }}>
                  <FiGift size={24} />
                </div>
                <p className="text-[0.62rem] tracking-[3px] uppercase text-gold font-semibold">Congratulations</p>
                <h2 className="font-cormorant font-bold text-3xl text-black mt-1">Your Card is Ready!</h2>
                <p className="text-sm text-gray-500 mt-2">Opening your rewards card...</p>
              </div>
            </div>
          )}

          <form onSubmit={onSubmit} className="space-y-4" noValidate>
            {field('fullName', 'Full Name', 'text', 'Your full name', FiUser)}
            {field('email', 'Email Address', 'email', 'jane@example.com', FiMail)}

            <button type="submit" disabled={submitting || celebrate} className="btn-primary w-full py-3.5 flex items-center justify-center gap-2 mt-1">
              {submitting ? <><FiLoader size={18} className="animate-spin" /> Creating...</> : <>Get My Card <FiArrowRight size={18} /></>}
            </button>
          </form>

          <p className="text-center text-gray-500 text-sm mt-5">
            Already have a card? <Link to="/login-rewards" className="text-gold font-medium hover:underline">Sign in</Link>
          </p>
        </div>

        <div className="mt-5 glass-card rounded-2xl p-4 flex items-center gap-4">
          <img src="/images/royal-card-join-qr.png" alt="QR code to join the Royal Card" className="w-24 h-24 rounded-lg border border-black/[0.06] bg-white p-1 shrink-0" loading="lazy" />
          <div className="min-w-0">
            <p className="text-[0.62rem] tracking-[2px] uppercase text-[#8a6628] font-semibold m-0">Scan to join</p>
            <p className="text-sm font-semibold text-black mt-1 mb-1">Royal Card — 3 visits, 4th free</p>
            <p className="text-xs text-gray-500 m-0 leading-relaxed">Scan this QR on another phone to open the join page, or share it with a friend.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={shareJoinLink} className="inline-flex items-center gap-1.5 rounded-lg border border-[#e6d8bf] bg-[#faf6ee] px-3 py-2 text-[0.72rem] font-semibold text-[#7a5d3b] hover:bg-[#f3ead8]">
                <FiShare2 size={14} aria-hidden="true" /> Share link
              </button>
              <button type="button" onClick={copyJoinLink} className="inline-flex items-center gap-1.5 rounded-lg border border-black/10 bg-white px-3 py-2 text-[0.72rem] font-semibold text-gray-700 hover:bg-black/[0.02]">
                {copied ? <FiCheck size={14} aria-hidden="true" /> : <FiCopy size={14} aria-hidden="true" />} {copied ? 'Copied' : 'Copy link'}
              </button>
            </div>
          </div>
        </div>

        <p className="text-center text-[0.68rem] text-gray-400 mt-5">3 visits = 4th service free. </p>
      </div>
    </div>
  );
};

export default JoinRewards;
