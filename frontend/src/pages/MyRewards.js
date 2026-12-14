import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { FiLogOut, FiDownload, FiRefreshCw, FiCheck, FiCalendar, FiGift, FiMaximize, FiX, FiChevronLeft, FiChevronRight, FiUserPlus } from 'react-icons/fi';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { useLoyaltyAuth } from '../context/LoyaltyAuthContext';
import { loyaltyApi } from '../utils/loyaltyApi';
import LoyaltyCard from '../components/LoyaltyCard';

const STAMPS_PER_REWARD = 3;
const EXPORT_WIDTH = 2400; // saved image is always 2400 x 1600 (HD), whatever the screen size
const HISTORY_PAGE_SIZE = 5;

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
  const [savingHistory, setSavingHistory] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [historyPage, setHistoryPage] = useState(1);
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

  const handleSaveHistory = async () => {
    setSavingHistory(true);
    try {
      const res = await loyaltyApi.getVisits().catch(() => null);
      const all = (res?.visits || profile?.recentVisits || []).slice().sort((a, b) => new Date(a.visitedAt) - new Date(b.visitedAt));
      if (!all.length) {
        toast.info('No visit history to download yet.');
        return;
      }

      const loadImageData = (src) => new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          try {
            const canvas = document.createElement('canvas');
            canvas.width = img.naturalWidth;
            canvas.height = img.naturalHeight;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0);
            resolve({ data: canvas.toDataURL('image/jpeg', 0.92), w: img.naturalWidth, h: img.naturalHeight });
          } catch {
            resolve(null);
          }
        };
        img.onerror = () => resolve(null);
        img.src = src;
      });

      const logo = await loadImageData('/logo/logo-dark.png');

      const doc = new jsPDF({ unit: 'pt', format: 'a4' });
      const pageW = doc.internal.pageSize.getWidth();
      const pageH = doc.internal.pageSize.getHeight();
      const margin = 40;
      const contentW = pageW - margin * 2;
      let y = 0;

      const write = (text, x, yy, { bold = false, size = 10, color = [40, 40, 40], align = 'left', maxWidth } = {}) => {
        doc.setFont('helvetica', bold ? 'bold' : 'normal');
        doc.setFontSize(size);
        doc.setTextColor(...color);
        doc.text(String(text ?? ''), x, yy, { align, maxWidth });
      };

      const drawPageFooter = () => {
        const totalPages = doc.internal.getNumberOfPages();
        for (let i = 1; i <= totalPages; i += 1) {
          doc.setPage(i);
          doc.setFillColor(31, 20, 6);
          doc.rect(0, pageH - 44, pageW, 44, 'F');
          doc.setFillColor(201, 150, 43);
          doc.rect(0, pageH - 44, pageW, 2, 'F');
          write('Extreme Beauty Lashes & Brows', margin, pageH - 24, { bold: true, size: 8.5, color: [246, 216, 115] });
          write('Royal Card support: +250 787 035 643  •  extremebeautyrw.com', margin, pageH - 12, { size: 7.5, color: [232, 215, 174] });
          write(`Page ${i} of ${totalPages}`, pageW - margin, pageH - 18, { size: 8, color: [232, 215, 174], align: 'right' });
        }
      };

      const drawTableHeader = () => {
        doc.setFillColor(250, 246, 238);
        doc.setDrawColor(230, 216, 191);
        doc.roundedRect(margin, y - 11, contentW, 24, 4, 4, 'FD');
        write('Date', margin + 10, y + 4, { bold: true, size: 9, color: [90, 70, 40] });
        write('Service', margin + 115, y + 4, { bold: true, size: 9, color: [90, 70, 40] });
        write('Type', margin + 330, y + 4, { bold: true, size: 9, color: [90, 70, 40] });
        write('Result', margin + 415, y + 4, { bold: true, size: 9, color: [90, 70, 40] });
        y += 28;
      };

      const newPageIfNeeded = (needed = 28) => {
        if (y + needed > pageH - 60) {
          doc.addPage();
          y = 48;
          drawTableHeader();
        }
      };

      // Header
      doc.setFillColor(31, 20, 6);
      doc.rect(0, 0, pageW, 96, 'F');
      doc.setFillColor(201, 150, 43);
      doc.rect(0, 96, pageW, 3, 'F');

      if (logo?.data) {
        const logoH = 38;
        const logoW = (logo.w / logo.h) * logoH;
        // place logo on a white pill for contrast
        doc.setFillColor(255, 255, 255);
        doc.roundedRect(margin, 22, logoW + 16, logoH + 14, 6, 6, 'F');
        doc.addImage(logo.data, 'JPEG', margin + 8, 29, logoW, logoH);
        const textX = margin + logoW + 34;
        write('Royal Card - Visit History', textX, 42, { bold: true, size: 16, color: [246, 216, 115] });
        write('Extreme Beauty Lashes & Brows', textX, 60, { size: 10, color: [232, 215, 174] });
      } else {
        write('Extreme Beauty Lashes & Brows', margin, 38, { bold: true, size: 18, color: [246, 216, 115] });
        write('Royal Card - Visit History', margin, 60, { size: 11, color: [232, 215, 174] });
      }
      write(`Generated ${new Date().toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })}`, pageW - margin, 76, { size: 9, color: [232, 215, 174], align: 'right' });

      // Member info
      y = 128;
      write(fullName, margin, y, { bold: true, size: 15, color: [31, 20, 6] });
      y += 20;
      write(`Member ID: ${membershipId}`, margin, y, { size: 10, color: [90, 90, 90] });
      write(`Member since: ${memberSince}`, margin + 220, y, { size: 10, color: [90, 90, 90] });

      // Stats boxes (placed below member info with clear gap)
      y += 22;
      const stats = [
        ['Total visits', String(visitCount)],
        ['Rewards available', String(freeRewards)],
        ['Rewards redeemed', String(rewardsRedeemed)],
      ];
      const boxGap = 10;
      const boxW = (contentW - boxGap * 2) / 3;
      const boxH = 58;
      stats.forEach(([label, value], i) => {
        const x = margin + i * (boxW + boxGap);
        doc.setFillColor(251, 248, 242);
        doc.setDrawColor(230, 216, 191);
        doc.roundedRect(x, y, boxW, boxH, 8, 8, 'FD');
        write(value, x + 16, y + 24, { bold: true, size: 20, color: [160, 122, 58] });
        write(label, x + 16, y + 42, { size: 9, color: [90, 90, 90] });
      });

      y += boxH + 28;
      write('Visit history', margin, y, { bold: true, size: 13, color: [31, 20, 6] });
      write(`${all.length} visit${all.length === 1 ? '' : 's'}`, pageW - margin, y, { size: 9, color: [110, 110, 110], align: 'right' });
      y += 20;
      drawTableHeader();

      all.forEach((v) => {
        newPageIfNeeded(28);
        const d = new Date(v.visitedAt);
        const date = d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
        const service = v.service || (v.kind === 'redemption' ? 'Free service' : 'Visit');
        const type = v.kind === 'redemption' ? 'Redemption' : 'Paid visit';
        const result = v.kind === 'redemption' ? 'Free service redeemed' : (v.rewardEarned ? 'Reward earned (+1 stamp)' : '+1 stamp');
        write(date, margin + 10, y + 4, { size: 9, color: [50, 50, 50] });
        write(service, margin + 115, y + 4, { size: 9, color: [30, 30, 30], maxWidth: 200 });
        write(type, margin + 330, y + 4, { size: 9, color: v.kind === 'redemption' ? [138, 102, 40] : [70, 70, 70] });
        write(result, margin + 415, y + 4, { size: 9, color: v.rewardEarned || v.kind === 'redemption' ? [138, 102, 40] : [70, 70, 70], maxWidth: contentW - 425 });
        doc.setDrawColor(235, 230, 220);
        doc.line(margin, y + 12, pageW - margin, y + 12);
        y += 26;
      });

      drawPageFooter();

      doc.save(`extreme-beauty-visit-history-${membershipId || 'card'}.pdf`);
      toast.success('Visit history downloaded');
    } catch (e) {
      console.error('Visit history PDF save failed:', e);
      toast.error('Could not download visit history. Please try again.');
    } finally {
      setSavingHistory(false);
    }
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
  const handleSwitchCard = () => { logout(); navigate('/login-rewards'); };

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

  const visits = profile?.recentVisits || [];
  const totalHistoryPages = Math.max(1, Math.ceil(visits.length / HISTORY_PAGE_SIZE));
  const safeHistoryPage = Math.min(historyPage, totalHistoryPages);
  const pageVisits = visits.slice((safeHistoryPage - 1) * HISTORY_PAGE_SIZE, safeHistoryPage * HISTORY_PAGE_SIZE);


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
          <div className="flex flex-col items-end gap-2 shrink-0 mt-1">
            <button onClick={handleSwitchCard} className="text-gray-500 hover:text-[#8a6628] text-sm flex items-center gap-1 bg-transparent border-none cursor-pointer">
              <FiUserPlus size={15} aria-hidden="true" /> Use another card
            </button>
            <button onClick={handleLogout} className="text-gray-400 hover:text-[#8a6628] text-sm flex items-center gap-1 bg-transparent border-none cursor-pointer">
              <FiLogOut size={15} aria-hidden="true" /> Close card
            </button>
          </div>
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
                  <p className={`font-semibold text-[1.65rem] leading-none ${highlight ? 'text-[#a07a3a]' : 'text-black'}`}>{value}</p>
                  <p className="text-[0.7rem] uppercase tracking-[1.5px] text-gray-600 mt-1">{text}</p>
                </div>
              ))}
            </div>

            {/* How it works: the three steps, following the member's own progress */}
            <section className="glass-card rounded-2xl p-5 sm:p-6" aria-labelledby="how-title">
              <div className="flex items-start justify-between gap-3 mb-5">
                <div>
                  <p className="text-[0.62rem] tracking-[2.5px] uppercase text-[#8a6628] font-semibold m-0">Visit 3 times, the 4th is free</p>
                  <h2 id="how-title" className="font-cormorant font-semibold text-2xl text-black m-0 mt-0.5">How it works</h2>
                </div>
                <p className={`m-0 text-xs px-3 py-1.5 rounded-full shrink-0 ${rewardReady ? 'font-semibold text-[#8a6628] bg-[#f6e39a]/60' : 'text-gray-700 bg-black/[0.04]'}`}>
                  {rewardReady ? 'Free service ready' : <><span className="font-semibold text-black">{stamps}/{STAMPS_PER_REWARD}</span> stamps</>}
                </p>
              </div>

              <div className="mb-5">
                <div className="flex items-center justify-between gap-3 text-[0.68rem] font-semibold uppercase tracking-[1.2px] text-gray-500 mb-2">
                  <span>Your progress</span>
                  <span className="text-[#8a6628]">{rewardReady ? 'Reward unlocked' : `${plural(remaining, 'visit')} to go`}</span>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {Array.from({ length: STAMPS_PER_REWARD + 1 }).map((_, i) => {
                    const isFree = i === STAMPS_PER_REWARD;
                    const done = !isFree && (rewardReady ? i < STAMPS_PER_REWARD : i < stamps);
                    const activeFree = isFree && rewardReady;
                    return (
                      <div key={i} className={`h-2.5 rounded-full ${activeFree ? 'bg-[#1f1406] ring-2 ring-[#e6c96a]' : done ? 'bg-gradient-to-r from-[#d9b24a] to-[#b68a3a]' : 'bg-black/[0.08]'}`} aria-hidden="true" />
                    );
                  })}
                </div>
                <div className="mt-2 grid grid-cols-4 gap-2 text-[0.62rem] text-center text-gray-500 font-semibold">
                  <span>Visit 1</span><span>Visit 2</span><span>Visit 3</span><span className={rewardReady ? 'text-[#8a6628]' : ''}>4th free</span>
                </div>
              </div>

              <ol className="grid grid-cols-1 md:grid-cols-3 gap-3 list-none p-0 m-0">
                {[
                  { icon: FiMaximize, title: 'Show your QR code', text: 'Our team scans your card at each visit.', state: 'info' },
                  {
                    icon: FiCheck,
                    title: 'Collect 3 stamps',
                    text: rewardReady
                      ? 'Your 3 visits are complete. Your free service is waiting.'
                      : `${plural(remaining, 'more visit')} to unlock your free service.`,
                    state: rewardReady ? 'done' : 'current',
                    progress: rewardReady ? STAMPS_PER_REWARD : stamps,
                  },
                  { icon: FiGift, title: 'Enjoy a free service', text: 'Your 4th visit is free. Redeem it, then a new card starts.', state: rewardReady ? 'current' : 'todo' },
                ].map((s, i) => {
                  const Icon = s.icon;
                  const current = s.state === 'current';
                  const done = s.state === 'done';
                  return (
                    <li key={s.title} className={`relative rounded-2xl border p-4 flex md:flex-col gap-3 md:gap-3 ${current ? 'border-[#d9b24a] bg-gradient-to-b from-[#fbf3dc] to-white shadow-[0_10px_28px_rgba(160,122,58,0.14)]' : done ? 'border-[#d9b24a]/40 bg-[#fbf8ef]' : 'border-black/[0.06] bg-white/70'}`}>
                      <div className="flex items-center gap-2.5 shrink-0 md:w-full">
                        <span className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${current || done ? 'bg-[#1f1406] text-[#f6d873]' : 'bg-[#b68a3a]/12 text-[#8a6628]'}`} aria-hidden="true">
                          <Icon size={18} />
                        </span>
                        <div className="hidden md:flex items-center justify-between gap-2 flex-1">
                          <span className="text-[0.62rem] font-bold uppercase tracking-[1.5px] text-gray-400">Step {i + 1}</span>
                          {current && <span className="text-[0.56rem] font-bold uppercase tracking-wider text-[#8a6628] bg-[#f6e39a]/70 px-2 py-1 rounded-full whitespace-nowrap">You are here</span>}
                          {done && <span className="text-[0.56rem] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-1 rounded-full whitespace-nowrap">Completed</span>}
                        </div>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-[0.95rem] font-semibold text-black m-0">{s.title}</p>
                          <span className="md:hidden text-[0.62rem] font-bold uppercase tracking-[1.2px] text-gray-400 shrink-0">Step {i + 1}</span>
                        </div>
                        {(current || done) && (
                          <span className={`md:hidden inline-flex mt-1.5 text-[0.56rem] font-bold uppercase tracking-wider px-2 py-1 rounded-full ${current ? 'text-[#8a6628] bg-[#f6e39a]/70' : 'text-emerald-700 bg-emerald-50'}`}>
                            {current ? 'You are here' : 'Completed'}
                          </span>
                        )}
                        <p className="text-[0.82rem] text-gray-600 m-0 mt-2 leading-relaxed">{s.text}</p>
                        {s.progress !== undefined && (
                          <div className="flex gap-1.5 mt-3" aria-label={`${s.progress} of ${STAMPS_PER_REWARD} stamps`}>
                            {Array.from({ length: STAMPS_PER_REWARD }).map((_, k) => (
                              <span key={k} className={`h-1.5 flex-1 rounded-full ${k < s.progress ? 'bg-gradient-to-r from-[#d9b24a] to-[#b68a3a]' : 'bg-black/[0.08]'}`} />
                            ))}
                          </div>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>

            {/* Visit history: newest first, 2-3 per row, 6 per page */}
            <section className="glass-card rounded-2xl overflow-hidden" aria-labelledby="history-title">
              <div className="px-5 sm:px-6 py-4 border-b border-black/5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded-full bg-[#b68a3a]/12 text-[#8a6628] flex items-center justify-center" aria-hidden="true"><FiCalendar size={16} /></span>
                  <div>
                    <h2 id="history-title" className="font-cormorant font-semibold text-2xl text-black m-0">Visit history</h2>
                    <p className="text-xs text-gray-500 m-0 mt-0.5">Your latest visits, rewards and redemptions</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {visits.length > 0 && (
                    <span className="text-xs font-semibold text-gray-700 bg-black/[0.04] px-3 py-1.5 rounded-full">{plural(visits.length, 'visit')}</span>
                  )}
                  <button type="button" onClick={handleSaveHistory} disabled={savingHistory || visits.length === 0} className="inline-flex items-center gap-1.5 rounded-lg border border-[#d9b24a]/60 bg-white px-3 py-1.5 text-xs font-semibold text-[#1f1406] hover:bg-[#fbf3dc] disabled:opacity-50 disabled:cursor-not-allowed">
                    <FiDownload size={13} aria-hidden="true" />
                    {savingHistory ? 'Saving…' : 'Download PDF'}
                  </button>
                </div>
              </div>

              {visits.length ? (
                <>
                  <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                    {pageVisits.map((v) => {
                      const redeemed = v.kind === 'redemption';
                      const d = new Date(v.visitedAt);
                      return (
                        <article key={v._id} className={`rounded-2xl border p-4 ${redeemed ? 'border-[#d9b24a]/50 bg-gradient-to-b from-[#fbf3dc] to-white' : 'border-black/[0.06] bg-white/80'}`}>
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className={`w-12 h-12 rounded-xl flex flex-col items-center justify-center shrink-0 leading-none ${redeemed ? 'bg-[#1f1406] text-[#f6d873]' : 'bg-[#f6f1e8] border border-black/[0.06] text-black'}`}>
                                <span className="text-base font-bold">{d.getDate()}</span>
                                <span className={`text-[0.58rem] uppercase tracking-wider mt-0.5 ${redeemed ? 'text-[#f6d873]/80' : 'text-gray-500'}`}>{d.toLocaleDateString('en-US', { month: 'short' })}</span>
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-black m-0 truncate">{redeemed ? 'Free service redeemed' : v.service}</p>
                                <p className="text-xs text-gray-500 m-0 mt-0.5">{d.toLocaleDateString('en-US', { weekday: 'short', year: 'numeric' })}</p>
                              </div>
                            </div>
                            {redeemed ? (
                              <span className="inline-flex items-center gap-1 text-[0.58rem] font-semibold uppercase tracking-wider text-[#f6d873] bg-[#1f1406] px-2 py-1 rounded-full shrink-0"><FiGift size={10} aria-hidden="true" /> Redeemed</span>
                            ) : v.rewardEarned ? (
                              <span className="inline-flex items-center gap-1 text-[0.58rem] font-semibold uppercase tracking-wider text-amber-800 bg-amber-50 border border-amber-200 px-2 py-1 rounded-full shrink-0"><FiGift size={10} aria-hidden="true" /> Reward</span>
                            ) : (
                              <span className="w-6 h-6 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0" title="Stamp added" aria-label="Stamp added"><FiCheck size={13} strokeWidth={3} /></span>
                            )}
                          </div>
                          <div className="mt-3 flex items-center justify-between gap-2 text-xs">
                            <p className="m-0 text-gray-600 truncate">{redeemed ? (v.service ? v.service : 'Free service') : '+1 stamp added'}</p>
                            <p className="m-0 text-gray-400 shrink-0">{d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</p>
                          </div>
                        </article>
                      );
                    })}
                  </div>

                  {totalHistoryPages > 1 && (
                    <div className="px-5 sm:px-6 py-4 border-t border-black/5 flex items-center justify-between gap-3">
                      <p className="text-xs text-gray-500 m-0">Page {safeHistoryPage} of {totalHistoryPages}</p>
                      <div className="flex items-center gap-2">
                        <button type="button" onClick={() => setHistoryPage((p) => Math.max(1, p - 1))} disabled={safeHistoryPage === 1} className="inline-flex items-center gap-1 rounded-lg border border-black/10 bg-white px-3 py-2 text-xs font-semibold text-gray-700 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-black/[0.02]">
                          <FiChevronLeft size={14} aria-hidden="true" /> Prev
                        </button>
                        <button type="button" onClick={() => setHistoryPage((p) => Math.min(totalHistoryPages, p + 1))} disabled={safeHistoryPage === totalHistoryPages} className="inline-flex items-center gap-1 rounded-lg border border-black/10 bg-white px-3 py-2 text-xs font-semibold text-gray-700 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-black/[0.02]">
                          Next <FiChevronRight size={14} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="px-6 py-10 text-center">
                  <span className="w-12 h-12 rounded-full bg-[#b68a3a]/12 text-[#8a6628] flex items-center justify-center mx-auto mb-3" aria-hidden="true"><FiCalendar size={20} /></span>
                  <p className="text-sm font-semibold text-black m-0">No visits yet</p>
                  <p className="text-sm text-gray-600 m-0 mt-1">Show your QR code at your next appointment and your visits will appear here.</p>
                  <Link to="/booking" className="inline-block mt-4 text-sm font-semibold text-[#8a6628] hover:underline">Book an appointment</Link>
                </div>
              )}
            </section>

            <div className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <p className="text-[0.62rem] tracking-[2px] uppercase text-[#8a6628] font-semibold m-0">Different card</p>
                <p className="text-sm text-gray-700 m-0 mt-1">Want to view another Royal Card? Close this one and enter the other email.</p>
              </div>
              <button type="button" onClick={handleSwitchCard} className={`${actionBtn} border-black/10 text-black bg-white hover:bg-[#faf8f4] sm:shrink-0`}>
                <FiUserPlus size={15} aria-hidden="true" /> View another card
              </button>
            </div>
          </div>
        )}
      </div>

      {member && (
        <footer className="border-t border-[#d9b24a]/20 bg-[#030712] px-4 py-3 text-[#e8d7ae]">
          <div className="max-w-[1100px] mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-[0.72rem]">
            <p className="m-0 flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-cormorant text-base font-semibold text-[#f6d873]">Extreme Beauty</span>
              <span className="text-white/25 hidden sm:inline" aria-hidden="true">•</span>
              <span>Royal Card support: <a href="tel:+250787035643" className="text-[#f6d873] hover:underline">+250 787 035 643</a></span>
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <Link to="/booking" className="text-[#f6d873] font-semibold hover:underline">Book</Link>
              <Link to="/contact" className="hover:text-white">Contact</Link>
              <a href="https://www.extremebeautyrw.com" target="_blank" rel="noreferrer" className="text-white/50 hover:text-white">extremebeautyrw.com</a>
            </div>
          </div>
        </footer>
      )}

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
