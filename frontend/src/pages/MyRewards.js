import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { FiLogOut, FiDownload, FiRefreshCw, FiCheck, FiCalendar, FiGift, FiMaximize, FiX } from 'react-icons/fi';
import html2canvas from 'html2canvas';
import { useLoyaltyAuth } from '../context/LoyaltyAuthContext';
import { loyaltyApi } from '../utils/loyaltyApi';
import LoyaltyCard from '../components/LoyaltyCard';

const STAMPS_PER_REWARD = 3;
const EXPORT_WIDTH = 2400; // saved image is always 2400 x 1600 (HD), whatever the screen size

const formatDate = (d) => (d ? new Date(d).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
// html2canvas measures text baselines with a hidden <div><span/><img/></div> it adds to <body>.
// Tailwind's preflight makes that <img> display:block, which pushes every line of text down in the
// saved image. This rule (added only while saving) restores the inline image html2canvas expects.
const H2C_BASELINE_FIX = 'body > div[style*="visibility: hidden"] > img { display: inline !important; }';

const actionBtn = 'inline-flex items-center justify-center gap-1.5 rounded-xl border px-2 py-2.5 text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors disabled:opacity-60 disabled:cursor-not-allowed sm:px-5 sm:py-3 sm:text-sm';
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

const MyRewards = () => {
  const { member, loading: authLoading, logout, refreshMember } = useLoyaltyAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [card, setCard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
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

  // Pick up new stamps automatically when the member comes back to the tab (e.g. right after a scan).
  useEffect(() => {
    const onVisible = () => { if (document.visibilityState === 'visible') load(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [load]);

  useEffect(() => {
    if (!qrOpen) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setQrOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [qrOpen]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshMember().catch(() => {});
    await load();
  };

  const handleSave = async () => {
    const el = cardRef.current;
    if (!el) return;
    setSaving(true);
    try {
      // Wait for the card fonts (Montserrat, Great Vibes...) so the image matches the screen.
      if (document.fonts?.ready) await document.fonts.ready;
      const fix = document.createElement('style');
      fix.textContent = H2C_BASELINE_FIX;
      document.head.appendChild(fix);
      const rect = el.getBoundingClientRect();
      let canvas;
      try {
        canvas = await html2canvas(el, {
          scale: EXPORT_WIDTH / rect.width,
          backgroundColor: null,
          useCORS: true,
          logging: false,
          width: Math.ceil(rect.width),
          height: Math.ceil(rect.height),
          scrollX: -window.scrollX,
          scrollY: -window.scrollY,
          windowWidth: document.documentElement.clientWidth,
          windowHeight: document.documentElement.clientHeight,
        });
      } finally {
        fix.remove();
      }
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('empty image');
      const fileName = `extreme-beauty-loyalty-${card?.membershipId || member?.membershipId || 'card'}.png`;
      const file = new File([blob], fileName, { type: 'image/png' });

      // Phones: the share sheet offers "Save Image" (iOS Safari ignores download links).
      const isTouch = window.matchMedia('(pointer: coarse)').matches;
      if (isTouch && navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: 'My Extreme Beauty loyalty card' });
        } catch (err) {
          if (err.name !== 'AbortError') throw err;
        }
        return;
      }

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.download = fileName;
      link.href = url;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success('Card saved');
    } catch (e) {
      toast.error('Could not save the card. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => { logout(); navigate('/'); };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-gray-300 border-t-gold rounded-full animate-spin" role="status" aria-label="Loading" />
      </div>
    );
  }

  if (!member) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8f5f1] px-4">
        <div className="glass-card rounded-2xl p-8 text-center max-w-md w-full">
          <h1 className="font-cormorant font-bold text-3xl text-black mb-2">Extreme Beauty Rewards</h1>
          <p className="text-gray-600 mb-6 text-sm">Get your free digital loyalty card. Visit 3 times, get the 4th free.</p>
          <Link to="/join-rewards" className="btn-primary w-full inline-flex justify-center">Create My Card</Link>
          <Link to="/login-rewards" className="block mt-3 text-sm text-gold hover:underline">I already have a card</Link>
        </div>
      </div>
    );
  }

  const m = profile?.member || member;
  const fullName = m.fullName || m.name || [m.firstName, m.lastName].filter(Boolean).join(' ') || 'Valued Client';
  const firstName = m.firstName || fullName.split(' ')[0];
  const stamps = Math.min(m.stamps ?? card?.stamps ?? 0, STAMPS_PER_REWARD);
  const freeRewards = m.freeRewards ?? card?.freeRewards ?? 0;
  const visitCount = m.visitCount ?? card?.visitCount ?? 0;
  const rewardsRedeemed = m.rewardsRedeemed ?? card?.rewardsRedeemed ?? 0;
  const membershipId = m.membershipId || card?.membershipId || '—';
  const memberSince = formatDate(m.createdAt) || '—';
  const qrCodeUrl = card?.qrCode || m.qrCode;
  // The backend resets stamps to 0 and adds a free reward at the 3rd visit, so "ready" = unredeemed rewards.
  // Shrink long names so no word is split across lines in the narrow column beside the face.
  const longestWord = Math.max(...fullName.split(/\s+/).map((w) => w.length));
  const nameSize = Math.min(3.4, 21 / (0.58 * longestWord));
  const rewardReady = freeRewards > 0;
  const remaining = STAMPS_PER_REWARD - stamps;
  const statusText = rewardReady
    ? (freeRewards > 1
      ? `${plural(freeRewards, 'free service')} waiting — redeem one per visit`
      : 'Your free service is waiting — redeem it on your next visit')
    : `${plural(remaining, 'visit')} to your free service`;


  return (
    <div className="min-h-screen bg-[#f6f1e8] py-10 px-4">
      <div className="max-w-[760px] mx-auto">
        {/* Header */}
        <header className="flex items-start justify-between gap-4 mb-6">
          <div>
            <p className="text-[0.7rem] tracking-[3px] uppercase text-[#8a6628] font-semibold">Extreme Beauty Rewards</p>
            <h1 className="font-cormorant font-bold text-3xl text-[#1f1a14]">My Loyalty Card</h1>
            <p className="text-gray-600 text-sm mt-1">Welcome back, {firstName}. Show your QR code at every visit.</p>
          </div>
          <button onClick={handleLogout} className="text-gray-500 hover:text-[#8a6628] text-sm flex items-center gap-1 bg-transparent border-none cursor-pointer shrink-0 mt-1">
            <FiLogOut size={15} aria-hidden="true" /> Sign out
          </button>
        </header>

        {loading ? (
          <div className="flex justify-center py-20">
            <div className="w-8 h-8 border-2 border-[#e6d8bf] border-t-[#b68a3a] rounded-full animate-spin" role="status" aria-label="Loading your card" />
          </div>
        ) : (
          <div className="space-y-6">
            {/* Reward banner */}
            {rewardReady && (
              <div className="flex items-center gap-3 rounded-xl border border-[#d9b24a]/50 bg-gradient-to-r from-[#fbefb0] to-[#f1d98a] px-4 py-3 text-[#2a1a07]" role="status">
                <span className="w-9 h-9 rounded-full bg-[#2a1a07] text-[#f6e39a] flex items-center justify-center shrink-0"><FiGift size={18} aria-hidden="true" /></span>
                <p className="text-sm">
                  <span className="font-semibold">
                    {freeRewards > 1
                      ? `You have ${plural(freeRewards, 'free service')} waiting.`
                      : 'Your 3 visits are complete. Your next visit is FREE!'}
                  </span>{' '}
                  {freeRewards > 1
                    ? 'Show your QR code at each visit to redeem them.'
                    : 'Show your QR code when you arrive to redeem it.'}
                </p>
              </div>
            )}

            {/* Fixed display size: at most 600 x 400 px, smaller on phones (always 3:2) */}
            <div className="w-full max-w-[600px] mx-auto">
            <LoyaltyCard
              ref={cardRef}
              fullName={fullName}
              membershipId={membershipId}
              qrCodeUrl={qrCodeUrl}
              stamps={stamps}
              stampsPerReward={STAMPS_PER_REWARD}
              freeRewards={freeRewards}
            />
            </div>

            {/* Actions */}
            {/* One compact row on phones (short labels), full labels from sm up */}
            <div className="grid grid-cols-3 gap-2 max-w-[600px] mx-auto sm:flex sm:justify-center sm:gap-3">
              <button onClick={() => setQrOpen(true)} disabled={!qrCodeUrl} className={`${actionBtn} bg-[#1f1406] text-[#f6d873] border-[#1f1406] hover:bg-[#3a2a0d]`}>
                <FiMaximize size={15} aria-hidden="true" className="shrink-0" />
                <span className="sm:hidden">QR code</span><span className="hidden sm:inline">Show QR code</span>
              </button>
              <button onClick={handleSave} disabled={saving} className={`${actionBtn} bg-white text-[#1f1406] border-[#d9b24a] hover:bg-[#fbf3dc]`}>
                <FiDownload size={15} aria-hidden="true" className="shrink-0" />
                {saving ? <span>{'Saving\u2026'}</span> : <><span className="sm:hidden">Save</span><span className="hidden sm:inline">Save card</span></>}
              </button>
              <button onClick={handleRefresh} disabled={refreshing} aria-label="Refresh card" className={`${actionBtn} bg-white text-[#1f1406] border-[#e6d8bf] hover:bg-[#fbf3dc]`}>
                <FiRefreshCw size={15} aria-hidden="true" className={`shrink-0 ${refreshing ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>

            {/* Summary */}
            <div className="grid grid-cols-3 gap-3">
              {[
                [visitCount, 'Total visits', false],
                [freeRewards, 'Rewards available', rewardReady],
                [rewardsRedeemed, 'Rewards redeemed', false],
              ].map(([value, text, highlight]) => (
                <div key={text} className="glass-card rounded-xl p-4 text-center">
                  <p className={`font-cormorant font-bold text-3xl ${highlight ? 'text-[#a07a3a]' : 'text-black'}`}>{value}</p>
                  <p className="text-[0.7rem] uppercase tracking-[1.5px] text-gray-600 mt-1">{text}</p>
                </div>
              ))}
            </div>

            {/* How it works */}
            <section className="glass-card rounded-xl p-5">
              <h2 className="font-cormorant font-semibold text-xl text-black mb-3">How it works</h2>
              <ol className="space-y-3 list-none p-0 m-0">
                {[
                  ['Show your QR code', 'At each visit, our team scans your card.'],
                  ['Collect 3 stamps', 'Every completed service earns one stamp.'],
                  ['Enjoy a free service', 'After 3 visits, your 4th service is on us.'],
                ].map(([title, text], i) => (
                  <li key={title} className="flex gap-3">
                    <span className="w-6 h-6 rounded-full bg-[#b68a3a]/15 text-[#8a6628] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5" aria-hidden="true">{i + 1}</span>
                    <div>
                      <p className="text-sm font-medium text-black">{title}</p>
                      <p className="text-sm text-gray-600">{text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            {/* Visit history */}
            <section className="glass-card rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-black/5 flex items-center gap-2">
                <FiCalendar size={16} className="text-[#b68a3a]" aria-hidden="true" />
                <h2 className="font-cormorant font-semibold text-xl text-black">Visit history</h2>
              </div>
              {profile?.recentVisits?.length ? (
                <ul className="divide-y divide-black/5 list-none p-0 m-0">
                  {profile.recentVisits.map((v) => (
                    <li key={v._id} className="px-5 py-3 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium text-black">{v.kind === 'redemption' ? 'Free service redeemed' : v.service}</p>
                        <p className="text-xs text-gray-600 mt-0.5">{formatDate(v.visitedAt)}</p>
                      </div>
                      {v.kind === 'redemption'
                        ? <span className="text-[0.65rem] font-semibold uppercase tracking-wider text-[#f6d873] bg-[#1f1406] px-2 py-1 rounded-full">Redeemed</span>
                        : v.rewardEarned && <span className="text-[0.65rem] font-semibold uppercase tracking-wider text-amber-800 bg-amber-50 px-2 py-1 rounded-full">Free reward earned</span>}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="px-5 py-8 text-center text-sm text-gray-600">No visits yet. Your visits will appear here after your first scan.</p>
              )}
            </section>
          </div>
        )}
      </div>

      {/* Full-screen QR for fast scanning at the counter */}
      {qrOpen && qrCodeUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Membership QR code"
          onClick={() => setQrOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4"
        >
          <div onClick={(e) => e.stopPropagation()} className="relative bg-white rounded-2xl p-6 w-full max-w-sm text-center shadow-2xl">
            <button onClick={() => setQrOpen(false)} autoFocus aria-label="Close" className="absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center text-gray-500 hover:bg-gray-100 bg-transparent border-none cursor-pointer">
              <FiX size={20} />
            </button>
            <p className="text-[0.7rem] tracking-[3px] uppercase text-[#8a6628] font-semibold">Extreme Beauty Rewards</p>
            <p className="font-cormorant font-bold text-2xl text-black mt-1">{fullName}</p>
            <p className="text-sm text-gray-600 tabular-nums">{membershipId}</p>
            <img src={qrCodeUrl} alt="Membership QR code" className="w-full max-w-[300px] aspect-square mx-auto my-5 block" />
            <p className="text-sm text-gray-600">{statusText}. Turn up your screen brightness for a faster scan.</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyRewards;
