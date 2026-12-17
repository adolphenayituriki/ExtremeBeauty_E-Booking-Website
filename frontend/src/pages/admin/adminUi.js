import React from 'react';
import { FiCheck, FiGift } from 'react-icons/fi';

// Shared building blocks for the admin pages: one look (gold + deep brown) across the dashboard.

export const STAMPS_PER_REWARD = 3;

export const SERVICES = [
  'Microblading Eyebrows', 'Ombré, microshading', 'Hybrid / Combination Brows', 'Brows Lamination',
  'Lash Lift', 'Classic Set', 'Hybrid Set', 'Volume Set', 'Mega Volume Set', 'Wispy Sets',
  'Lash Removal', 'Eyebrows Retouch', 'Lipbrush', 'Other',
];

export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
export const fmtDateTime = (d) => (d ? new Date(d).toLocaleString('en-US', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—');

export const timeAgo = (d) => {
  if (!d) return 'Never';
  const s = Math.round((Date.now() - new Date(d).getTime()) / 1000);
  if (s < 60) return 'Just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const days = Math.round(h / 24);
  if (days < 30) return `${days} day${days === 1 ? '' : 's'} ago`;
  return fmtDate(d);
};

export const fullNameOf = (m) => m?.fullName || [m?.firstName, m?.lastName].filter(Boolean).join(' ') || 'Member';
export const initialsOf = (m) => ((m?.firstName?.[0] || '') + (m?.lastName?.[0] || '')).toUpperCase() || 'M';

/**
 * Reads whatever the camera found on a customer's card. The card QR holds a link like
 * https://site/admin/loyalty/scan?token=...&mid=EBR-0001, but older cards or typed codes may be
 * JSON ({ token, membershipId }), a bare membership ID, or a bare token.
 */
export const parseCardCode = (raw) => {
  const text = String(raw || '').trim();
  if (!text) return null;
  try {
    const url = new URL(text);
    const token = url.searchParams.get('token');
    const mid = url.searchParams.get('mid');
    if (token || mid) return { qrToken: token || undefined, membershipId: mid || undefined };
  } catch { /* not a URL */ }
  try {
    const parsed = JSON.parse(text);
    if (parsed && (parsed.token || parsed.membershipId)) return { qrToken: parsed.token, membershipId: parsed.membershipId };
  } catch { /* not JSON */ }
  if (/^EBR-\d+$/i.test(text)) return { membershipId: text.toUpperCase() };
  return { qrToken: text };
};

export const Avatar = ({ member, size = 'md', dark = true }) => {
  const sz = size === 'lg' ? 'w-12 h-12 text-sm' : size === 'sm' ? 'w-8 h-8 text-[0.62rem]' : 'w-10 h-10 text-[0.7rem]';
  return (
    <div className={`${sz} rounded-full flex items-center justify-center font-semibold shrink-0 ${dark ? 'bg-[#111111] text-[#d4b896] ring-2 ring-[#b8956a]/40' : 'bg-white/10 text-white border border-white/20'}`}>
      {initialsOf(member)}
    </div>
  );
};

export const StatusBadge = ({ status }) => (
  <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wider rounded-full ${status === 'active' ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' : 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'}`}>
    <span className={`w-1.5 h-1.5 rounded-full ${status === 'active' ? 'bg-emerald-500' : 'bg-rose-500'}`} />
    {status === 'active' ? 'Active' : 'Suspended'}
  </span>
);

export const RewardBadge = ({ count }) => (count > 0 ? (
  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gradient-to-r from-[#ecdfcb] to-[#d4b896] text-[#3d3d3d] ring-1 ring-[#b8956a]/60 text-[0.62rem] font-bold uppercase tracking-wider whitespace-nowrap">
    <FiGift size={11} /> {count} free
  </span>
) : null);

/** Stamp progress: 3 stamp circles + the gift that lights up when a reward is ready. */
export const StampProgress = ({ stamps = 0, freeRewards = 0, size = 'sm' }) => {
  const box = size === 'lg' ? 'w-11 h-11' : size === 'md' ? 'w-8 h-8' : 'w-5 h-5';
  const icon = size === 'lg' ? 18 : size === 'md' ? 14 : 10;
  const shownStamps = freeRewards > 0 ? STAMPS_PER_REWARD : Math.min(stamps, STAMPS_PER_REWARD);
  return (
    <div className="flex items-center gap-1.5" role="img" aria-label={`${shownStamps} of ${STAMPS_PER_REWARD} stamps${freeRewards > 0 ? `, ${freeRewards} free reward ready for the next visit` : ''}`}>
      {Array.from({ length: STAMPS_PER_REWARD }, (_, i) => {
        const filled = i < shownStamps;
        return (
          <span key={i} aria-hidden="true" className={`${box} rounded-full flex items-center justify-center ${filled ? 'bg-gradient-to-b from-[#c9a96e] to-[#a68560] text-white shadow-sm' : 'bg-white border-2 border-dashed border-gray-300 text-gray-300'}`}>
            {filled ? <FiCheck size={icon} strokeWidth={3} /> : size === 'sm' ? null : <span className="text-[0.65rem] font-bold">{i + 1}</span>}
          </span>
        );
      })}
      <span aria-hidden="true" className={`${box} rounded-full flex items-center justify-center ${freeRewards > 0 ? 'bg-[#111111] text-[#e3cfae] ring-2 ring-[#d4b896]' : 'bg-gray-100 text-gray-300'}`}>
        <FiGift size={icon} />
      </span>
    </div>
  );
};

// compact: one short row (icon, number, label) instead of a tall card.
export const StatCard = ({ icon, label, value, hint, accent = false, compact = false, as: Tag = 'div', ...rest }) => {
  if (compact) {
    return (
      <Tag {...rest} title={hint} className={`rounded-xl px-3 py-2.5 border text-left w-full min-w-0 flex items-center gap-2.5 transition-colors ${accent ? 'bg-[#111111] text-white border-[#111111]' : 'bg-white border-black/[0.06] hover:border-[#b8956a]/50'}`}>
        <span className={`hidden sm:flex w-8 h-8 rounded-lg items-center justify-center shrink-0 ${accent ? 'bg-[#d4b896] text-[#111111]' : 'bg-[#f3ece2] text-[#7a5d3b]'}`}>{icon}</span>
        <span className={`font-cormorant font-bold text-2xl leading-none shrink-0 ${accent ? 'text-[#e3cfae]' : 'text-black'}`}>{value}</span>
        <span className="min-w-0">
          <span className={`block text-[0.78rem] font-semibold leading-tight truncate ${accent ? 'text-white' : 'text-gray-700'}`}>{label}</span>
          {hint && <span className={`hidden sm:block text-[0.68rem] leading-tight truncate ${accent ? 'text-white/70' : 'text-gray-500'}`}>{hint}</span>}
        </span>
      </Tag>
    );
  }
  return (
    <Tag {...rest} className={`group relative overflow-hidden rounded-2xl p-4 sm:p-5 border text-left w-full flex flex-col transition-all duration-300 ${accent ? 'bg-gradient-to-br from-[#111111] to-[#2b2b2b] text-white border-[#2b2b2b]' : 'bg-white border-black/[0.06] hover:border-[#b8956a]/50 hover:shadow-[0_10px_30px_rgba(40, 32, 22,0.08)]'}`}>
      <div className="flex items-center justify-between">
        <span className={`w-9 h-9 rounded-xl flex items-center justify-center ${accent ? 'bg-[#d4b896] text-[#111111]' : 'bg-[#f3ece2] text-[#7a5d3b]'}`}>{icon}</span>
      </div>
      <p className={`mt-4 font-cormorant font-bold text-3xl leading-none ${accent ? 'text-[#e3cfae]' : 'text-black'}`}>{value}</p>
      <p className={`mt-1.5 text-[0.68rem] uppercase tracking-[1.5px] font-semibold ${accent ? 'text-white/70' : 'text-gray-500'}`}>{label}</p>
      {hint && <p className={`mt-1 text-[0.7rem] ${accent ? 'text-white/50' : 'text-gray-400'}`}>{hint}</p>}
    </Tag>
  );
};

export const Spinner = ({ className = 'py-24' }) => (
  <div className={`flex items-center justify-center ${className}`}>
    <div className="w-8 h-8 border-2 border-gray-200 border-t-[#a68560] rounded-full animate-spin" role="status" aria-label="Loading" />
  </div>
);

export const PageHeader = ({ title, subtitle, eyebrow = 'Loyalty Program', children }) => (
  <div className="flex items-start justify-between gap-4 flex-wrap">
    <div>
      {eyebrow && <p className="text-[0.65rem] tracking-[3px] uppercase text-[#7a5d3b] font-semibold">{eyebrow}</p>}
      <h1 className="font-cormorant font-bold text-3xl text-black leading-tight">{title}</h1>
      {subtitle && <p className="text-gray-500 mt-1 text-sm">{subtitle}</p>}
    </div>
    {children && <div className="flex items-center gap-2 flex-wrap">{children}</div>}
  </div>
);

export const btn = {
  primary: 'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold bg-[#111111] text-[#e3cfae] hover:bg-[#2b2b2b] border border-[#111111] cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed',
  gold: 'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold bg-gradient-to-b from-[#d4b896] to-[#a68560] text-[#111111] hover:brightness-105 border border-[#a68560] cursor-pointer transition disabled:opacity-50 disabled:cursor-not-allowed',
  ghost: 'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold bg-white text-[#111111] hover:bg-[#f3ece2] border border-black/10 cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed',
  danger: 'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold bg-white text-rose-700 hover:bg-rose-50 border border-rose-200 cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed',
  success: 'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold bg-white text-emerald-700 hover:bg-emerald-50 border border-emerald-200 cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed',
};

/** Panel: white card with a titled header row. */
export const Panel = ({ title, icon, action, children, className = '' }) => (
  <section className={`bg-white rounded-2xl border border-black/[0.06] overflow-hidden ${className}`}>
    <div className="px-5 py-4 border-b border-black/[0.06] flex items-center justify-between gap-3">
      <h2 className="font-cormorant font-semibold text-xl text-black flex items-center gap-2.5">
        {icon && <span className="w-8 h-8 rounded-lg bg-[#f3ece2] text-[#7a5d3b] flex items-center justify-center">{icon}</span>}
        {title}
      </h2>
      {action}
    </div>
    {children}
  </section>
);

/**
 * The studio's real logo (/logo/removebg-preview.png, transparent 500x500 with the artwork at
 * x 84-448, y 158-292). Shown as a background so only the artwork area is used, with no zoom hacks.
 * tone="light" turns it white for dark backgrounds (sidebar, login).
 */
const LOGO_CROP = { x: 80, y: 154, w: 372, h: 142, src: 500 };
export const BrandMark = ({ subtitle = 'Admin', tone = 'light', width = 170 }) => (
  <div className="inline-flex flex-col items-center">
    <div
      role="img"
      aria-label="Extreme Beauty Lashes & Brows"
      style={{
        width,
        aspectRatio: `${LOGO_CROP.w} / ${LOGO_CROP.h}`,
        backgroundImage: 'url(/logo/removebg-preview.png)',
        backgroundRepeat: 'no-repeat',
        backgroundSize: `${(LOGO_CROP.src / LOGO_CROP.w) * 100}%`,
        backgroundPosition: `${(LOGO_CROP.x / (LOGO_CROP.src - LOGO_CROP.w)) * 100}% ${(LOGO_CROP.y / (LOGO_CROP.src - LOGO_CROP.h)) * 100}%`,
        filter: tone === 'light' ? 'brightness(0) invert(1)' : 'none',
      }}
    />
    {subtitle && (
      <span className="mt-2 inline-flex items-center gap-2 text-[0.58rem] uppercase tracking-[3px] text-[#b8956a] font-semibold">
        <span className="w-4 h-px bg-[#b8956a]/60" />{subtitle}<span className="w-4 h-px bg-[#b8956a]/60" />
      </span>
    )}
  </div>
);

// Shown on bookings made by an active Lash Member (set by the server at booking time).
export const PremiumBadge = ({ premium, className = '' }) => (premium?.membershipRef ? (
  <span
    title={`Lash Member ${premium.membershipRef}${premium.covered ? ' · covered by membership' : ' · priority (service not covered)'}`}
    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[#111111] text-[#d4b896] text-[0.58rem] font-bold uppercase tracking-wider whitespace-nowrap align-middle ${className}`}
  >
    &#9733; {premium.plan === 'annual' ? 'VIP member' : 'Member'}{premium.covered ? ' · covered' : ''}
  </span>
) : null);
