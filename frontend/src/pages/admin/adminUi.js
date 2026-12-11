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
    <div className={`${sz} rounded-full flex items-center justify-center font-semibold shrink-0 ${dark ? 'bg-[#1f1406] text-[#f2cf63] ring-2 ring-[#e2b23f]/40' : 'bg-white/10 text-white border border-white/20'}`}>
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
  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gradient-to-r from-[#fbefb0] to-[#f1d98a] text-[#5a3d0a] ring-1 ring-[#d9b24a]/60 text-[0.62rem] font-bold uppercase tracking-wider whitespace-nowrap">
    <FiGift size={11} /> {count} free
  </span>
) : null);

/** Stamp progress: 3 stamp circles + the gift that lights up when a reward is ready. */
export const StampProgress = ({ stamps = 0, freeRewards = 0, size = 'sm' }) => {
  const box = size === 'lg' ? 'w-11 h-11' : size === 'md' ? 'w-8 h-8' : 'w-5 h-5';
  const icon = size === 'lg' ? 18 : size === 'md' ? 14 : 10;
  return (
    <div className="flex items-center gap-1.5" role="img" aria-label={`${stamps} of ${STAMPS_PER_REWARD} stamps${freeRewards > 0 ? `, ${freeRewards} free reward ready` : ''}`}>
      {Array.from({ length: STAMPS_PER_REWARD }, (_, i) => {
        const filled = i < stamps;
        return (
          <span key={i} aria-hidden="true" className={`${box} rounded-full flex items-center justify-center ${filled ? 'bg-gradient-to-b from-[#f2c94c] to-[#d99a1b] text-white shadow-sm' : 'bg-white border-2 border-dashed border-gray-300 text-gray-300'}`}>
            {filled ? <FiCheck size={icon} strokeWidth={3} /> : size === 'sm' ? null : <span className="text-[0.65rem] font-bold">{i + 1}</span>}
          </span>
        );
      })}
      <span aria-hidden="true" className={`${box} rounded-full flex items-center justify-center ${freeRewards > 0 ? 'bg-[#1f1406] text-[#f6d873] ring-2 ring-[#f1d98a]' : 'bg-gray-100 text-gray-300'}`}>
        <FiGift size={icon} />
      </span>
    </div>
  );
};

export const StatCard = ({ icon, label, value, hint, accent = false, as: Tag = 'div', ...rest }) => (
  <Tag {...rest} className={`group relative overflow-hidden rounded-2xl p-4 sm:p-5 border transition-all duration-300 ${accent ? 'bg-gradient-to-br from-[#1f1406] to-[#3a2a0d] text-white border-[#3a2a0d]' : 'bg-white border-black/[0.06] hover:border-[#d9b24a]/50 hover:shadow-[0_10px_30px_rgba(120,80,10,0.08)]'}`}>
    <div className="flex items-center justify-between">
      <span className={`w-9 h-9 rounded-xl flex items-center justify-center ${accent ? 'bg-[#f2cf63] text-[#1f1406]' : 'bg-[#fbf3dc] text-[#a07a2a]'}`}>{icon}</span>
    </div>
    <p className={`mt-4 font-cormorant font-bold text-3xl leading-none ${accent ? 'text-[#f6d873]' : 'text-black'}`}>{value}</p>
    <p className={`mt-1.5 text-[0.68rem] uppercase tracking-[1.5px] font-semibold ${accent ? 'text-white/70' : 'text-gray-500'}`}>{label}</p>
    {hint && <p className={`mt-1 text-[0.7rem] ${accent ? 'text-white/50' : 'text-gray-400'}`}>{hint}</p>}
  </Tag>
);

export const Spinner = ({ className = 'py-24' }) => (
  <div className={`flex items-center justify-center ${className}`}>
    <div className="w-8 h-8 border-2 border-gray-200 border-t-[#c9962b] rounded-full animate-spin" role="status" aria-label="Loading" />
  </div>
);

export const PageHeader = ({ title, subtitle, eyebrow = 'Loyalty Program', children }) => (
  <div className="flex items-start justify-between gap-4 flex-wrap">
    <div>
      {eyebrow && <p className="text-[0.65rem] tracking-[3px] uppercase text-[#a07a2a] font-semibold">{eyebrow}</p>}
      <h1 className="font-cormorant font-bold text-3xl text-black leading-tight">{title}</h1>
      {subtitle && <p className="text-gray-500 mt-1 text-sm">{subtitle}</p>}
    </div>
    {children && <div className="flex items-center gap-2 flex-wrap">{children}</div>}
  </div>
);

export const btn = {
  primary: 'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold bg-[#1f1406] text-[#f6d873] hover:bg-[#3a2a0d] border border-[#1f1406] cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed',
  gold: 'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold bg-gradient-to-b from-[#f7dc7c] to-[#d9a73a] text-[#1f1406] hover:brightness-105 border border-[#c9962b] cursor-pointer transition disabled:opacity-50 disabled:cursor-not-allowed',
  ghost: 'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold bg-white text-[#1f1406] hover:bg-[#fbf3dc] border border-black/10 cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed',
  danger: 'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold bg-white text-rose-700 hover:bg-rose-50 border border-rose-200 cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed',
  success: 'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold bg-white text-emerald-700 hover:bg-emerald-50 border border-emerald-200 cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed',
};

/** Panel: white card with a titled header row. */
export const Panel = ({ title, icon, action, children, className = '' }) => (
  <section className={`bg-white rounded-2xl border border-black/[0.06] overflow-hidden ${className}`}>
    <div className="px-5 py-4 border-b border-black/[0.06] flex items-center justify-between gap-3">
      <h2 className="font-cormorant font-semibold text-xl text-black flex items-center gap-2.5">
        {icon && <span className="w-8 h-8 rounded-lg bg-[#fbf3dc] text-[#a07a2a] flex items-center justify-center">{icon}</span>}
        {title}
      </h2>
      {action}
    </div>
    {children}
  </section>
);

/** Brand mark used in the sidebar and login: crown badge + wordmark. */
export const BrandMark = ({ subtitle = 'Admin' }) => (
  <div className="flex items-center gap-3">
    <span className="w-11 h-11 rounded-full bg-[#1f1406] border-2 border-[#e2b23f] flex items-center justify-center text-[#f2cf63] shadow-[0_4px_14px_rgba(226,178,63,0.25)] shrink-0">
      <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M3 18h18l-1.5-10-4.5 4-3-6-3 6-4.5-4L3 18zm0 2h18v1.5H3V20z" /></svg>
    </span>
    <div className="leading-none">
      <p className="m-0 font-extrabold tracking-[0.06em] text-white text-[0.95rem]">EXTREME</p>
      <p className="m-0 mt-0.5 font-extrabold tracking-[0.06em] text-[#e2b23f] text-[1.05rem]">BEAUTY</p>
      {subtitle && <p className="m-0 mt-1 text-[0.55rem] uppercase tracking-[3px] text-white/50">{subtitle}</p>}
    </div>
  </div>
);
