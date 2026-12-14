import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
  FiSearch, FiX, FiLoader, FiGift, FiPauseCircle, FiPlayCircle, FiPhone, FiMail, FiCreditCard,
  FiCalendar, FiCamera, FiChevronLeft, FiChevronRight, FiClock, FiCheckCircle, FiCopy, FiTrash2,
} from 'react-icons/fi';
import { adminLoyaltyApi } from '../../utils/loyaltyApi';
import {
  Avatar, StatusBadge, RewardBadge, StampProgress, Spinner, PageHeader, fullNameOf, fmtDate, fmtDateTime, timeAgo, btn, STAMPS_PER_REWARD,
} from './adminUi';

const FILTERS = [
  ['all', 'All'],
  ['reward', 'Reward ready'],
  ['active', 'Active'],
  ['suspended', 'Suspended'],
];
const PAGE_SIZE = 20;

/* ---------------- Member detail drawer ---------------- */
const MemberDrawer = ({ memberId, onClose, onChanged }) => {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [confirming, setConfirming] = useState(''); // 'redeem' | 'suspend' | 'delete'
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const load = useCallback(async () => {
    try {
      const res = await adminLoyaltyApi.getMember(memberId);
      const next = res?.data || res;
      if (!next?.member) {
        setDetail(null);
        toast.error('Member not found');
        return;
      }
      setDetail(next);
    } catch (e) {
      toast.error(e.message || 'Could not load member');
      setDetail(null);
    } finally {
      setLoading(false);
    }
  }, [memberId]);

  useEffect(() => { setLoading(true); setDetail(null); setConfirming(''); load(); }, [load]);

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onCloseRef.current(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const m = detail?.member;
  const visits = Array.isArray(detail?.visits) ? detail.visits : [];

  const redeem = async () => {
    setBusy('redeem');
    try {
      await adminLoyaltyApi.redeemReward(m._id);
      toast.success('Free service redeemed');
      setConfirming('');
      await load();
      onChanged();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy('');
    }
  };

  const setStatus = async (status) => {
    setBusy('status');
    try {
      await adminLoyaltyApi.updateMemberStatus(m._id, status);
      toast.success(status === 'active' ? 'Membership reactivated' : 'Membership suspended');
      setConfirming('');
      await load();
      onChanged();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy('');
    }
  };

  const deleteMember = async () => {
    setBusy('delete');
    try {
      await adminLoyaltyApi.deleteMember(m._id);
      toast.success('Loyalty account deleted');
      setConfirming('');
      onChanged();
      onClose();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy('');
    }
  };

  const copy = (text, what) => {
    navigator.clipboard?.writeText(text).then(() => toast.success(`${what} copied`), () => {});
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Member details">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-[2px]" onClick={onClose} />
      <aside className="relative w-full sm:max-w-[520px] h-full bg-[#faf8f5] shadow-2xl flex flex-col animate-fade-in-up sm:animate-none">
        {/* Header */}
        <div className="bg-gradient-to-br from-[#111111] to-[#2b2b2b] text-white px-5 pt-5 pb-6 shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {m ? <Avatar member={m} size="lg" /> : <div className="w-12 h-12 rounded-full bg-white/10" />}
              <div className="min-w-0">
                <h2 className="font-cormorant font-bold text-2xl leading-tight truncate text-white">{m ? fullNameOf(m) : 'Loading…'}</h2>
                {m && (
                  <div className="flex items-center gap-2 mt-1">
                    <button onClick={() => copy(m.membershipId, 'Member ID')} className="font-mono text-xs text-[#e3cfae] bg-transparent border-none p-0 cursor-pointer inline-flex items-center gap-1 hover:underline" title="Copy member ID">
                      {m.membershipId} <FiCopy size={11} />
                    </button>
                    <StatusBadge status={m.membershipStatus} />
                  </div>
                )}
              </div>
            </div>
            <button onClick={onClose} aria-label="Close" className="w-9 h-9 rounded-full flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 bg-transparent border-none cursor-pointer shrink-0">
              <FiX size={20} />
            </button>
          </div>

          {m && (
            <div className="mt-5 flex items-center justify-between gap-3 flex-wrap">
              <StampProgress stamps={m.stamps || 0} freeRewards={m.freeRewards || 0} size="md" />
              <p className="text-sm text-white/80">
                {(m.freeRewards || 0) > 0
                  ? <span className="font-semibold text-[#e3cfae]">{m.freeRewards} free service{m.freeRewards === 1 ? '' : 's'} waiting — redeem on the next visit</span>
                  : `${STAMPS_PER_REWARD - (m.stamps || 0)} visit${STAMPS_PER_REWARD - (m.stamps || 0) === 1 ? '' : 's'} to a free service`}
              </p>
            </div>
          )}
        </div>

        {loading ? (
          <div className="flex-1 flex items-center justify-center"><Spinner /></div>
        ) : !m ? (
          <div className="flex-1 flex items-center justify-center px-6 text-center">
            <div>
              <p className="text-sm font-semibold text-black m-0">Member not found</p>
              <p className="text-sm text-gray-500 mt-1 mb-4">This loyalty account may have been deleted or the link is invalid.</p>
              <button onClick={onClose} className={btn.ghost}>Close</button>
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto">
            {/* Actions */}
            <div className="px-5 py-4 bg-white border-b border-black/[0.06] space-y-3">
              <div className="grid grid-cols-2 gap-2">
                {m.membershipStatus === 'active' ? (
                  <Link to={`/admin/loyalty/scan?mid=${encodeURIComponent(m.membershipId)}`} className={btn.primary}>
                    <FiCamera size={15} /> Record visit
                  </Link>
                ) : (
                  <span className={`${btn.primary} opacity-50 cursor-not-allowed`} title="Reactivate the membership first"><FiCamera size={15} /> Record visit</span>
                )}
                <button onClick={() => setConfirming('redeem')} disabled={(m.freeRewards || 0) < 1 || m.membershipStatus !== 'active' || !!busy} className={btn.gold}>
                  <FiGift size={15} /> Redeem free
                </button>
              </div>

              {confirming === 'redeem' && (
                <div className="rounded-xl border border-[#b8956a]/60 bg-[#faf8f5] p-3">
                  <p className="text-sm text-black"><span className="font-semibold">Redeem 1 free service</span> for {fullNameOf(m)}? This can't be undone.</p>
                  <div className="mt-2 flex gap-2 justify-end">
                    <button onClick={() => setConfirming('')} className={btn.ghost}>Cancel</button>
                    <button onClick={redeem} disabled={busy === 'redeem'} className={btn.gold}>
                      {busy === 'redeem' ? <FiLoader size={14} className="animate-spin" /> : <FiCheckCircle size={14} />} Yes, redeem
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Numbers */}
            <div className="grid grid-cols-4 gap-px bg-black/[0.06] border-b border-black/[0.06]">
              {[
                ['Visits', m.visitCount || 0],
                ['Stamps', `${m.stamps || 0}/${STAMPS_PER_REWARD}`],
                ['Ready', m.freeRewards || 0],
                ['Redeemed', m.rewardsRedeemed || 0],
              ].map(([label, value]) => (
                <div key={label} className="bg-white px-2 py-3 text-center">
                  <p className="font-cormorant font-bold text-2xl text-black leading-none">{value}</p>
                  <p className="mt-1 text-[0.6rem] uppercase tracking-[1.2px] text-gray-500 font-semibold">{label}</p>
                </div>
              ))}
            </div>

            {/* Contact */}
            <div className="px-5 py-4 bg-white border-b border-black/[0.06] grid grid-cols-1 gap-2.5 text-sm">
              {m.phone && <a href={`tel:${m.phone}`} className="flex items-center gap-3 text-gray-800 hover:text-[#7a5d3b]"><FiPhone size={15} className="text-gray-400 shrink-0" />{m.phone}</a>}
              <a href={`mailto:${m.email}`} className="flex items-center gap-3 text-gray-800 hover:text-[#7a5d3b] break-all"><FiMail size={15} className="text-gray-400 shrink-0" />{m.email}</a>
              <p className="flex items-center gap-3 text-gray-800 m-0"><FiCalendar size={15} className="text-gray-400 shrink-0" />Joined {fmtDate(m.createdAt)}</p>
              <p className="flex items-center gap-3 text-gray-800 m-0"><FiClock size={15} className="text-gray-400 shrink-0" />Last visit {timeAgo(m.lastVisitAt)}</p>
            </div>

            {/* History */}
            <div className="px-5 py-4">
              <h3 className="font-cormorant font-semibold text-xl text-black mb-3">History</h3>
              {visits.length === 0 ? (
                <p className="text-sm text-gray-400 py-4">No visits recorded yet.</p>
              ) : (
                <ol className="relative list-none m-0 p-0 border-l-2 border-[#e3d5c0] ml-2 space-y-4">
                  {visits.map((v) => {
                    const redemption = v.kind === 'redemption';
                    return (
                      <li key={v._id} className="pl-5 relative">
                        <span className={`absolute -left-[9px] top-1 w-4 h-4 rounded-full ring-4 ring-[#faf8f5] ${redemption ? 'bg-[#111111]' : v.rewardEarned ? 'bg-[#b8956a]' : 'bg-emerald-500'}`} />
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-black">{redemption ? 'Free service redeemed' : v.service}</p>
                            <p className="text-xs text-gray-500">{fmtDateTime(v.visitedAt)}{v.recordedByName ? ` · ${v.recordedByName}` : ''}</p>
                            {v.note && !redemption && <p className="text-xs text-gray-600 mt-1 italic">{'“'}{v.note}{'”'}</p>}
                          </div>
                          {redemption
                            ? <span className="text-[0.6rem] font-bold uppercase tracking-wider text-[#111111] bg-[#e3cfae] px-2 py-0.5 rounded-full shrink-0">Redeemed</span>
                            : v.rewardEarned && <span className="text-[0.6rem] font-bold uppercase tracking-wider text-[#6b5132] bg-[#ecdfcb] px-2 py-0.5 rounded-full shrink-0">Reward earned</span>}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>

            {/* Danger zone */}
            <div className="px-5 pb-6 space-y-3">
              {confirming === 'suspend' ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3">
                  <p className="text-sm text-rose-900"><span className="font-semibold">Suspend this membership?</span> The customer can't sign in and no visits can be recorded until you reactivate it. Stamps and rewards are kept.</p>
                  <div className="mt-2 flex gap-2 justify-end">
                    <button onClick={() => setConfirming('')} className={btn.ghost}>Cancel</button>
                    <button onClick={() => setStatus('suspended')} disabled={busy === 'status'} className={btn.danger}>
                      {busy === 'status' ? <FiLoader size={14} className="animate-spin" /> : <FiPauseCircle size={14} />} Suspend
                    </button>
                  </div>
                </div>
              ) : m.membershipStatus === 'active' ? (
                <button onClick={() => setConfirming('suspend')} className={`${btn.danger} w-full`}><FiPauseCircle size={15} /> Suspend membership</button>
              ) : (
                <button onClick={() => setStatus('active')} disabled={busy === 'status'} className={`${btn.success} w-full`}>
                  {busy === 'status' ? <FiLoader size={14} className="animate-spin" /> : <FiPlayCircle size={15} />} Reactivate membership
                </button>
              )}

              {confirming === 'delete' ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3">
                  <p className="text-sm text-rose-900"><span className="font-semibold">Delete this loyalty account?</span> This removes the member and visit history. An email will be sent to the member as a record.</p>
                  <div className="mt-2 flex gap-2 justify-end">
                    <button onClick={() => setConfirming('')} className={btn.ghost}>Cancel</button>
                    <button onClick={deleteMember} disabled={busy === 'delete'} className={btn.danger}>
                      {busy === 'delete' ? <FiLoader size={14} className="animate-spin" /> : <FiTrash2 size={14} />} Delete account
                    </button>
                  </div>
                </div>
              ) : (
                <button onClick={() => setConfirming('delete')} disabled={!!busy} className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-white px-3 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-60">
                  <FiTrash2 size={15} /> Delete account
                </button>
              )}
            </div>
          </div>
        )}
      </aside>
    </div>
  );
};

/* ---------------- Members list ---------------- */
const LoyaltyMembers = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const filter = FILTERS.some(([k]) => k === searchParams.get('filter')) ? searchParams.get('filter') : 'all';
  const openId = searchParams.get('member');

  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const requestId = useRef(0);

  // Search after the admin stops typing (not on every key).
  useEffect(() => {
    const t = setTimeout(() => { setSearch(searchInput.trim()); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    try {
      const res = await adminLoyaltyApi.getMembers({ page, limit: PAGE_SIZE, search, filter });
      if (id !== requestId.current) return; // a newer search already replaced this one
      const data = res.data || res;
      setMembers(data.members || []);
      setPagination(data.pagination || { page: 1, pages: 1, total: 0 });
    } catch (e) {
      if (id === requestId.current) toast.error(e.message);
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [page, search, filter]);

  useEffect(() => { load(); }, [load]);

  const setParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value); else next.delete(key);
    setSearchParams(next, { replace: key !== 'member' });
  };
  const setFilter = (f) => { setPage(1); setParam('filter', f === 'all' ? '' : f); };
  const openMember = (m) => setParam('member', m._id);
  const closeMember = useCallback(() => {
    setSearchParams((prev) => { const n = new URLSearchParams(prev); n.delete('member'); return n; });
  }, [setSearchParams]);

  const from = pagination.total ? (pagination.page - 1) * PAGE_SIZE + 1 : 0;
  const to = Math.min(pagination.page * PAGE_SIZE, pagination.total);

  return (
    <div className="space-y-5">
      <PageHeader title="Members" subtitle="Find a customer, check their stamps, redeem rewards and manage their membership.">
        <Link to="/admin/loyalty/scan" className={btn.primary}><FiCamera size={15} /> Scan card</Link>
      </PageHeader>

      {/* Toolbar */}
      <div className="bg-white rounded-2xl border border-black/[0.06] p-3 sm:p-4 space-y-3">
        <div className="relative">
          <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search name, phone, email or member ID"
            aria-label="Search members"
            className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-black/10 bg-[#faf8f5] text-sm text-black placeholder:text-gray-400 focus:outline-none focus:border-[#b8956a] focus:ring-2 focus:ring-[#d4b896]/50"
          />
          {searchInput && (
            <button onClick={() => setSearchInput('')} aria-label="Clear search" className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center text-gray-400 hover:text-black hover:bg-black/5 bg-transparent border-none cursor-pointer">
              <FiX size={15} />
            </button>
          )}
        </div>
        <div className="flex gap-2 overflow-x-auto -mx-1 px-1 pb-0.5" role="tablist" aria-label="Filter members">
          {FILTERS.map(([key, label]) => (
            <button
              key={key}
              role="tab"
              aria-selected={filter === key}
              onClick={() => setFilter(key)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border cursor-pointer transition-colors ${filter === key ? 'bg-[#111111] text-[#e3cfae] border-[#111111]' : 'bg-white text-gray-600 border-black/10 hover:border-[#b8956a]'}`}
            >
              {key === 'reward' && <FiGift size={11} className="inline mr-1 -mt-0.5" />}{label}
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      <div className="bg-white rounded-2xl border border-black/[0.06] overflow-hidden">
        {loading && members.length === 0 ? <Spinner className="py-16" /> : members.length === 0 ? (
          <div className="py-16 px-6 text-center">
            <p className="font-cormorant text-xl text-black">No members found</p>
            <p className="text-sm text-gray-500 mt-1">{search ? 'Try another name, phone number or member ID.' : 'Customers appear here after they create a card on the website.'}</p>
          </div>
        ) : (
          <div className={loading ? 'opacity-60 transition-opacity' : ''}>
            {/* Desktop table */}
            <table className="w-full hidden md:table">
              <thead>
                <tr className="border-b border-black/[0.06] bg-[#faf8f5]">
                  {['Member', 'Contact', 'Progress', 'Last visit', 'Status', ''].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-[0.62rem] uppercase tracking-[1.5px] text-gray-500 font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05]">
                {members.map((m) => (
                  <tr key={m._id} onClick={() => openMember(m)} className="hover:bg-[#faf8f5] transition-colors cursor-pointer">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar member={m} size="sm" />
                        <div className="min-w-0">
                          <p className="font-semibold text-black text-sm truncate max-w-[200px]">{fullNameOf(m)}</p>
                          <p className="text-xs text-[#7a5d3b] font-mono">{m.membershipId}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-sm text-black">{m.phone || '—'}</p>
                      <p className="text-xs text-gray-500 truncate max-w-[220px]">{m.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <StampProgress stamps={m.stamps || 0} freeRewards={m.freeRewards || 0} />
                        <RewardBadge count={m.freeRewards || 0} />
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 whitespace-nowrap">{timeAgo(m.lastVisitAt)}</td>
                    <td className="px-4 py-3"><StatusBadge status={m.membershipStatus} /></td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={(e) => { e.stopPropagation(); openMember(m); }} className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[#111111] bg-white border border-black/10 hover:border-[#b8956a] hover:bg-[#f3ece2] cursor-pointer">
                        Open
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Mobile cards */}
            <ul className="md:hidden divide-y divide-black/[0.05] list-none m-0 p-0">
              {members.map((m) => (
                <li key={m._id}>
                  <button onClick={() => openMember(m)} className="w-full text-left px-4 py-3.5 flex items-center gap-3 bg-transparent border-none cursor-pointer hover:bg-[#faf8f5]">
                    <Avatar member={m} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-black text-sm truncate">{fullNameOf(m)}</p>
                        {m.membershipStatus !== 'active' && <StatusBadge status={m.membershipStatus} />}
                      </div>
                      <p className="text-xs text-gray-500 truncate"><span className="font-mono text-[#7a5d3b]">{m.membershipId}</span>{m.phone ? ` · ${m.phone}` : ''}</p>
                      <div className="mt-1.5 flex items-center gap-2">
                        <StampProgress stamps={m.stamps || 0} freeRewards={m.freeRewards || 0} />
                        <RewardBadge count={m.freeRewards || 0} />
                      </div>
                    </div>
                    <FiChevronRight className="text-gray-300 shrink-0" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {pagination.total > 0 && (
          <div className="px-4 py-3 border-t border-black/[0.06] flex items-center justify-between gap-3 bg-[#faf8f5]">
            <p className="text-xs text-gray-500">{from}{'–'}{to} of {pagination.total} member{pagination.total === 1 ? '' : 's'}</p>
            {pagination.pages > 1 && (
              <div className="flex gap-2">
                <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1} aria-label="Previous page" className={`${btn.ghost} px-2.5 py-1.5`}><FiChevronLeft size={16} /></button>
                <span className="text-xs text-gray-600 self-center">{page} / {pagination.pages}</span>
                <button onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))} disabled={page >= pagination.pages} aria-label="Next page" className={`${btn.ghost} px-2.5 py-1.5`}><FiChevronRight size={16} /></button>
              </div>
            )}
          </div>
        )}
      </div>

      {openId && <MemberDrawer memberId={openId} onClose={closeMember} onChanged={load} />}
    </div>
  );
};

export default LoyaltyMembers;
