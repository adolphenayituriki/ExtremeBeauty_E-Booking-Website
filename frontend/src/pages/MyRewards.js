import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { FiLogOut, FiDownload, FiRefreshCw, FiCheck, FiCalendar } from 'react-icons/fi';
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
  const [saving, setSaving] = useState(false);
  const cardRef = useRef(null);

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
    const el = cardRef.current;
    if (!el) return;
    setSaving(true);
    try {
      const canvas = await html2canvas(el, { scale: 3, backgroundColor: null, useCORS: true, logging: false });
      const link = document.createElement('a');
      link.download = `extreme-beauty-loyalty-${(card?.membershipId || 'card')}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      toast.success('Card saved');
    } catch (e) {
      toast.error('Could not download card');
    } finally { setSaving(false); }
  };

  const handleLogout = () => { logout(); navigate('/'); };

  if (authLoading) return <div className="min-h-screen flex items-center justify-center"><div className="w-8 h-8 border-2 border-gray-300 border-t-gold rounded-full animate-spin" /></div>;
  if (!member) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8f5f1] px-4">
        <div className="glass-card rounded-2xl p-8 text-center max-w-md w-full">
          <h1 className="font-cormorant font-bold text-3xl text-black mb-2">Extreme Beauty Rewards</h1>
          <p className="text-gray-500 mb-6 text-sm">Get your free digital loyalty card. Visit 3 times, get the 4th free.</p>
          <Link to="/join-rewards" className="btn-primary w-full inline-flex justify-center">Create My Card</Link>
          <Link to="/login-rewards" className="block mt-3 text-sm text-gold hover:underline">I already have a card</Link>
        </div>
      </div>
    );
  }

  const m = profile?.member || member;
  const fullName = m.fullName || m.name || [m.firstName, m.lastName].filter(Boolean).join(' ') || 'Valued Client';
  const email = m.email || '';
  const phone = m.phone || '';
  const stamps = m.stamps ?? card?.stamps ?? 0;
  const freeRewards = m.freeRewards ?? card?.freeRewards ?? 0;
  const visitCount = m.visitCount ?? card?.visitCount ?? 0;
  const membershipId = m.membershipId || '';
  const createdAt = formatDate(m.createdAt);
  const qrCodeUrl = card?.qrCode;
  const remaining = Math.max(0, 3 - stamps);

  return (
    <div className="min-h-screen bg-[#f6f1e8] py-10 px-4">
      <div className="max-w-[980px] mx-auto">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <p className="text-[0.65rem] tracking-[3px] uppercase text-[#a07a3a] font-semibold">Extreme Beauty Rewards</p>
            <h1 className="font-cormorant font-bold text-3xl text-[#1f1a14]">My Loyalty Card</h1>
            <p className="text-gray-500 text-sm mt-1">Welcome, {m.firstName || fullName.split(' ')[0]}. Show this card at every visit.</p>
          </div>
          <button onClick={handleLogout} className="text-gray-400 hover:text-[#a07a3a] text-sm flex items-center gap-1 bg-transparent border-none cursor-pointer shrink-0 mt-1">
            <FiLogOut size={15} /> Sign out
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><div className="w-8 h-8 border-2 border-[#e6d8bf] border-t-[#b68a3a] rounded-full animate-spin" /></div>
        ) : (
          <div className="space-y-6">
            {/* BANK CARD */}
            <div className="max-w-[760px] mx-auto">
              <div ref={cardRef} id="loyalty-card-capture" style={{
                position: 'relative',
                width: '100%',
                aspectRatio: '856 / 540',
                borderRadius: '24px',
                overflow: 'hidden',
                boxShadow: '0 24px 60px rgba(42, 28, 8, 0.28), 0 6px 18px rgba(0,0,0,0.12)',
                background: 'linear-gradient(135deg, #f6e7b2 0%, #d7b15a 28%, #b8872f 58%, #8a5d1c 100%)',
                fontFamily: '"Open Sans", Arial, sans-serif',
                color: '#2a1a07',
              }}>
                {/* portrait image */}
                <div style={{ position: 'absolute', top: 0, right: 0, width: '42%', height: '100%' }}>
                  <img src="/Golden%20Glow%20Beauty%20Portrait.png" alt="" crossOrigin="anonymous" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center top', display: 'block', filter: 'saturate(0.9) contrast(1.02)' }} />
                  <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, rgba(214,176,86,0.95) 0%, rgba(184,135,47,0.45) 28%, rgba(60,38,10,0.18) 100%)' }} />
                  <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(255,244,210,0.18) 0%, rgba(0,0,0,0.08) 100%)' }} />
                </div>

                {/* decorative */}
                <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 15% 10%, rgba(255,252,235,0.75) 0%, rgba(255,252,235,0) 45%), radial-gradient(ellipse at 70% 90%, rgba(74,46,10,0.18) 0%, rgba(74,46,10,0) 45%)' }} />
                <div style={{ position: 'absolute', left: '-6%', bottom: '-18%', width: '48%', aspectRatio: '1/1', borderRadius: '50%', border: '1px solid rgba(90,58,18,0.18)' }} />
                <div style={{ position: 'absolute', left: '-2%', bottom: '-12%', width: '38%', aspectRatio: '1/1', borderRadius: '50%', border: '1px solid rgba(90,58,18,0.14)' }} />
                <div style={{ position: 'absolute', top: '6%', right: '39%', width: '18%', aspectRatio: '1/1', borderRadius: '50%', border: '1px solid rgba(255,245,210,0.28)' }} />

                {/* content */}
                <div style={{ position: 'relative', zIndex: 2, height: '100%', padding: '5.2% 5.5%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  {/* top */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{ width: '46px', height: '36px', borderRadius: '7px', background: 'linear-gradient(135deg, #f6e39a 0%, #d8b44a 45%, #b07a1f 100%)', boxShadow: 'inset 0 1px 2px rgba(255,255,255,0.8), 0 1px 3px rgba(0,0,0,0.2)', border: '1px solid rgba(122,78,20,0.35)', position: 'relative', overflow: 'hidden', flexShrink: 0 }}>
                        <div style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: '1px', background: 'rgba(122,78,20,0.35)' }} />
                        <div style={{ position: 'absolute', top: '50%', left: 0, right: 0, height: '1px', background: 'rgba(122,78,20,0.35)' }} />
                        <div style={{ position: 'absolute', left: '25%', top: '20%', width: '50%', height: '60%', border: '1px solid rgba(122,78,20,0.35)', borderRadius: '4px' }} />
                      </div>
                      <div>
                        <p style={{ margin: 0, fontSize: 'clamp(9px, 1.35vw, 13px)', letterSpacing: '3px', textTransform: 'uppercase', color: '#4a3312', fontWeight: 700 }}>Extreme Beauty</p>
                        <p style={{ margin: '2px 0 0', fontSize: 'clamp(7px, 0.9vw, 9px)', letterSpacing: '2px', textTransform: 'uppercase', color: '#6a4a1a' }}>Loyalty Rewards Card</p>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right', paddingRight: '2%' }}>
                      <p style={{ margin: 0, fontSize: 'clamp(7px, 0.85vw, 9px)', letterSpacing: '1.8px', textTransform: 'uppercase', color: '#5a3d14', fontWeight: 700 }}>Member ID</p>
                      <p style={{ margin: '3px 0 0', fontSize: 'clamp(10px, 1.5vw, 15px)', fontWeight: 800, color: '#2a1a07', letterSpacing: '1px', fontVariantNumeric: 'tabular-nums' }}>{membershipId || '?'}</p>
                    </div>
                  </div>

                  {/* middle */}
                  <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: '16px', marginTop: '2%' }}>
                    <div style={{ flex: '1 1 58%', minWidth: 0 }}>
                      <p style={{ margin: 0, fontSize: 'clamp(7px, 0.85vw, 9px)', letterSpacing: '2px', textTransform: 'uppercase', color: '#5a3d14', fontWeight: 700 }}>Card Holder</p>
                      <p style={{ margin: '4px 0 0', fontSize: 'clamp(20px, 3.2vw, 34px)', lineHeight: 1.05, fontFamily: '"Cormorant Garamond", Georgia, serif', fontWeight: 700, color: '#1f1406', textShadow: '0 1px 0 rgba(255,245,210,0.35)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%' }}>{fullName}</p>
                      <p style={{ margin: '8px 0 0', fontSize: 'clamp(9px, 1.2vw, 12px)', color: '#3d2810', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '95%' }}>{email}{phone ? <span style={{ color: '#5a3d14' }}>  ?  {phone}</span> : null}</p>
                      <div style={{ marginTop: '10px', display: 'flex', gap: '18px', flexWrap: 'wrap' }}>
                        <div>
                          <p style={{ margin: 0, fontSize: 'clamp(6px, 0.75vw, 8px)', letterSpacing: '1.5px', textTransform: 'uppercase', color: '#6a4a1a', fontWeight: 700 }}>Member Since</p>
                          <p style={{ margin: '2px 0 0', fontSize: 'clamp(9px, 1.15vw, 12px)', color: '#2a1a07', fontWeight: 600 }}>{createdAt || '?'}</p>
                        </div>
                        <div>
                          <p style={{ margin: 0, fontSize: 'clamp(6px, 0.75vw, 8px)', letterSpacing: '1.5px', textTransform: 'uppercase', color: '#6a4a1a', fontWeight: 700 }}>Reward</p>
                          <p style={{ margin: '2px 0 0', fontSize: 'clamp(9px, 1.15vw, 12px)', color: '#2a1a07', fontWeight: 700 }}>{stamps >= 3 ? '4th SERVICE FREE' : `${remaining} more visit${remaining === 1 ? '' : 's'} to free service`}</p>
                        </div>
                      </div>
                    </div>

                    {/* QR */}
                    <div style={{ flex: '0 0 auto', textAlign: 'center' }}>
                      <div style={{ background: 'rgba(255,251,240,0.94)', padding: '7px', borderRadius: '10px', boxShadow: '0 6px 16px rgba(0,0,0,0.12)', border: '1px solid rgba(255,245,210,0.8)' }}>
                        {qrCodeUrl ? (
                          <img src={qrCodeUrl} alt="Loyalty QR code" crossOrigin="anonymous" style={{ width: 'clamp(72px, 11.5vw, 118px)', height: 'clamp(72px, 11.5vw, 118px)', display: 'block', borderRadius: '4px' }} />
                        ) : (
                          <div style={{ width: 'clamp(72px, 11.5vw, 118px)', height: 'clamp(72px, 11.5vw, 118px)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px', color: '#7a5a2a' }}>QR loading?</div>
                        )}
                      </div>
                      <p style={{ margin: '5px 0 0', fontSize: 'clamp(6px, 0.72vw, 8px)', letterSpacing: '1.4px', textTransform: 'uppercase', color: '#4a3312', fontWeight: 700 }}>Scan at visit</p>
                    </div>
                  </div>

                  {/* bottom / stamps */}
                  <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: '12px' }}>
                    <div>
                      <p style={{ margin: '0 0 7px', fontSize: 'clamp(6px, 0.75vw, 8px)', letterSpacing: '1.8px', textTransform: 'uppercase', color: '#5a3d14', fontWeight: 700 }}>Visit Stamps</p>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        {[0,1,2].map((i) => {
                          const filled = i < stamps;
                          return (
                            <div key={i} style={{ width: 'clamp(26px, 3.8vw, 38px)', height: 'clamp(26px, 3.8vw, 38px)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: filled ? 'linear-gradient(135deg, #3f2a10 0%, #1f1406 100%)' : 'rgba(255,248,225,0.28)', border: filled ? '2px solid #f0d77a' : '2px solid rgba(74,51,18,0.35)', boxShadow: filled ? '0 4px 10px rgba(0,0,0,0.2)' : 'none', color: '#f3de8a' }}>
                              {filled ? <FiCheck size={16} strokeWidth={3} /> : <span style={{ fontSize: 'clamp(10px, 1.2vw, 13px)', fontWeight: 700, color: '#5a3d14' }}>{i + 1}</span>}
                            </div>
                          );
                        })}
                        <div style={{ width: 'clamp(10px, 1.5vw, 18px)', height: '2px', background: 'rgba(74,51,18,0.3)', marginLeft: '2px' }} />
                        <div style={{ padding: '6px 10px', borderRadius: '999px', background: stamps >= 3 ? 'linear-gradient(135deg,#2f1f0a,#1a1206)' : 'rgba(255,248,225,0.35)', border: stamps >= 3 ? '1px solid #f0d77a' : '1px solid rgba(74,51,18,0.28)', color: stamps >= 3 ? '#f3de8a' : '#4a3312', fontSize: 'clamp(7px, 0.9vw, 9px)', fontWeight: 800, letterSpacing: '1px', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>
                          {stamps >= 3 ? 'Free Reward Ready' : '4th Free'}
                        </div>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right', paddingBottom: '2px' }}>
                      <p style={{ margin: 0, fontSize: 'clamp(7px, 0.85vw, 9px)', letterSpacing: '2px', textTransform: 'uppercase', color: '#4a3312', fontWeight: 700 }}>extremebeautyrw.com</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* ACTION BUTTONS */}
            <div className="flex gap-3 justify-center flex-wrap">
              <button onClick={handleDownload} disabled={saving} className="btn-primary px-7 py-3 inline-flex items-center gap-2 disabled:opacity-70">
                <FiDownload size={16} /> {saving ? 'Saving...' : 'Save Card'}
              </button>
              <button onClick={handleRefresh} disabled={refreshing} className="btn-ghost px-7 py-3 inline-flex items-center gap-2 disabled:opacity-60">
                <FiRefreshCw size={16} className={refreshing ? 'animate-spin' : ''} /> Refresh
              </button>
            </div>

            {/* SUMMARY CARDS */}
            <div className="grid grid-cols-3 gap-3 max-w-[760px] mx-auto">
              <div className="glass-card rounded-xl p-4 text-center">
                <p className="font-cormorant font-bold text-2xl text-black">{visitCount}</p>
                <p className="text-[0.6rem] uppercase tracking-[1.5px] text-gray-400 mt-1">Total Visits</p>
              </div>
              <div className="glass-card rounded-xl p-4 text-center">
                <p className="font-cormorant font-bold text-2xl text-black">{stamps}/3</p>
                <p className="text-[0.6rem] uppercase tracking-[1.5px] text-gray-400 mt-1">Stamps</p>
              </div>
              <div className="glass-card rounded-xl p-4 text-center">
                <p className="font-cormorant font-bold text-2xl text-[#b68a3a]">{freeRewards}</p>
                <p className="text-[0.6rem] uppercase tracking-[1.5px] text-gray-400 mt-1">Free Rewards</p>
              </div>
            </div>

            {/* HOW IT WORKS */}
            <div className="glass-card rounded-xl p-5 max-w-[760px] mx-auto">
              <h2 className="font-cormorant font-semibold text-xl text-black mb-3">How it works</h2>
              <div className="space-y-3">
                {[['Show your QR code', 'When you visit, our team scans your card.'], ['Collect 3 stamps', 'Each completed service visit earns 1 stamp.'], ['Enjoy a free service', 'After 3 visits, your 4th service is on us.']].map((item, i) => (
                  <div key={i} className="flex gap-3">
                    <span className="w-6 h-6 rounded-full bg-[#b68a3a]/10 text-[#a07a3a] text-[0.65rem] font-bold flex items-center justify-center shrink-0 mt-0.5">{i + 1}</span>
                    <div>
                      <p className="text-sm font-medium text-black">{item[0]}</p>
                      <p className="text-xs text-gray-500">{item[1]}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* VISIT HISTORY */}
            <div className="glass-card rounded-xl overflow-hidden max-w-[760px] mx-auto">
              <div className="px-5 py-4 border-b border-black/5 flex items-center gap-2">
                <FiCalendar size={16} className="text-[#b68a3a]" />
                <h2 className="font-cormorant font-semibold text-xl text-black">Visit History</h2>
              </div>
              {profile?.recentVisits?.length ? (
                <div className="divide-y divide-black/5">
                  {profile.recentVisits.map((v) => (
                    <div key={v._id} className="px-5 py-3 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium text-black">{v.service}</p>
                        <p className="text-xs text-gray-400 mt-0.5">{formatDate(v.visitedAt)}</p>
                      </div>
                      {v.rewardEarned && <span className="text-[0.6rem] font-semibold uppercase tracking-wider text-amber-700 bg-amber-50 px-2 py-1 rounded-full">Free reward earned</span>}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="px-5 py-8 text-center text-sm text-gray-400">No visits yet. Your visits will appear here after your first scan.</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MyRewards;
