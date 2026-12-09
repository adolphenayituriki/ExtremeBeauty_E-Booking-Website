import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { FiLogOut, FiDownload, FiRefreshCw, FiCheck, FiAward, FiStar, FiDiamond, FiHeart, FiCalendar, FiLoader } from 'react-icons/fi';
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
      const canvas = await html2canvas(el, { scale: 3, backgroundColor: '#FFF9ED', useCORS: true, logging: false });
      const link = document.createElement('a');
      link.download = `extreme-beauty-loyalty-${(card?.membershipId || 'card')}.png`;
      link.href = canvas.toDataURL('image/png', 1.0);
      link.click();
      toast.success('Card saved as high-quality PNG');
    } catch (e) {
      console.error(e);
      toast.error('Could not download card');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => { logout(); navigate('/'); };

  if (authLoading) {
    return <div className="min-h-screen flex items-center justify-center bg-[#f8f5f1]"><div className="w-8 h-8 border-2 border-gray-300 border-t-gold rounded-full animate-spin" /></div>;
  }

  if (!member) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8f5f1] px-4">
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
  const stamps = m.stamps ?? card?.stamps ?? 0;
  const freeRewards = m.freeRewards ?? card?.freeRewards ?? 0;
  const visitCount = m.visitCount ?? card?.visitCount ?? 0;
  const fullName = `${m.firstName || ''} ${m.lastName || ''}`.trim();
  const email = m.email || '';
  const phone = m.phone || '';
  const membershipId = m.membershipId || '';
  const createdAt = formatDate(m.createdAt);
  const qrCodeUrl = card?.qrCode;
  const remainingVisits = Math.max(0, 3 - stamps);
  const rewardMessage = stamps >= 3 ? 'YOUR FREE REWARD IS READY!' : `${remainingVisits} MORE VISIT${remainingVisits === 1 ? '' : 'S'}`;

  return (
    <div className="min-h-screen bg-[#f8f5f1] py-10 px-4">
      <div className="max-w-[1240px] mx-auto">
        <div className="flex items-start justify-between gap-4 mb-8">
          <div>
            <p className="text-[0.65rem] tracking-[3px] uppercase text-gold font-medium">Extreme Beauty Rewards</p>
            <h1 className="font-cormorant font-bold text-3xl text-black">My Loyalty Card</h1>
            <p className="text-gray-500 text-sm mt-1">Welcome, {m.firstName}. Your premium rewards card is ready.</p>
          </div>
          <button onClick={handleLogout} className="text-gray-400 hover:text-gold text-sm flex items-center gap-1 bg-transparent border-none cursor-pointer shrink-0 mt-1">
            <FiLogOut size={15} /> Sign out
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><div className="w-8 h-8 border-2 border-gray-300 border-t-gold rounded-full animate-spin" /></div>
        ) : (
          <div className="space-y-6">
            <div ref={cardRef} id="loyalty-card-capture" style={{
              position: 'relative',
              width: '100%',
              maxWidth: '1200px',
              aspectRatio: '3 / 2',
              overflow: 'hidden',
              backgroundImage: 'url(/images/Luxury Beauty Loyalty Rewards Card.png)',
              backgroundSize: '100% 100%',
              backgroundRepeat: 'no-repeat',
              borderRadius: '38px',
              boxShadow: '0 20px 60px rgba(0,0,0,0.12), 0 8px 24px rgba(184,134,11,0.08)',
            }}>
              {/* A. Customer Name */}
              <div style={{
                position: 'absolute',
                left: '15%',
                top: '33.2%',
                width: '20%',
                fontSize: 'clamp(18px, 2.4vw, 28px)',
                fontWeight: '700',
                color: '#FFFFFF',
                fontFamily: 'Playfair Display, serif',
                textShadow: '0 2px 4px rgba(0,0,0,0.3)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}>
                {fullName || 'Valued Client'}
              </div>

              {/* B. Customer Email */}
              <div style={{
                position: 'absolute',
                left: '41.1%',
                top: '33.7%',
                width: '9%',
                fontSize: 'clamp(11px, 1.4vw, 18px)',
                fontWeight: '500',
                color: '#FFFFFF',
                fontFamily: 'Open Sans, sans-serif',
                textShadow: '0 1px 2px rgba(0,0,0,0.3)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}>
                {email}
              </div>

              {/* C. Customer Phone */}
              <div style={{
                position: 'absolute',
                left: '56%',
                top: '33.7%',
                width: '8%',
                fontSize: 'clamp(11px, 1.4vw, 18px)',
                fontWeight: '500',
                color: '#FFFFFF',
                fontFamily: 'Open Sans, sans-serif',
                textShadow: '0 1px 2px rgba(0,0,0,0.3)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}>
                {phone}
              </div>

              {/* D. Membership ID */}
              <div style={{
                position: 'absolute',
                left: '69.8%',
                top: '33.7%',
                width: '8%',
                fontSize: 'clamp(11px, 1.4vw, 18px)',
                fontWeight: '600',
                color: '#FFFFFF',
                fontFamily: 'Open Sans, sans-serif',
                textShadow: '0 1px 2px rgba(0,0,0,0.3)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                fontVariantNumeric: 'tabular-nums',
              }}>
                {membershipId}
              </div>

              {/* E. Membership Date */}
              <div style={{
                position: 'absolute',
                left: '84.7%',
                top: '33.7%',
                width: '8%',
                fontSize: 'clamp(11px, 1.4vw, 18px)',
                fontWeight: '500',
                color: '#FFFFFF',
                fontFamily: 'Open Sans, sans-serif',
                textShadow: '0 1px 2px rgba(0,0,0,0.3)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}>
                {createdAt}
              </div>

              {/* QR Code - positioned in the white square area */}
              <div style={{
                position: 'absolute',
                left: '7.2%',
                top: '40.0%',
                width: '15.8%',
                height: '24%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                {qrCodeUrl ? (
                  <img
                    src={qrCodeUrl}
                    alt="Loyalty QR Code"
                    style={{
                      width: '85%',
                      height: '85%',
                      maxWidth: '90%',
                      maxHeight: '90%',
                      objectFit: 'contain',
                      borderRadius: '8px',
                      background: '#FFFFFF',
                    }}
                  />
                ) : (
                  <div style={{ width: '85%', height: '85%', background: '#f0f0f0', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#999', fontSize: '12px' }}>
                    Loading QR...
                  </div>
                )}
              </div>

              {/* 5. Visit Counter - VISITS: X / 3 */}
              <div style={{
                position: 'absolute',
                left: '49.2%',
                top: '44.7%',
                width: '6%',
                height: '6%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 'clamp(28px, 4.6vw, 52px)',
                fontWeight: '700',
                color: '#D4A017',
                fontFamily: 'Playfair Display, serif',
                textShadow: '0 2px 4px rgba(0,0,0,0.2)',
              }}>
                {stamps} / 3
              </div>

              {/* 6. Three Visit Circles - Checkmarks */}
              {stamps >= 1 && (
                <FiCheck
                  style={{
                    position: 'absolute',
                    left: '34.3%',
                    top: '56.3%',
                    transform: 'translate(-50%, -50%)',
                    color: '#FFFFFF',
                    strokeWidth: 3,
                    filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))',
                    width: getCheckmarkSize(),
                    height: getCheckmarkSize(),
                  }}
                />
              )}
              {stamps >= 2 && (
                <FiCheck
                  style={{
                    position: 'absolute',
                    left: '46.8%',
                    top: '56.3%',
                    transform: 'translate(-50%, -50%)',
                    color: '#FFFFFF',
                    strokeWidth: 3,
                    filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))',
                    width: getCheckmarkSize(),
                    height: getCheckmarkSize(),
                  }}
                />
              )}
              {stamps >= 3 && (
                <FiCheck
                  style={{
                    position: 'absolute',
                    left: '59.4%',
                    top: '56.3%',
                    transform: 'translate(-50%, -50%)',
                    color: '#FFFFFF',
                    strokeWidth: 3,
                    filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))',
                    width: getCheckmarkSize(),
                    height: getCheckmarkSize(),
                  }}
                />
              )}

              {/* 7. Reward Counter - Remaining visits */}
              <div style={{
                position: 'absolute',
                left: '70.2%',
                top: '57.3%',
                width: '7%',
                height: '6%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 'clamp(22px, 3.6vw, 40px)',
                fontWeight: '700',
                color: '#111111',
                fontFamily: 'Open Sans, sans-serif',
                textShadow: '0 1px 2px rgba(255,255,255,0.3)',
              }}>
                {rewardMessage}
              </div>
            </div>

            {/* ACTION BUTTONS */}
            <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', marginTop: '24px' }}>
              <button onClick={handleDownload} disabled={saving} style={{
                background: '#111111',
                color: '#FFFFFF',
                border: 'none',
                padding: '14px 32px',
                borderRadius: '12px',
                fontSize: '14px',
                fontWeight: '700',
                textTransform: 'uppercase',
                letterSpacing: '1.5px',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                cursor: saving ? 'not-allowed' : 'pointer',
                opacity: saving ? 0.7 : 1,
                transition: 'all 0.3s ease',
                fontFamily: 'Open Sans, sans-serif',
              }}>
                <FiDownload size={16} /> {saving ? 'Saving...' : 'SAVE CARD'}
              </button>
              <button onClick={handleRefresh} disabled={refreshing} style={{
                background: '#FFFFFF',
                color: '#111111',
                border: '1.5px solid #E5E5E5',
                padding: '14px 32px',
                borderRadius: '12px',
                fontSize: '14px',
                fontWeight: '600',
                textTransform: 'uppercase',
                letterSpacing: '1.5px',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                cursor: refreshing ? 'not-allowed' : 'pointer',
                opacity: refreshing ? 0.6 : 1,
                transition: 'all 0.3s ease',
                fontFamily: 'Open Sans, sans-serif',
              }}>
                <FiRefreshCw size={16} className={refreshing ? 'animate-spin' : ''} /> REFRESH
              </button>
            </div>

            {/* SUMMARY CARDS */}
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

            {/* HOW IT WORKS */}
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

            {/* VISIT HISTORY */}
            <div className="glass-card rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-black/5 flex items-center gap-2">
                <FiCalendar size={16} className="text-gold" />
                <h2 className="font-cormorant font-semibold text-xl text-black">Visit History</h2>
              </div>
              {profile?.recentVisits?.length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-gray-400">No visits yet. Your visits will appear here after your first scan.</p>
              ) : (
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
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Helper for responsive clamp sizing
function getCheckmarkSize() {
  if (typeof window === 'undefined') return '32px';
  const w = window.innerWidth;
  return `${Math.max(24, Math.min(42, w * 0.038))}px`;
}

export default MyRewards;