import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { toast } from 'react-toastify';
import {
  FiAward, FiCheck, FiX, FiRefreshCw, FiSearch, FiMail, FiPhone, FiTrash2, FiSave, FiCreditCard,
  FiExternalLink, FiMessageCircle, FiChevronRight, FiCopy, FiCalendar, FiRotateCcw, FiUserCheck,
} from 'react-icons/fi';
import { adminFetch } from '../../utils/adminApi';
import { SITE_URL } from '../../utils/seoData';
import { PageHeader, btn, fmtDate, fmtDateTime, timeAgo, Spinner } from './adminUi';

// Keep in sync with backend/models/PremiumRequest.js (PLANS)
const PLANS = {
  monthly: { key: 'monthly', label: 'Monthly', full: 'Monthly Lash Membership', price: 100000, months: 1 },
  annual: { key: 'annual', label: 'Annual VIP', full: 'Annual VIP Lash Membership', price: 1000000, months: 12 },
};
const METHODS = { momo: 'MTN MoMo', airtel: 'Airtel Money', cash: 'Cash', bank: 'Bank transfer', card: 'Card', other: 'Other' };
const rwf = (n) => `RWF ${Number(n || 0).toLocaleString('en-US')}`;
const EXPIRING_DAYS = 7;

// Until the advance payment is recorded, an application is Pending (not paid).
// 'contacted' only means the team has called; 'awaiting_payment' comes from older records.
const STATE_META = {
  pending: { label: 'Pending · not paid', badge: 'bg-amber-50 text-amber-700 ring-amber-200', dot: 'bg-amber-500', next: 'Not paid yet. Call the client to confirm the plan, then approve once the advance payment is received.' },
  contacted: { label: 'Pending · called', badge: 'bg-amber-50 text-amber-700 ring-amber-200', dot: 'bg-sky-500', next: 'Client called, not paid yet. Approve once the advance payment is received.' },
  awaiting_payment: { label: 'Pending · not paid', badge: 'bg-amber-50 text-amber-700 ring-amber-200', dot: 'bg-amber-500', next: 'Not paid yet. Approve once the advance payment is received.' },
  active: { label: 'Active · paid', badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200', dot: 'bg-emerald-500' },
  expired: { label: 'Expired', badge: 'bg-gray-100 text-gray-600 ring-gray-200', dot: 'bg-gray-400', next: 'Membership ended. Record a new payment to renew it.' },
  declined: { label: 'Rejected', badge: 'bg-rose-50 text-rose-700 ring-rose-200', dot: 'bg-rose-500' },
  cancelled: { label: 'Cancelled', badge: 'bg-rose-50 text-rose-700 ring-rose-200', dot: 'bg-rose-400' },
};
const PENDING = ['pending', 'contacted', 'awaiting_payment'];

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending', match: (r) => PENDING.includes(r.state) },
  { key: 'active', label: 'Active', match: (r) => r.state === 'active' },
  { key: 'expiring', label: 'Expiring soon', match: (r) => r.state === 'active' && r.daysLeft !== null && r.daysLeft <= EXPIRING_DAYS },
  { key: 'expired', label: 'Expired', match: (r) => r.state === 'expired' },
  { key: 'closed', label: 'Rejected / cancelled', match: (r) => ['declined', 'cancelled'].includes(r.state) },
];

const initialsOf = (name) => String(name || '').split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase() || 'M';
const whatsappOf = (phone) => {
  let d = String(phone || '').replace(/\D/g, '');
  if (d.length === 10 && d.startsWith('0')) d = `250${d.slice(1)}`;
  if (d.length === 9) d = `250${d}`;
  return d ? `https://wa.me/${d}` : null;
};

// ---- dates (local browser time; the server is the source of truth) ----
const isoDay = (d) => {
  const x = new Date(d);
  return new Date(x.getTime() - x.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
const previewEnd = (startIso, months) => {
  const [y, m, d] = startIso.split('-').map(Number);
  const lastDay = new Date(y, m - 1 + months + 1, 0).getDate();
  const endExclusive = new Date(y, m - 1 + months, Math.min(d, lastDay));
  return new Date(endExclusive.getTime() - 86400000);
};

// ---------------------------------------------------------------------------

const PaymentModal = ({ member, onClose, onSaved }) => {
  const running = member.state === 'active';
  const defaultStart = (() => {
    const pref = member.preferredStart && new Date(member.preferredStart) > new Date() ? member.preferredStart : new Date();
    return isoDay(pref);
  })();
  const [plan, setPlan] = useState(member.plan || 'monthly');
  const [amount, setAmount] = useState(String(PLANS[member.plan || 'monthly'].price));
  const [method, setMethod] = useState(member.paymentPreference || 'momo');
  const [reference, setReference] = useState('');
  const [startDate, setStartDate] = useState(defaultStart);
  const [saving, setSaving] = useState(false);

  const start = running ? isoDay(new Date(new Date(member.endDate).getTime() + 1)) : startDate;
  const end = start ? previewEnd(start, PLANS[plan].months) : null;

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape' && !saving) onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, saving]);

  const choosePlan = (key) => { setPlan(key); setAmount(String(PLANS[key].price)); };

  const submit = async (e) => {
    e.preventDefault();
    const value = Number(amount);
    if (!Number.isFinite(value) || value < 0) { toast.warning('Enter the amount received'); return; }
    if (value !== PLANS[plan].price && !window.confirm(`The amount (${rwf(value)}) is different from the ${PLANS[plan].label} price (${rwf(PLANS[plan].price)}). Record it anyway?`)) return;
    setSaving(true);
    try {
      const updated = await adminFetch(`/api/admin/premium/${member._id}/payments`, {
        method: 'POST',
        body: JSON.stringify({ plan, amount: value, method, reference: reference.trim() || undefined, startDate: running ? undefined : startDate }),
      });
      toast.success(running ? `Membership renewed until ${fmtDate(updated.endDate)}` : `${member.name} is now an active member (${updated.membershipRef})`);
      onSaved(updated);
    } catch (error) {
      toast.error(error.message);
      setSaving(false);
    }
  };

  const field = 'w-full px-3.5 py-2.5 rounded-xl border border-black/10 bg-white text-sm text-black focus:outline-none focus:border-[#b8956a] focus:ring-2 focus:ring-[#d4b896]/40';
  const label = 'block text-[0.62rem] font-semibold uppercase tracking-[1.2px] text-gray-500 mb-1.5';

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4" role="dialog" aria-modal="true" aria-labelledby="pay-title">
      <button type="button" aria-label="Close" onClick={() => !saving && onClose()} className="absolute inset-0 bg-black/50 backdrop-blur-[2px] border-none cursor-default" />
      <form onSubmit={submit} className="relative w-full sm:max-w-[500px] max-h-[92vh] overflow-y-auto bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl">
        <div className="px-6 pt-6 pb-5 bg-[#111111] text-white rounded-t-3xl">
          <p className="text-[0.6rem] tracking-[3px] uppercase text-[#d4b896] font-semibold">{running ? 'Renew membership' : member.state === 'expired' ? 'Renew membership' : 'Approve application'}</p>
          <h2 id="pay-title" className="font-cormorant text-2xl font-semibold mt-1 text-white">Record the advance payment</h2>
          <p className="text-white/60 text-xs mt-1">{member.name} · {member.phone || member.email}</p>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <span className={label}>Plan</span>
            <div className="grid grid-cols-2 gap-2">
              {Object.values(PLANS).map((p) => (
                <button key={p.key} type="button" onClick={() => choosePlan(p.key)} className={`text-left rounded-xl border-2 px-3.5 py-2.5 cursor-pointer transition-colors ${plan === p.key ? 'border-[#b8956a] bg-[#f3ece2]' : 'border-black/10 bg-white hover:border-[#b8956a]/50'}`}>
                  <span className="block text-sm font-semibold text-black">{p.label}</span>
                  <span className="block text-xs text-gray-500">{rwf(p.price)} · {p.months === 1 ? '1 month' : '12 months'}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="pay-amount" className={label}>Amount received (RWF)</label>
              <input id="pay-amount" type="number" min="0" step="1000" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} className={field} />
            </div>
            <div>
              <label htmlFor="pay-method" className={label}>Paid by</label>
              <select id="pay-method" value={method} onChange={(e) => setMethod(e.target.value)} className={`${field} cursor-pointer`}>
                {Object.entries(METHODS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="pay-ref" className={label}>Transaction / receipt reference</label>
            <input id="pay-ref" value={reference} onChange={(e) => setReference(e.target.value)} maxLength={120} placeholder="e.g. MoMo transaction ID" className={field} />
          </div>

          {running ? (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-[0.8rem] text-emerald-800">
              Current membership runs until <strong>{fmtDate(member.endDate)}</strong>. The renewal continues straight after, so no days are lost.
            </div>
          ) : (
            <div>
              <label htmlFor="pay-start" className={label}>Membership starts on</label>
              <input id="pay-start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className={`${field} cursor-pointer`} required />
            </div>
          )}

          {end && (
            <div className="rounded-2xl bg-[#faf8f5] border border-black/[0.06] px-4 py-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-[0.6rem] uppercase tracking-[1.2px] text-gray-500 font-semibold">Valid</p>
                <p className="text-sm font-semibold text-black mt-0.5">{fmtDate(start)} → {fmtDate(end)}</p>
              </div>
              <FiCalendar className="text-[#a68560]" size={20} />
            </div>
          )}
          <p className="text-[0.74rem] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5 m-0">
            Only confirm once the money is received. The client then gets a confirmation email with their member number, validity dates and receipt.
          </p>
        </div>

        <div className="px-6 pb-6 flex gap-2 justify-end">
          <button type="button" onClick={onClose} disabled={saving} className={btn.ghost}>Cancel</button>
          <button type="submit" disabled={saving} className={btn.gold}>
            <FiCreditCard size={15} /> {saving ? 'Saving...' : running || member.state === 'expired' ? 'Confirm renewal' : 'Approve & activate'}
          </button>
        </div>
      </form>
    </div>,
    document.body,
  );
};

// Reject an application or cancel a membership, with an optional reason the client will see.
const ReasonModal = ({ member, kind, onClose, onConfirm }) => {
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const reject = kind === 'declined';
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape' && !saving) onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, saving]);
  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const ok = await onConfirm(reason.trim());
    if (!ok) setSaving(false);
  };
  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4" role="dialog" aria-modal="true" aria-labelledby="reason-title">
      <button type="button" aria-label="Close" onClick={() => !saving && onClose()} className="absolute inset-0 bg-black/50 border-none cursor-default" />
      <form onSubmit={submit} className="relative w-full sm:max-w-[440px] bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl p-6">
        <h2 id="reason-title" className="m-0 font-cormorant text-2xl font-semibold text-black">{reject ? 'Reject application' : 'Cancel membership'}</h2>
        <p className="mt-1 mb-4 text-[0.82rem] text-gray-500">
          {member.name} · {(PLANS[member.plan] || PLANS.monthly).full}.{' '}
          {reject ? 'The client is told politely by email.' : 'Their bookings will no longer be member bookings. The client is told by email.'}
        </p>
        <label htmlFor="reason" className="block text-[0.62rem] font-semibold uppercase tracking-[1.2px] text-gray-500 mb-1.5">Reason for the client (optional)</label>
        <textarea id="reason" value={reason} onChange={(e) => setReason(e.target.value)} rows={3} maxLength={500}
          placeholder={reject ? 'e.g. We could not reach you by phone' : 'e.g. Requested by the client'}
          className="w-full px-3.5 py-2.5 rounded-xl border border-black/10 bg-white text-sm text-black outline-none focus:border-[#b8956a] resize-y" />
        <div className="mt-5 flex gap-2 justify-end">
          <button type="button" onClick={onClose} disabled={saving} className={btn.ghost}>Back</button>
          <button type="submit" disabled={saving} className={btn.danger}><FiX size={15} /> {saving ? 'Saving...' : reject ? 'Reject' : 'Cancel membership'}</button>
        </div>
      </form>
    </div>,
    document.body,
  );
};

// Statuses the team can set by hand. "Active" is reached by recording the payment.
const STATUS_OPTIONS = [
  { value: 'pending', label: 'Pending · not paid' },
  { value: 'contacted', label: 'Pending · called' },
  { value: 'active', label: 'Active · paid' },
  { value: 'declined', label: 'Rejected' },
  { value: 'cancelled', label: 'Cancelled' },
];
const currentStatusOf = (r) => {
  if (r.state === 'awaiting_payment') return 'pending';
  if (r.state === 'expired') return 'expired';
  return r.state;
};
// Why an option cannot be chosen right now, or null.
const blockedReason = (r, value) => {
  const current = currentStatusOf(r);
  if (value === current) return 'current';
  if (current === 'active' && value !== 'cancelled') return 'Cancel first';
  if (value === 'cancelled' && !r.membershipRef) return 'Never paid: use Rejected';
  return null;
};

const StatusControl = ({ r, busy, onChange }) => {
  const [value, setValue] = useState('');
  const current = currentStatusOf(r);
  useEffect(() => { setValue(''); }, [r._id, r.state]);
  const hint = {
    active: 'Recording the payment activates the membership and emails the client.',
    declined: 'The client is emailed, with the reason if you give one.',
    cancelled: 'The client is emailed. Their bookings stop being member bookings.',
    pending: 'Back to pending: not paid yet.',
    contacted: 'Still pending; marks that you called the client.',
  }[value];
  return (
    <section className="rounded-xl bg-white border border-black/[0.06] p-3.5">
      <label htmlFor="status-select" className="block m-0 text-[0.6rem] uppercase tracking-[1.3px] text-gray-500 font-semibold">Change status</label>
      <div className="mt-2 flex gap-2">
        <select
          id="status-select"
          value={value}
          disabled={busy}
          onChange={(e) => setValue(e.target.value)}
          className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-black/10 bg-[#faf8f5] text-[0.82rem] text-black outline-none focus:border-[#b8956a] cursor-pointer"
        >
          <option value="">{current === 'expired' ? 'Expired' : STATUS_OPTIONS.find((o) => o.value === current)?.label} (current)</option>
          {STATUS_OPTIONS.map((o) => {
            const why = blockedReason(r, o.value);
            if (why === 'current') return null;
            const label = o.value === 'active' && current === 'expired' ? 'Active · renew (record payment)' : o.value === 'active' ? 'Active · paid (record payment)' : o.label;
            return <option key={o.value} value={o.value} disabled={Boolean(why)}>{label}{why ? ` · ${why}` : ''}</option>;
          })}
        </select>
        <button
          type="button"
          disabled={busy || !value}
          onClick={() => onChange(value)}
          className="px-4 py-2 rounded-lg text-[0.74rem] font-semibold bg-[#111111] text-[#e3cfae] border-none cursor-pointer hover:bg-[#2b2b2b] disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {value === 'active' ? 'Continue' : 'Update'}
        </button>
      </div>
      {hint && <p className="m-0 mt-2 text-[0.72rem] text-gray-500">{hint}</p>}
      {current === 'active' && !value && <p className="m-0 mt-2 text-[0.72rem] text-gray-400">Paid and running: it can only be cancelled.</p>}
    </section>
  );
};

// Order in the list: what needs action first.
const PRIORITY = { pending: 0, awaiting_payment: 0, contacted: 1, active: 3, expired: 4, declined: 5, cancelled: 6 };
const priorityOf = (r) => (r.state === 'active' && r.daysLeft !== null && r.daysLeft <= EXPIRING_DAYS ? 2.5 : PRIORITY[r.state] ?? 9);

const StateBadge = ({ state }) => {
  const meta = STATE_META[state] || STATE_META.pending;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wider rounded-full ring-1 whitespace-nowrap ${meta.badge}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} /> {meta.label}
    </span>
  );
};

const PlanTag = ({ plan }) => (
  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[0.62rem] font-bold uppercase tracking-wider whitespace-nowrap ${plan === 'annual' ? 'bg-[#111111] text-[#d4b896]' : 'bg-[#f3ece2] text-[#6b5132]'}`}>
    {plan === 'annual' && <FiAward size={10} />} {plan === 'annual' ? 'Annual VIP' : 'Monthly'}
  </span>
);

const Initials = ({ r, size = 'w-9 h-9 text-[0.68rem]' }) => (
  <span className={`${size} rounded-full flex items-center justify-center font-semibold shrink-0 ${r.plan === 'annual' ? 'bg-[#111111] text-[#d4b896]' : 'bg-[#f3ece2] text-[#6b5132]'}`}>{initialsOf(r.name)}</span>
);

/** One line: the validity period for members, or how long ago someone applied. */
const Validity = ({ r }) => {
  if (r.startDate && r.endDate) {
    const start = new Date(r.startDate).getTime();
    const end = new Date(r.endDate).getTime();
    const pct = Math.min(100, Math.max(0, ((Date.now() - start) / (end - start)) * 100));
    const expired = r.state === 'expired';
    const soon = r.state === 'active' && r.daysLeft <= EXPIRING_DAYS;
    return (
      <div className="min-w-0">
        <p className="text-[0.74rem] text-black m-0 whitespace-nowrap">
          Until <strong>{fmtDate(r.endDate)}</strong>
          {r.state === 'active' && <span className={`ml-1.5 font-semibold ${soon ? 'text-amber-700' : 'text-emerald-700'}`}>· {r.daysLeft}d left</span>}
        </p>
        <div className="mt-1 h-1 w-full max-w-[150px] rounded-full bg-black/[0.06] overflow-hidden">
          <div className={`h-full rounded-full ${expired || r.state === 'cancelled' ? 'bg-gray-400' : soon ? 'bg-amber-500' : 'bg-[#b8956a]'}`} style={{ width: `${expired ? 100 : pct}%` }} />
        </div>
      </div>
    );
  }
  return (
    <p className="text-[0.74rem] text-gray-500 m-0">
      Applied {timeAgo(r.createdAt)}
      {r.preferredStart && <span className="block text-[0.68rem] text-gray-400">Start {fmtDate(r.preferredStart)}</span>}
    </p>
  );
};

const Field = ({ label, children }) => (
  <div className="min-w-0">
    <dt className="text-[0.58rem] uppercase tracking-[1.3px] text-gray-400 font-semibold">{label}</dt>
    <dd className="m-0 mt-0.5 text-[0.82rem] text-black break-words">{children}</dd>
  </div>
);

// ---------------------------------------------------------------------------

const MembershipAdmin = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [note, setNote] = useState(null);
  const [paying, setPaying] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [closing, setClosing] = useState(null); // { member, kind: 'declined' | 'cancelled' }

  const load = async () => {
    setLoading(true);
    try {
      const data = await adminFetch('/api/admin/premium');
      setItems(Array.isArray(data) ? data : []);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const selected = items.find((r) => r._id === selectedId) || null;
  const open = (r) => { setSelectedId(r._id); setNote(null); };
  const close = () => { setSelectedId(null); setNote(null); };

  useEffect(() => {
    if (!selectedId || paying || closing) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedId, paying, closing]);

  const replace = (updated) => setItems((prev) => prev.map((r) => (r._id === updated._id ? updated : r)));

  const stats = useMemo(() => {
    const now = new Date();
    const active = items.filter((r) => r.state === 'active');
    const pending = items.filter((r) => PENDING.includes(r.state));
    return {
      active: active.length,
      annual: active.filter((r) => r.plan === 'annual').length,
      pending: pending.length,
      expected: pending.reduce((s, r) => s + (r.planPrice || 0), 0),
      expiring: active.filter((r) => r.daysLeft !== null && r.daysLeft <= EXPIRING_DAYS).length,
      collected: items.reduce((sum, r) => sum + (r.payments || [])
        .filter((p) => { const d = new Date(p.paidAt); return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear(); })
        .reduce((s, p) => s + (p.amount || 0), 0), 0),
    };
  }, [items]);

  const counts = useMemo(() => Object.fromEntries(FILTERS.map((f) => [f.key, f.match ? items.filter(f.match).length : items.length])), [items]);

  const visible = useMemo(() => {
    const f = FILTERS.find((x) => x.key === filter);
    const term = search.trim().toLowerCase();
    return items
      .filter((r) => (!f?.match || f.match(r)) && (!term || [r.name, r.email, r.phone, r.membershipRef]
        .filter(Boolean).some((v) => String(v).toLowerCase().includes(term))))
      .sort((a, b) => priorityOf(a) - priorityOf(b) || new Date(b.createdAt) - new Date(a.createdAt));
  }, [items, filter, search]);

  const update = async (r, patch, message) => {
    setBusyId(r._id);
    try {
      const updated = await adminFetch(`/api/admin/premium/${r._id}`, { method: 'PUT', body: JSON.stringify(patch) });
      replace(updated);
      if (message) toast.success(message);
      return updated;
    } catch (error) {
      toast.error(error.message);
      return null;
    } finally {
      setBusyId(null);
    }
  };

  const saveNote = async (r) => {
    if (await update(r, { adminNote: note ?? '' }, 'Note saved')) setNote(null);
  };

  const removePayment = async (r, p) => {
    if (!window.confirm(`Remove the ${rwf(p.amount)} payment of ${fmtDate(p.paidAt)}? The membership dates will be recalculated.`)) return;
    setBusyId(r._id);
    try {
      replace(await adminFetch(`/api/admin/premium/${r._id}/payments/${p._id}`, { method: 'DELETE' }));
      toast.success('Payment removed');
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (r) => {
    const paid = (r.payments || []).length;
    if (!window.confirm(`Delete ${r.name}${paid ? ` and their ${paid} payment record${paid > 1 ? 's' : ''}` : ''}? This cannot be undone. The email will be able to apply again.`)) return;
    setBusyId(r._id);
    try {
      await adminFetch(`/api/admin/premium/${r._id}`, { method: 'DELETE' });
      setItems((prev) => prev.filter((x) => x._id !== r._id));
      close();
      toast.success('Deleted');
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusyId(null);
    }
  };

  // The one next step for each state, shown in the list and at the top of the panel.
  // Approving an application = confirming its advance payment (that is what activates it).
  const primaryFor = (r) => {
    if (PENDING.includes(r.state)) return { label: 'Approve · record payment', short: 'Approve', icon: FiUserCheck, run: () => setPaying(r), dark: true };
    if (r.state === 'expired') return { label: 'Renew · record payment', short: 'Renew', icon: FiCreditCard, run: () => setPaying(r), dark: true };
    if (r.state === 'active' && r.daysLeft <= EXPIRING_DAYS) return { label: 'Renew · record payment', short: 'Renew', icon: FiCreditCard, run: () => setPaying(r), dark: true };
    return null;
  };

  const secondaryFor = (r) => {
    const a = [];
    if (r.state === 'pending' || r.state === 'awaiting_payment') a.push({ key: 'c', label: 'Mark as called', icon: FiPhone, run: () => update(r, { status: 'contacted' }, `${r.name} marked as called`) });
    if (PENDING.includes(r.state)) a.push({ key: 'd', label: 'Reject', icon: FiX, danger: true, run: () => setClosing({ member: r, kind: 'declined' }) });
    if (r.state === 'active' && r.daysLeft > EXPIRING_DAYS) a.push({ key: 'renew', label: 'Renew early', icon: FiCreditCard, run: () => setPaying(r) });
    if (r.state === 'active') a.push({ key: 'x', label: 'Cancel membership', icon: FiX, danger: true, run: () => setClosing({ member: r, kind: 'cancelled' }) });
    if (['declined', 'cancelled'].includes(r.state)) a.push({ key: 'r', label: 'Reopen as pending', icon: FiRotateCcw, run: () => update(r, { status: 'pending' }, 'Reopened as pending') });
    return a;
  };

  const memberLink = (r) => (r.accessToken ? `${SITE_URL}/membership/status/${r.accessToken}` : '');
  const copyLink = async (r) => {
    try {
      await navigator.clipboard.writeText(memberLink(r));
      toast.success('Member page link copied');
    } catch {
      window.prompt('Copy this link:', memberLink(r));
    }
  };

  const chip = 'inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-[0.72rem] font-semibold border cursor-pointer transition-colors whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed';
  const primaryClass = (p) => (p.dark ? 'bg-[#111111] text-[#e3cfae] border-[#111111] hover:bg-[#2b2b2b]' : 'bg-[#f3ece2] text-[#6b5132] border-[#b8956a]/40 hover:bg-[#ece1d1]');

  const statTiles = [
    { key: 'active', label: 'Active members', value: stats.active, hint: `${stats.annual} annual VIP` },
    { key: 'pending', label: 'Pending · not paid', value: stats.pending, hint: stats.expected ? `${rwf(stats.expected)} to collect` : 'Nothing to approve', alert: stats.pending > 0 },
    { key: 'expiring', label: `Expiring ≤ ${EXPIRING_DAYS} days`, value: stats.expiring, hint: 'Offer renewal', alert: stats.expiring > 0 },
    { key: null, label: 'Collected this month', value: rwf(stats.collected), small: true },
  ];

  return (
    <div className="space-y-4">
      <PageHeader eyebrow="Membership" title="Lash Membership" subtitle="Applications, payments and members in one place.">
        <a href="/membership" target="_blank" rel="noopener noreferrer" className={`${btn.ghost} no-underline !py-2`}><FiExternalLink size={14} /> Public page</a>
        <button type="button" onClick={load} aria-label="Refresh" className={`${btn.ghost} !py-2`}><FiRefreshCw size={14} className={loading ? 'animate-spin' : ''} /></button>
      </PageHeader>

      {/* Compact stats strip */}
      <div className="bg-white rounded-2xl border border-black/[0.06] grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-black/[0.05] overflow-hidden">
        {statTiles.map((s) => {
          const Tag = s.key ? 'button' : 'div';
          const on = s.key && filter === s.key;
          return (
            <Tag key={s.label} {...(s.key ? { type: 'button', onClick: () => setFilter(on ? 'all' : s.key) } : {})}
              className={`text-left px-4 py-3 border-none ${s.key ? 'cursor-pointer hover:bg-[#faf8f5]' : ''} ${on ? 'bg-[#f3ece2]' : 'bg-white'}`}>
              <p className="text-[0.6rem] uppercase tracking-[1.3px] text-gray-500 font-semibold m-0 flex items-center gap-1.5">
                {s.label} {s.alert && <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />}
              </p>
              <p className={`m-0 mt-1 font-semibold text-black leading-none ${s.small ? 'text-[1rem] pt-1.5' : 'text-[1.45rem]'}`}>{s.value}</p>
              {s.hint && <p className="m-0 mt-1 text-[0.66rem] text-gray-400">{s.hint}</p>}
            </Tag>
          );
        })}
      </div>

      {/* Search + filters */}
      <div className="flex flex-col lg:flex-row gap-2 lg:items-center">
        <div className="flex items-center lg:w-[320px] rounded-xl border border-black/10 bg-white overflow-hidden focus-within:border-[#b8956a]">
          <FiSearch size={14} className="ml-3 text-gray-400 shrink-0" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search members" placeholder="Name, phone, email or PM-0001" className="flex-1 px-2.5 py-2 text-sm bg-transparent border-none outline-none text-black" />
        </div>
        <div className="flex items-center gap-1 overflow-x-auto">
          {FILTERS.map((f) => (
            <button key={f.key} type="button" onClick={() => setFilter(f.key)} className={`px-2.5 py-1.5 rounded-lg text-[0.72rem] font-semibold whitespace-nowrap border-none cursor-pointer transition-colors ${filter === f.key ? 'bg-[#111111] text-[#e3cfae]' : 'bg-transparent text-gray-500 hover:bg-black/[0.05]'}`}>
              {f.label} <span className="opacity-60">{counts[f.key] || 0}</span>
            </button>
          ))}
        </div>
      </div>

      {loading ? <Spinner /> : visible.length === 0 ? (
        <div className="bg-white rounded-2xl border border-black/[0.06] py-12 px-6 text-center">
          <span className="w-12 h-12 rounded-2xl bg-[#f3ece2] text-[#7a5d3b] flex items-center justify-center mx-auto mb-3"><FiAward size={22} /></span>
          <p className="font-cormorant font-semibold text-xl text-black m-0">{items.length ? 'Nothing matches' : 'No applications yet'}</p>
          <p className="text-gray-400 text-sm mt-1 mb-0">{items.length ? 'Try another filter or search.' : 'Applications from the membership page will appear here.'}</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-black/[0.06] overflow-hidden">
          <div className="hidden lg:grid grid-cols-[minmax(0,2.4fr)_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1.5fr)_190px] gap-4 px-4 py-2.5 bg-[#faf8f5] border-b border-black/[0.05] text-[0.6rem] uppercase tracking-[1.3px] text-gray-500 font-semibold">
            <span>Applicant / member</span><span>Phone</span><span>Plan · status</span><span>Validity</span><span className="text-right">Next step</span>
          </div>
          <ul className="m-0 p-0 list-none divide-y divide-black/[0.05]">
            {visible.map((r) => {
              const primary = primaryFor(r);
              const busy = busyId === r._id;
              return (
                <li key={r._id}
                  onClick={() => open(r)}
                  onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(r); } }}
                  tabIndex={0}
                  className={`px-4 py-3 cursor-pointer transition-colors hover:bg-[#faf8f5] focus:outline-none focus-visible:bg-[#f3ece2] grid grid-cols-[minmax(0,1fr)_auto] lg:grid-cols-[minmax(0,2.4fr)_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1.5fr)_190px] gap-x-4 gap-y-2 items-center ${selectedId === r._id ? 'bg-[#f3ece2]/70' : ''} ${busy ? 'opacity-60' : ''}`}>
                  <div className="flex items-center gap-3 min-w-0">
                    <Initials r={r} />
                    <div className="min-w-0">
                      <p className="m-0 text-[0.86rem] font-semibold text-black truncate">
                        {r.name}
                        {r.membershipRef && <span className="ml-2 px-1.5 py-[1px] rounded bg-[#f3ece2] text-[#6b5132] text-[0.6rem] font-bold tracking-wider font-mono align-middle">{r.membershipRef}</span>}
                      </p>
                      <p className="m-0 text-[0.72rem] text-gray-500 truncate">{r.email}</p>
                    </div>
                  </div>
                  <div className="lg:hidden flex flex-col items-end gap-1"><StateBadge state={r.state} /><PlanTag plan={r.plan} /></div>
                  <p className="hidden lg:block m-0 text-[0.78rem] text-gray-700 truncate">{r.phone || '—'}</p>
                  <div className="hidden lg:flex flex-col items-start gap-1"><PlanTag plan={r.plan} /><StateBadge state={r.state} /></div>
                  <div className="min-w-0"><Validity r={r} /></div>
                  <div className="flex justify-end">
                    {primary ? (
                      <button type="button" disabled={busy} onClick={(e) => { e.stopPropagation(); primary.run(); }} className={`${chip} ${primaryClass(primary)}`}>
                        <primary.icon size={12} /> {primary.short}
                      </button>
                    ) : <span className="text-[0.72rem] text-gray-400 inline-flex items-center gap-1">Details <FiChevronRight size={13} /></span>}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {selected && (() => {
        const r = selected;
        const meta = STATE_META[r.state] || STATE_META.pending;
        const plan = PLANS[r.plan] || PLANS.monthly;
        const payments = r.payments || [];
        const total = payments.reduce((s, p) => s + (p.amount || 0), 0);
        const busy = busyId === r._id;
        const wa = whatsappOf(r.phone);
        const primary = primaryFor(r);
        const noteValue = note ?? (r.adminNote || '');
        const nextText = r.state === 'active' && primary ? `Ends in ${r.daysLeft} day${r.daysLeft === 1 ? '' : 's'}. Offer a renewal: it starts right after the current period.` : meta.next;
        return createPortal(
          <div className="fixed inset-0 z-[90] flex justify-end" role="dialog" aria-modal="true" aria-labelledby="member-title">
            <button type="button" aria-label="Close" onClick={close} className="absolute inset-0 bg-black/40 border-none cursor-default" />
            <aside className={`relative w-full sm:max-w-[440px] h-full bg-[#faf8f5] shadow-2xl flex flex-col ${busy ? 'opacity-80' : ''}`}>
              {/* Header */}
              <div className="bg-[#111111] text-white px-5 pt-5 pb-4">
                <div className="flex items-start gap-3">
                  <Initials r={r} size="w-12 h-12 text-[0.8rem] ring-2 ring-[#b8956a]" />
                  <div className="flex-1 min-w-0">
                    <h2 id="member-title" className="m-0 text-[1.05rem] font-semibold text-white truncate">{r.name}</h2>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <StateBadge state={r.state} /><PlanTag plan={r.plan} />
                      {r.membershipRef && <span className="text-[0.66rem] font-mono font-bold text-[#d4b896] tracking-wider">{r.membershipRef}</span>}
                    </div>
                  </div>
                  <button type="button" onClick={close} aria-label="Close panel" className="w-8 h-8 rounded-lg flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10 bg-transparent border-none cursor-pointer"><FiX size={18} /></button>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2">
                  {r.phone && <a href={`tel:${r.phone}`} className="flex items-center justify-center gap-1.5 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-white text-[0.72rem] font-semibold no-underline"><FiPhone size={13} /> Call</a>}
                  {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[#25d366] hover:brightness-95 text-white text-[0.72rem] font-semibold no-underline"><FiMessageCircle size={13} /> WhatsApp</a>}
                  <a href={`mailto:${r.email}?subject=${encodeURIComponent('Your Extreme Beauty Lash Membership')}`} className="flex items-center justify-center gap-1.5 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-white text-[0.72rem] font-semibold no-underline"><FiMail size={13} /> Email</a>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {/* Change status */}
                <StatusControl
                  r={r}
                  busy={busy}
                  onChange={(value) => {
                    if (value === 'active') setPaying(r);
                    else if (value === 'declined' || value === 'cancelled') setClosing({ member: r, kind: value });
                    else update(r, { status: value }, `Status changed to ${STATUS_OPTIONS.find((o) => o.value === value)?.label}`);
                  }}
                />

                {/* Next step */}
                {(nextText || primary) && (
                  <section className="rounded-xl border border-[#b8956a]/30 bg-[#f3ece2]/70 p-3.5">
                    {nextText && <p className="m-0 text-[0.78rem] text-[#6b5132] leading-relaxed">{nextText}</p>}
                    {primary && (
                      <button type="button" disabled={busy} onClick={primary.run} className={`${chip} mt-2.5 w-full !py-2 ${primary.dark ? primaryClass(primary) : 'bg-[#111111] text-[#e3cfae] border-[#111111] hover:bg-[#2b2b2b]'}`}>
                        <primary.icon size={13} /> {primary.label}
                      </button>
                    )}
                  </section>
                )}

                {/* Details */}
                <section className="rounded-xl bg-white border border-black/[0.06] p-4">
                  <dl className="m-0 grid grid-cols-2 gap-x-4 gap-y-3">
                    <Field label="Phone">{r.phone || '—'}</Field>
                    <Field label="Email"><a href={`mailto:${r.email}`} className="text-black no-underline hover:text-[#7a5d3b]">{r.email}</a></Field>
                    <Field label="Plan">{plan.full}<span className="block text-[0.72rem] text-gray-500">{rwf(plan.price)}</span></Field>
                    <Field label="Pays by">{METHODS[r.paymentPreference] || '—'}</Field>
                    {r.startDate ? (
                      <>
                        <Field label="Valid">{fmtDate(r.startDate)} → {fmtDate(r.endDate)}</Field>
                        <Field label="Time left">{r.state === 'active' ? `${r.daysLeft} day${r.daysLeft === 1 ? '' : 's'}` : meta.label}</Field>
                      </>
                    ) : (
                      <Field label="Wants to start">{r.preferredStart ? fmtDate(r.preferredStart) : 'As soon as possible'}</Field>
                    )}
                    <Field label="Applied">{fmtDateTime(r.createdAt)}</Field>
                    <Field label="Total paid">{total ? rwf(total) : '—'}</Field>
                  </dl>
                  {r.message && (
                    <div className="mt-3 pt-3 border-t border-black/[0.05]">
                      <p className="m-0 text-[0.58rem] uppercase tracking-[1.3px] text-gray-400 font-semibold">Client note</p>
                      <p className="m-0 mt-1 text-[0.8rem] text-gray-700 leading-relaxed whitespace-pre-line">{r.message}</p>
                    </div>
                  )}
                  {r.interest && <p className="m-0 mt-2 text-[0.7rem] text-gray-400">Interest (old form): {r.interest}</p>}
                  {r.closedReason && ['declined', 'cancelled'].includes(r.state) && (
                    <p className="m-0 mt-3 text-[0.78rem] text-rose-700 bg-rose-50 rounded-lg px-3 py-2">Reason given: {r.closedReason}</p>
                  )}
                </section>

                {/* Client's private page */}
                {r.accessToken && (
                  <section className="rounded-xl bg-white border border-black/[0.06] p-3.5">
                    <p className="m-0 text-[0.6rem] uppercase tracking-[1.3px] text-gray-500 font-semibold">Client's membership page</p>
                    <p className="m-0 mt-1 text-[0.74rem] text-gray-500">Private link where the client sees their status, validity and receipts. It is in every email we send them.</p>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      <button type="button" onClick={() => copyLink(r)} className={`${chip} bg-white text-gray-700 border-black/10 hover:border-[#b8956a]/50`}><FiCopy size={12} /> Copy link</button>
                      {wa && <a href={`${wa}?text=${encodeURIComponent(`Hello ${r.name.split(/\s+/)[0]}, here is your Extreme Beauty Lash Membership page: ${memberLink(r)}`)}`} target="_blank" rel="noopener noreferrer" className={`${chip} no-underline bg-white text-[#128c4a] border-[#25d366]/40 hover:bg-[#25d366]/10`}><FiMessageCircle size={12} /> Send on WhatsApp</a>}
                      <a href={memberLink(r)} target="_blank" rel="noopener noreferrer" className={`${chip} no-underline bg-white text-gray-700 border-black/10 hover:border-[#b8956a]/50`}><FiExternalLink size={12} /> Open</a>
                    </div>
                  </section>
                )}

                {/* Payments */}
                <section className="rounded-xl bg-white border border-black/[0.06] overflow-hidden">
                  <p className="m-0 px-4 py-2.5 text-[0.6rem] uppercase tracking-[1.3px] text-gray-500 font-semibold border-b border-black/[0.05] flex justify-between">
                    <span>Payments</span>{payments.length > 0 && <span className="text-black normal-case tracking-normal text-[0.72rem]">{rwf(total)}</span>}
                  </p>
                  {payments.length === 0 ? (
                    <p className="m-0 px-4 py-3 text-[0.78rem] text-gray-400">No payment recorded yet.</p>
                  ) : (
                    <ul className="m-0 p-0 list-none divide-y divide-black/[0.05]">
                      {[...payments].reverse().map((p) => (
                        <li key={p._id} className="px-4 py-2.5 flex items-center gap-3 text-[0.74rem]">
                          <FiCheck size={13} className="text-emerald-600 shrink-0" />
                          <div className="flex-1 min-w-0">
                            <p className="text-black font-semibold m-0">{rwf(p.amount)} <span className="font-normal text-gray-500">· {METHODS[p.method] || p.method}{p.reference ? ` · ${p.reference}` : ''}</span></p>
                            <p className="text-gray-400 m-0">{PLANS[p.plan]?.label} · {fmtDate(p.periodStart)} → {fmtDate(p.periodEnd)}</p>
                          </div>
                          <button type="button" disabled={busy} onClick={() => removePayment(r, p)} title="Remove this payment" aria-label="Remove this payment" className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-300 hover:text-rose-600 hover:bg-rose-50 bg-transparent border-none cursor-pointer"><FiTrash2 size={13} /></button>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                {/* Note */}
                <section className="rounded-xl bg-white border border-black/[0.06] p-3">
                  <textarea value={noteValue} onChange={(e) => setNote(e.target.value)} rows={2} aria-label={`Internal note for ${r.name}`} placeholder="Internal note (only the team sees this)..." className="w-full px-3 py-2 text-[0.8rem] bg-[#faf8f5] border border-black/10 rounded-lg outline-none focus:border-[#b8956a] resize-y" />
                  {noteValue !== (r.adminNote || '') && (
                    <button type="button" disabled={busy} onClick={() => saveNote(r)} className={`${chip} mt-2 bg-[#f3ece2] text-[#6b5132] border-[#b8956a]/40 hover:bg-[#ece1d1]`}><FiSave size={12} /> Save note</button>
                  )}
                </section>
              </div>

              {/* Other actions */}
              <div className="px-4 py-3 bg-white border-t border-black/[0.06] flex flex-wrap gap-2">
                {secondaryFor(r).map((a) => (
                  <button key={a.key} type="button" disabled={busy} onClick={a.run} className={`${chip} ${a.danger ? 'bg-white text-rose-700 border-rose-200 hover:bg-rose-50' : 'bg-white text-gray-700 border-black/10 hover:border-[#b8956a]/50'}`}>
                    <a.icon size={12} /> {a.label}
                  </button>
                ))}
                <button type="button" disabled={busy} onClick={() => remove(r)} title="Delete record" className={`${chip} ml-auto bg-white text-gray-400 border-transparent hover:text-rose-600 hover:bg-rose-50`}><FiTrash2 size={12} /> Delete</button>
              </div>
            </aside>
          </div>,
          document.body,
        );
      })()}

      {closing && (
        <ReasonModal
          member={closing.member}
          kind={closing.kind}
          onClose={() => setClosing(null)}
          onConfirm={async (reason) => {
            const done = await update(closing.member, { status: closing.kind, reason: reason || undefined }, closing.kind === 'declined' ? 'Application rejected. The client was emailed.' : 'Membership cancelled. The client was emailed.');
            if (done) setClosing(null);
            return Boolean(done);
          }}
        />
      )}

      {paying && (
        <PaymentModal
          member={paying}
          onClose={() => setPaying(null)}
          onSaved={(updated) => { replace(updated); setPaying(null); }}
        />
      )}
    </div>
  );
};

export default MembershipAdmin;
