import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { FiLogOut, FiDownload, FiRefreshCw, FiCheck, FiGift, FiCalendar, FiLoader, FiAward } from 'react-icons/fi';
import html2canvas from 'html2canvas';
import { useLoyaltyAuth } from '../context/LoyaltyAuthContext';
import { loyaltyApi } from '../utils/loyaltyApi';

const formatDate = (d) => d ? new Date(d).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }) : '';

const MyRewards = () => {
  const { member, loading: authLoading, logout, refreshMember } = useLoyaltyAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [card, setCard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!member) return;
    try {
      const [p, c] = await Promise.all([loyaltyApi.getProfile(), loyaltyApi.getCard()]);
      setProfile(p);
      setCard(c.data || c);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [member]);

  useEffect(() => { load(); }, [load]);

  const handleRefresh = async () => { setRefreshing(true); await refreshMember().catch(() => {}); await load(); };

  const handleDownload = async () => {
    const el = document.getElementById('loyalty-card-capture');
    if (!el) return;
    try {
      const canvas = await html2canvas(el, { scale: 3, backgroundColor: '#ffffff', useCORS: true });
      const link = document.createElement('a');
      link.download = `extreme-beauty-loyalty-${(card?.membershipId || 'card')}.png`;
      link.href = canvas.toDataURL('image/png', 1.0);
      link.click();
      toast.success('Card saved');
    } catch {
      toast.error('Could not download card');
    }
  };

  const handleLogout = () => { logout(); navigate('/'); };

  if (authLoading) {
    return <div className="min-h-screen flex items-center justify-center bg-gray-50"><div className="w-8 h-8 border-2 border-gray-300 border-t-gold rounded-full animate-spin" /></div>;
  }

  if (!member) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="glass-card rounded-2xl p-8 text-center max-w-md w-full">
          <FiAward className="w-14 h-14 mx-auto text-gold mb-4" />
          <h1 className="font-cormorant font-bold text-2xl text-black mb-2">Extreme Beauty Rewards</h1>
          <p className="text-gray-500 mb-6 text-sm">Get your free digital loyalty card. Visit 3 times, get the 4th service free.</p>
          <Link to="/join-rewards" className="btn-primary w-full inline-flex justify-center">Create My Card</Link>
          <Link to="/login-rewards" className="block mt-3 text-sm text-gold hover:underline">I already have a card</Link>
        </div>
      </div>
    );
  }

  const m = profile?.member || member;
  const visits = profile?.recentVisits || [];
  const stamps = m.stamps ?? card?.stamps ?? 0;
  const freeRewards = m.freeRewards ?? card?.freeRewards ?? 0;
  const visitCount = m.visitCount ?? card?.visitCount ?? 0;
  const stampsToGo = Math.max(0, 3 - stamps);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <p className="text-[0.65rem] tracking-[3px] uppercase text-gold font-medium">Extreme Beauty Rewards</p>
            <h1 className="font-cormorant font-bold text-3xl text-black">My Loyalty Card</h1>
            <p className="text-gray-500 text-sm mt-1">Welcome, {m.firstName}. Show this QR code when you visit.</p>
          </div>
          <button onClick={handleLogout} className="text-gray-400 hover:text-gold text-sm flex items-center gap-1 bg-transparent border-none cursor-pointer shrink-0 mt-1">
            <FiLogOut size={15} /> Sign out
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><div className="w-8 h-8 border-2 border-gray-300 border-t-gold rounded-full animate-spin" /></div>
        ) : (
          <div className="space-y-5">
            {/* Reward status */}
            {freeRewards > 0 && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center shrink-0"><FiGift size={18} /></div>
                <div>
                  <p className="font-semibold text-amber-900 text-sm">You have {freeRewards} free service{freeRewards > 1 ? 's' : ''} ready!</p>
                  <p className="text-amber-800/80 text-xs">Show this card at your next visit to redeem it.</p>
                </div>
              </div>
            )}

            {/* Card */}
            <div className="glass-card rounded-2xl p-4 sm:p-6">
              <p className="text-[0.65rem] tracking-[3px] uppercase text-gray-400 font-medium mb-3 text-center">Your Digital Loyalty Card</p>
              <div id="loyalty-card-capture" className="max-w-[390px] mx-auto rounded-2xl overflow-hidden" style={{ background: '#fbf8f4', border: '1px solid #eadfce', boxShadow: '0 10px 30px rgba(0,0,0,0.06)' }}>
                <div style={{ background: 'linear-gradient(135deg, #1a1a1a 0%, #2b2621 100%)', padding: '18px 20px' }}>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <img src="/logo/removebg-preview.png" alt="Extreme Beauty" className="w-12 h-12 object-contain brightness-0 invert shrink-0" />
                      <div className="min-w-0">
                        <p style={{ color: '#d6b47a', fontSize: '10px', letterSpacing: '3px', textTransform: 'uppercase', fontWeight: 700 }}>Extreme Beauty</p>
                        <p style={{ color: '#ffffff', fontSize: '20px', fontFamily: 'Cormorant Garamond, serif', fontWeight: 600, lineHeight: 1.1, marginTop: '2px' }}>Loyalty Rewards Card</p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p style={{ color: 'rgba(255,255,255,0.55)', fontSize: '9px', letterSpacing: '1.5px', textTransform: 'uppercase' }}>Member ID</p>
                      <p style={{ color: '#d6b47a', fontSize: '12px', fontWeight: 700, fontFamily: 'monospace', marginTop: '2px' }}>{m.membershipId}</p>
                    </div>
                  </div>
                </div>

                <div style={{ padding: '18px 20px' }}>
                  <div className="flex gap-4 items-start">
                    <div className="flex-1 min-w-0">
                      <p style={{ fontSize: '9px', letterSpacing: '2px', textTransform: 'uppercase', color: '#8a7a63', fontWeight: 700, marginBottom: '4px' }}>Card Holder</p>
                      <p style={{ fontSize: '24px', fontFamily: 'Cormorant Garamond, serif', fontWeight: 700, color: '#1a1a1a', lineHeight: 1.1 }}>{m.firstName} {m.lastName}</p>
                      <p style={{ fontSize: '12px', color: '#555', marginTop: '6px', wordBreak: 'break-word' }}>{m.email}</p>
                      {m.phone && <p style={{ fontSize: '12px', color: '#666', marginTop: '2px' }}>{m.phone}</p>}
                      <p style={{ fontSize: '10px', color: '#8a7a63', marginTop: '10px' }}>Member since {formatDate(m.createdAt)}</p>
                    </div>
                    <div className="shrink-0 text-center">
                      <div style={{ width: '112px', height: '112px', background: '#fff', border: '1px solid #eadfce', borderRadius: '12px', padding: '6px' }}>
                        {card?.qrCode ? <img src={card.qrCode} alt="Loyalty QR code" className="w-full h-full object-contain" /> : <div className="w-full h-full bg-gray-100 rounded animate-pulse" />}
                      </div>
                      <p style={{ fontSize: '9px', color: '#8a7a63', marginTop: '6px', letterSpacing: '1px', textTransform: 'uppercase', fontWeight: 600 }}>Scan at visit</p>
                    </div>
                  </div>

                  <div style={{ marginTop: '16px', paddingTop: '14px', borderTop: '1px solid #eadfce' }}>
                    <div className="flex items-center justify-between mb-2">
                      <p style={{ fontSize: '9px', letterSpacing: '2px', textTransform: 'uppercase', color: '#8a7a63', fontWeight: 700 }}>Visit Progress</p>
                      <p style={{ fontSize: '11px', color: '#8a6a3d', fontWeight: 700 }}>{stamps}/3 stamps</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {[1, 2, 3].map((i) => {
                        const filled = i <= stamps;
                        return (
                          <div key={i} style={{ flex: 1, height: '38px', borderRadius: '10px', border: filled ? '1px solid #caa76a' : '1px solid #e6dccb', background: filled ? 'linear-gradient(135deg,#d8b97a,#c9a25f)' : '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: filled ? '#1a1a1a' : '#b8ab98', fontSize: '12px', fontWeight: 700 }}>
                            {filled ? <FiCheck size={16} strokeWidth={2.8} /> : i}
                          </div>
                        );
                      })}
                      <div style={{ width: '1px', height: '28px', background: '#e6dccb', margin: '0 2px' }} />
                      <div style={{ flex: 1, height: '38px', borderRadius: '10px', border: freeRewards > 0 ? '1px solid #caa76a' : '1px dashed #d8c7a8', background: freeRewards > 0 ? 'linear-gradient(135deg,#d8b97a,#c9a25f)' : '#fffaf2', display: 'flex', alignItems: 'center', justifyContent: 'center', color: freeRewards > 0 ? '#1a1a1a' : '#b08a57', fontSize: '11px', fontWeight: 700 }}>
                        <FiGift size={15} />
                      </div>
                    </div>
                    <div className="flex justify-between mt-1.5 px-1">
                      <span style={{ fontSize: '9px', color: '#8a7a63' }}>Visit 1</span>
                      <span style={{ fontSize: '9px', color: '#8a7a63' }}>Visit 2</span>
                      <span style={{ fontSize: '9px', color: '#8a7a63' }}>Visit 3</span>
                      <span style={{ fontSize: '9px', color: '#a06a1f', fontWeight: 700, marginLeft: '8px' }}>4th FREE</span>
                    </div>
                    <p style={{ marginTop: '12px', textAlign: 'center', fontSize: '12px', color: '#5c5143' }}>
                      {freeRewards > 0
                        ? <span style={{ color: '#8a5a12', fontWeight: 700 }}>Your next service is FREE. Show this card to redeem.</span>
                        : <><span style={{ color: '#8a5a12', fontWeight: 700 }}>{stampsToGo}</span> more visit{stampsToGo === 1 ? '' : 's'} until your free service</>}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 mt-4 max-w-[390px] mx-auto">
                <button onClick={handleDownload} className="btn-primary flex-1 py-2.5 text-[0.72rem] flex items-center justify-center gap-2"><FiDownload size={14} /> Save Card</button>
                <button onClick={handleRefresh} disabled={refreshing} className="btn-secondary flex-1 py-2.5 text-[0.72rem] flex items-center justify-center gap-2 disabled:opacity-60">
                  <FiRefreshCw size={14} className={refreshing ? 'animate-spin' : ''} /> Refresh
                </button>
              </div>
              <p className="text-center text-[0.68rem] text-gray-400 mt-3">Show this QR at the studio when you visit. Save the card image for easy access.</p>
            </div>

            {/* Summary */}
            <div className="grid grid-cols-3 gap-3">
              <div className="glass-card rounded-xl p-4 text-center">
                <p className="font-cormorant font-bold text-2xl text-black">{visitCount}</p>
                <p className="text-[0.6rem] uppercase tracking-[1.5px] text-gray-400 mt-1">Total Visits</p>
              </div>
              <div className="glass-card rounded-xl p-4 text-center">
                <p className="font-cormorant font-bold text-2xl text-black">{stamps}/3</p>
                <p className="text-[0.6rem] uppercase tracking-[1.5px] text-gray-400 mt-1">Stamps</p>
              </div>
              <div className="glass-card rounded-xl p-4 text-center">
                <p className="font-cormorant font-bold text-2xl text-gold">{freeRewards}</p>
                <p className="text-[0.6rem] uppercase tracking-[1.5px] text-gray-400 mt-1">Free Rewards</p>
              </div>
            </div>

            {/* How it works */}
            <div className="glass-card rounded-xl p-5">
              <h2 className="font-cormorant font-semibold text-xl text-black mb-3">How it works</h2>
              <div className="space-y-3">
                {[
                  ['Show your QR code', 'When you visit, our team scans your card.'],
                  ['Collect 3 stamps', 'Each completed service visit earns 1 stamp.'],
                  ['Enjoy a free service', 'After 3 visits, your 4th service is on us.'],
                ].map((item, i) => (
                  <div key={i} className="flex gap-3">
                    <span className="w-6 h-6 rounded-full bg-gold/10 text-gold text-[0.65rem] font-bold flex items-center justify-center shrink-0 mt-0.5">{i + 1}</span>
                    <div>
                      <p className="text-sm font-medium text-black">{item[0]}</p>
                      <p className="text-xs text-gray-500">{item[1]}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Visit history */}
            <div className="glass-card rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-black/5 flex items-center gap-2">
                <FiCalendar size={16} className="text-gold" />
                <h2 className="font-cormorant font-semibold text-xl text-black">Visit History</h2>
              </div>
              {visits.length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-gray-400">No visits yet. Your visits will appear here after your first scan.</p>
              ) : (
                <div className="divide-y divide-black/5">
                  {visits.map((v) => (
                    <div key={v._id} className="px-5 py-3 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium text-black">{v.service}</p>
                        <p className="text-xs text-gray-400 mt-0.5">{formatDate(v.visitedAt)}</p>
                      </div>
                      {v.rewardEarned && <span className="text-[0.6rem] font-semibold uppercase tracking-wider text-amber-700 bg-amber-50 px-2 py-1 rounded-full">Free reward earned</span>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MyRewards;
