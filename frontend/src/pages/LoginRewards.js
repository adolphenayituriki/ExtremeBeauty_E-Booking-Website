import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { FiMail, FiArrowRight, FiLoader, FiGift, FiStar, FiSparkles, FiHeart, FiCrown } from 'react-icons/fi';
import { useLoyaltyAuth } from '../context/LoyaltyAuthContext';

const Snow = () => {
  const flakes = Array.from({ length: 14 });
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {flakes.map((_, i) => (
        <span
          key={i}
          className="lr-snow"
          style={{
            left: `${(i * 100) / 14 + (i % 3) * 2}%`,
            animationDelay: `${(i % 7) * 0.8}s`,
            animationDuration: `${7 + (i % 5) * 1.5}s`,
            fontSize: `${10 + (i % 3) * 4}px`,
            opacity: 0.2 + (i % 4) * 0.1,
          }}
        >
          {i % 3 === 0 ? '❄' : i % 3 === 1 ? '✨' : '🎁'}
        </span>
      ))}
    </div>
  );
};

const Celebration = () => {
  const pieces = Array.from({ length: 26 });
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {pieces.map((_, i) => {
        const angle = (i / pieces.length) * Math.PI * 2;
        const dist = 70 + (i % 6) * 22;
        const x = Math.cos(angle) * dist;
        const y = Math.sin(angle) * dist - 40;
        const colors = ['#ffcf5a', '#ff9a3c', '#ff5e3a', '#ffd86b', '#ff7a45', '#b8956a', '#d4af62'];
        return (
          <span
            key={i}
            className="lr-fire"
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
      <span className="lr-ring" />
      <span className="lr-ring lr-ring-2" />
    </div>
  );
};

const LoginRewards = () => {
  const { login, member } = useLoyaltyAuth();
  const navigate = useNavigate();

  useEffect(() => { if (member) navigate('/my-rewards', { replace: true }); }, [member, navigate]);
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [celebrate, setCelebrate] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail) { setError('Email is required'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) { setError('Enter a valid email'); return; }
    setSubmitting(true);
    try {
      await login(cleanEmail);
      setCelebrate(true);
      toast.success('Welcome back!');
      setTimeout(() => navigate('/my-rewards'), 1700);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-[#f8f5f1]">
      <style>{`
        @keyframes lr-fall { 0% { transform: translateY(-10vh) rotate(0deg); } 100% { transform: translateY(110vh) rotate(360deg); } }
        @keyframes lr-glow { 0%,100% { box-shadow: 0 0 0 rgba(184,149,106,0.0); } 50% { box-shadow: 0 0 24px rgba(184,149,106,0.2); } }
        @keyframes lr-shimmer { 0% { background-position: 0% 50%; } 100% { background-position: 200% 50%; } }
        @keyframes lr-fire { 0% { transform: translate(-50%,-50%) scale(0.4) rotate(0deg); opacity: 0; } 10% { opacity: 1; } 100% { transform: translate(calc(-50% + var(--x)), calc(-50% + var(--y))) scale(0.9) rotate(var(--r)); opacity: 0; } }
        @keyframes lr-ring { 0% { transform: translate(-50%,-50%) scale(0.2); opacity: .9; } 100% { transform: translate(-50%,-50%) scale(2.2); opacity: 0; } }
        @keyframes lr-pop { 0% { transform: scale(.8); opacity: 0; } 60% { transform: scale(1.03); opacity: 1; } 100% { transform: scale(1); opacity: 1; } }
        .lr-snow { position:absolute; top:-10vh; color:#caa76a; animation-name: lr-fall; animation-timing-function: linear; animation-iteration-count: infinite; }
        .lr-glow { animation: lr-glow 3s ease-in-out infinite; }
        .lr-shimmer {
          background: linear-gradient(90deg, #b8956a, #e7d3a8, #b8956a, #e7d3a8);
          background-size: 200% auto;
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          animation: lr-shimmer 4s linear infinite;
        }
        .lr-fire { position:absolute; border-radius: 999px 999px 999px 2px; filter: blur(0.2px); animation: lr-fire 1.1s cubic-bezier(.16,1,.3,1) forwards; }
        .lr-ring { position:absolute; left:50%; top:45%; width:90px; height:90px; border-radius:999px; border:2px solid rgba(255,176,72,.8); box-shadow:0 0 30px rgba(255,140,64,.35); animation: lr-ring 1s ease-out forwards; }
        .lr-ring-2 { width:60px; height:60px; animation-delay:.08s; border-color: rgba(255,220,120,.9); }
        .lr-pop { animation: lr-pop .45s cubic-bezier(.16,1,.3,1) forwards; }
      `}</style>

      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div className="absolute -top-20 -left-16 w-64 h-64 rounded-full bg-gold/10 blur-3xl" />
        <div className="absolute bottom-0 right-0 w-72 h-72 rounded-full bg-[#e8d6b8]/25 blur-3xl" />
      </div>
      <Snow />

      <div className="relative max-w-md mx-auto px-4 py-10 sm:py-12">
        <div className="text-center mb-6">
          <Link to="/"><img src="/logo/removebg-preview.png" alt="Extreme Beauty" className="w-24 h-24 mx-auto object-contain" /></Link>
          <div className="inline-flex items-center gap-2 mt-4 px-3 py-1.5 rounded-full border border-gold/30 bg-white/70 backdrop-blur-sm lr-glow relative">
            <FiStar size={12} className="text-gold" />
            <span className="text-[0.6rem] tracking-[2px] uppercase text-gold font-semibold">Christmas & New Year 2027 Bonus</span>
            <span className="ml-1 animate-bounce" style={{ animationDuration: '1.5s' }}>❤️</span>
          </div>
          <p className="text-[0.62rem] tracking-[3px] uppercase text-gold font-medium mt-4">Extreme Beauty Rewards</p>
          <h1 className="font-cormorant font-bold text-3xl sm:text-4xl text-black mt-1">Sign In to Your <span className="lr-shimmer">Card</span></h1>
          <p className="text-gray-500 mt-2 text-sm">Enter your email to view your stamps & QR code.</p>
        </div>

        <div className="glass-card rounded-2xl p-6 sm:p-7 relative overflow-hidden">
          {celebrate && (
            <div className="absolute inset-0 z-20 bg-white/95 backdrop-blur-[2px] flex items-center justify-center">
              <Celebration />
              <div className="relative z-10 text-center px-6 lr-pop">
                <div className="w-16 h-16 rounded-full mx-auto mb-3 flex items-center justify-center text-white" style={{ background: 'linear-gradient(135deg,#ffb347,#ff5e3a)' }}>
                  <FiGift size={28} />
                </div>
                <p className="text-[0.62rem] tracking-[3px] uppercase text-gold font-semibold">Welcome Back!</p>
                <h2 className="font-cormorant font-bold text-3xl text-black mt-1">Your Card is Ready</h2>
                <p className="text-sm text-gray-500 mt-2">Opening your rewards...</p>
              </div>
            </div>
          )}

          <form onSubmit={onSubmit} className={`space-y-4 ${celebrate ? 'pointer-events-none opacity-50' : ''}`} noValidate>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
              <div className="relative">
                <FiMail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); if (error) setError(''); }}
                  placeholder="jane@example.com"
                  autoComplete="email"
                  className={`glass-input w-full pl-10 pr-4 py-3 rounded-lg text-black placeholder:text-gray-400 focus:border-gold/50 ${error ? 'border-red-300' : ''}`}
                  disabled={celebrate || submitting}
                />
              </div>
              {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
            </div>

            <button type="submit" disabled={submitting || celebrate} className="btn-primary w-full py-3.5 flex items-center justify-center gap-2">
              {submitting ? <><FiLoader size={18} className="animate-spin" /> Signing in...</> : celebrate ? <><FiSparkles size={18} className="animate-spin" /> Welcome! <FiSparkles size={18} /></> : <>View My Card <FiArrowRight size={18} /></>}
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
