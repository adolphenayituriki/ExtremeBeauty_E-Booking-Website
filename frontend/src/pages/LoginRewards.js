import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { FiMail, FiArrowRight, FiLoader, FiGift, FiStar } from 'react-icons/fi';
import { useLoyaltyAuth } from '../context/LoyaltyAuthContext';
import { SeoNoindex } from '../utils/Seo';

const Snow = () => {
  const flakes = Array.from({ length: 14 });
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {flakes.map((_, i) => (
        <span key={i} className="lr-snow" style={{ left: `${(i * 100) / 14 + (i % 3) * 2}%`, animationDelay: `${(i % 7) * 0.8}s`, animationDuration: `${7 + (i % 5) * 1.5}s`, fontSize: `${10 + (i % 3) * 4}px`, opacity: 0.2 + (i % 4) * 0.1 }}>
          {i % 3 === 0 ? '?' : i % 3 === 1 ? '?' : '?'}
        </span>
      ))}
    </div>
  );
};

const LoginRewards = () => {
  const { login, member } = useLoyaltyAuth();
  const navigate = useNavigate();
  useEffect(() => { if (member) navigate('/my-rewards', { replace: true }); }, [member, navigate]);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [needPassword, setNeedPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const onSubmit = async (e) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail) { setError('Email is required'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) { setError('Enter a valid email'); return; }
    if (needPassword && !password) { setError('Password is required'); return; }
    setSubmitting(true);
    try {
      await login(cleanEmail, password || undefined);
      toast.success('Welcome back!');
      navigate('/my-rewards');
    } catch (err) {
      const msg = err.message || 'Could not sign in';
      if (/password is required/i.test(msg)) { setNeedPassword(true); setError('Enter your password to continue.'); }
      else { toast.error(msg); setError(msg); }
    } finally { setSubmitting(false); }
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-[#f8f5f1]">
      <SeoNoindex />
      <style>{`
        @keyframes lr-fall { 0% { transform: translateY(-10vh) rotate(0deg); } 100% { transform: translateY(110vh) rotate(360deg); } }
        @keyframes lr-glow { 0%,100% { box-shadow: 0 0 0 rgba(184,149,106,0.0); } 50% { box-shadow: 0 0 24px rgba(184,149,106,0.2); } }
        @keyframes lr-shimmer { 0% { background-position: 0% 50%; } 100% { background-position: 200% 50%; } }
        .lr-snow { position:absolute; top:-10vh; color:#caa76a; animation-name: lr-fall; animation-timing-function: linear; animation-iteration-count: infinite; }
        .lr-glow { animation: lr-glow 3s ease-in-out infinite; }
        .lr-shimmer { background: linear-gradient(90deg, #b8956a, #e7d3a8, #b8956a, #e7d3a8); background-size: 200% auto; -webkit-background-clip: text; -webkit-text-fill-color: transparent; animation: lr-shimmer 4s linear infinite; }
      `}</style>
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div className="absolute -top-20 -left-16 w-64 h-64 rounded-full bg-gold/10 blur-3xl" />
        <div className="absolute bottom-0 right-0 w-72 h-72 rounded-full bg-[#e8d6b8]/25 blur-3xl" />
      </div>
      <Snow />
      <div className="relative max-w-md mx-auto px-4 py-10 sm:py-12">
        <div className="text-center mb-6">
          <Link to="/"><img src="/logo/removebg-preview.png" alt="Extreme Beauty" className="w-24 h-24 mx-auto object-contain" /></Link>
          <div className="inline-flex items-center gap-2 mt-4 px-3 py-1.5 rounded-full border border-gold/30 bg-white/70 backdrop-blur-sm lr-glow">
            <FiStar size={12} className="text-gold" />
            <span className="text-[0.6rem] tracking-[2px] uppercase text-gold font-semibold">Christmas & New Year 2027 Bonus</span>
          </div>
          <p className="text-[0.62rem] tracking-[3px] uppercase text-gold font-medium mt-4">Extreme Beauty Rewards</p>
          <h1 className="font-cormorant font-bold text-3xl sm:text-4xl text-black mt-1">Sign In to Your <span className="lr-shimmer">Card</span></h1>
          <p className="text-gray-500 mt-2 text-sm">Enter your email to view your stamps & QR code.</p>
        </div>
        <div className="glass-card rounded-2xl p-6 sm:p-7">
          <form onSubmit={onSubmit} className="space-y-4" noValidate>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
              <div className="relative">
                <FiMail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
                <input type="email" value={email} onChange={(e) => { setEmail(e.target.value); if (error) setError(''); }} placeholder="jane@example.com" autoComplete="email" className={`glass-input w-full pl-10 pr-4 py-3 rounded-lg text-black placeholder:text-gray-400 focus:border-gold/50 ${error && !needPassword ? 'border-red-300' : ''}`} />
              </div>
            </div>
            {needPassword && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                <input type="password" value={password} onChange={(e) => { setPassword(e.target.value); if (error) setError(''); }} placeholder="Your password" autoComplete="current-password" className="glass-input w-full px-4 py-3 rounded-lg text-black placeholder:text-gray-400 focus:border-gold/50" />
              </div>
            )}
            {error && <p className="text-red-500 text-xs -mt-1">{error}</p>}
            <button type="submit" disabled={submitting} className="btn-primary w-full py-3.5 flex items-center justify-center gap-2">
              {submitting ? <><FiLoader size={18} className="animate-spin" /> Signing in...</> : <>View My Card <FiArrowRight size={18} /></>}
            </button>
          </form>
          <div className="mt-5 pt-4 border-t border-black/5 flex items-center justify-between gap-3">
            <p className="text-gray-500 text-sm">No card yet? <Link to="/join-rewards" className="text-gold font-medium hover:underline">Get one free</Link></p>
            <p className="text-[0.66rem] text-gray-400 flex items-center gap-1"><FiGift size={12} className="text-gold" /> 4th free</p>
          </div>
        </div>
        <p className="text-center text-[0.66rem] text-gray-400 mt-6">Merry Christmas & Happy New Year 2027 - Extreme Beauty</p>
      </div>
    </div>
  );
};

export default LoginRewards;
