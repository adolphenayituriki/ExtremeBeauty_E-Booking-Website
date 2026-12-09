import React, { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-toastify';
import { FiSearch, FiEye, FiX, FiLoader, FiGift, FiCheckCircle, FiPauseCircle, FiPlayCircle, FiPhone, FiMail, FiCreditCard, FiCalendar } from 'react-icons/fi';
import { adminLoyaltyApi } from '../../utils/loyaltyApi';

const fmtDate = (d) => d ? new Date(d).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
const fmtDateTime = (d) => d ? new Date(d).toLocaleString('en-US', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';

const StatusBadge = ({ status }) => (
  <span className={`px-2 py-0.5 text-[0.58rem] font-semibold uppercase tracking-wider rounded-full ${status === 'active' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
    {status}
  </span>
);

const LoyaltyMembers = () => {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0, limit: 20 });
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminLoyaltyApi.getMembers({ page, limit: 20, search });
      const data = res.data || res;
      setMembers(data.members || []);
      setPagination(data.pagination || { page: 1, pages: 1, total: 0, limit: 20 });
    } catch (e) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => { load(); }, [load]);

  const openMember = async (m) => {
    setSelected(m);
    setDetailLoading(true);
    try {
      const res = await adminLoyaltyApi.getMember(m._id);
      setDetail(res.data || res);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setDetailLoading(false);
    }
  };

  const toggleStatus = async (member) => {
    const next = member.membershipStatus === 'active' ? 'suspended' : 'active';
    setActionLoading(member._id);
    try {
      await adminLoyaltyApi.updateMemberStatus(member._id, next);
      toast.success(next === 'active' ? 'Member reactivated' : 'Member suspended');
      load();
      if (detail?.member?._id === member._id) openMember(member);
      setSelected(null);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setActionLoading('');
    }
  };

  const redeem = async (member) => {
    if (!window.confirm(`Redeem 1 free service for ${member.firstName} ${member.lastName}?`)) return;
    setActionLoading('redeem-' + member._id);
    try {
      await adminLoyaltyApi.redeemReward(member._id);
      toast.success('Free service redeemed');
      load();
      if (selected) openMember(selected);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setActionLoading('');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-cormorant font-bold text-2xl text-black">Loyalty Members</h1>
        <p className="text-gray-500 mt-1 text-sm">View members, stamps, and redeem free rewards.</p>
      </div>

      <div className="glass-card rounded-xl p-4">
        <div className="relative">
          <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            value={search}
            onChange={(e) => { setPage(1); setSearch(e.target.value); }}
            placeholder="Search by name, email, phone, or membership ID..."
            className="glass-input w-full pl-10 pr-4 py-2.5 rounded-lg text-black placeholder:text-gray-400 focus:border-gold/50"
          />
        </div>
      </div>

      <div className="glass-card rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-12 flex justify-center"><div className="w-8 h-8 border-2 border-gray-300 border-t-gold rounded-full animate-spin" /></div>
        ) : members.length === 0 ? (
          <div className="p-12 text-center text-gray-500 text-sm">No members found.</div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-black/5 bg-gray-50/50">
                    <th className="px-4 py-3 text-left text-[0.6rem] uppercase tracking-[2px] text-gray-400 font-medium">Member</th>
                    <th className="px-4 py-3 text-left text-[0.6rem] uppercase tracking-[2px] text-gray-400 font-medium hidden md:table-cell">Contact</th>
                    <th className="px-4 py-3 text-left text-[0.6rem] uppercase tracking-[2px] text-gray-400 font-medium">Stamps</th>
                    <th className="px-4 py-3 text-left text-[0.6rem] uppercase tracking-[2px] text-gray-400 font-medium">Reward</th>
                    <th className="px-4 py-3 text-left text-[0.6rem] uppercase tracking-[2px] text-gray-400 font-medium hidden sm:table-cell">Status</th>
                    <th className="px-4 py-3 text-right text-[0.6rem] uppercase tracking-[2px] text-gray-400 font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/5">
                  {members.map((m) => (
                    <tr key={m._id} className="hover:bg-white/70 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-black text-white flex items-center justify-center text-[0.68rem] font-semibold shrink-0">{(m.firstName?.[0] || '') + (m.lastName?.[0] || '')}</div>
                          <div className="min-w-0">
                            <p className="font-medium text-black text-[0.85rem] truncate">{m.firstName} {m.lastName}</p>
                            <p className="text-[0.65rem] text-gold font-mono">{m.membershipId}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 hidden md:table-cell">
                        <p className="text-[0.75rem] text-black">{m.phone}</p>
                        <p className="text-[0.65rem] text-gray-400 truncate max-w-[220px]">{m.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          {[1,2,3].map((i) => <span key={i} className={`w-2.5 h-2.5 rounded-full ${i <= (m.stamps || 0) ? 'bg-gold' : 'bg-gray-200'}`} />)}
                          <span className="ml-2 text-[0.72rem] text-gray-500">{m.stamps || 0}/3</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {(m.freeRewards || 0) > 0
                          ? <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[0.6rem] font-semibold uppercase tracking-wider"><FiGift size={10} /> {m.freeRewards} free</span>
                          : <span className="text-[0.72rem] text-gray-400">—</span>}
                      </td>
                      <td className="px-4 py-3 hidden sm:table-cell"><StatusBadge status={m.membershipStatus} /></td>
                      <td className="px-4 py-3 text-right">
                        <button onClick={() => openMember(m)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[0.7rem] font-medium text-gray-600 hover:text-gold hover:bg-gold/5 border border-transparent hover:border-gold/20 bg-transparent cursor-pointer transition-all">
                          <FiEye size={14} /> View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {pagination.pages > 1 && (
              <div className="px-4 py-3 border-t border-black/5 flex items-center justify-between">
                <p className="text-xs text-gray-500">Page {pagination.page} of {pagination.pages} ({pagination.total} members)</p>
                <div className="flex gap-2">
                  <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="px-3 py-1.5 text-xs rounded-lg border border-gray-200 bg-white disabled:opacity-50 cursor-pointer">Prev</button>
                  <button onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))} disabled={page === pagination.pages} className="px-3 py-1.5 text-xs rounded-lg border border-gray-200 bg-white disabled:opacity-50 cursor-pointer">Next</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Detail modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4" role="dialog" aria-modal="true" onClick={() => { setSelected(null); setDetail(null); }}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <div className="relative w-full sm:max-w-[640px] bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col animate-fade-in-up" onClick={(e) => e.stopPropagation()}>
            <div className="bg-gray-950 text-white px-4 py-3 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-full bg-white/10 border border-white/15 flex items-center justify-center text-white font-cormorant font-bold shrink-0">
                  {(selected.firstName?.[0] || '') + (selected.lastName?.[0] || '')}
                </div>
                <div className="min-w-0">
                  <h3 className="text-[1rem] font-cormorant font-semibold truncate">{selected.firstName} {selected.lastName}</h3>
                  <p className="text-[0.6rem] text-gold font-mono">{selected.membershipId}</p>
                </div>
              </div>
              <button onClick={() => { setSelected(null); setDetail(null); }} className="text-gray-400 hover:text-white bg-transparent border-none cursor-pointer"><FiX size={19} /></button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4">
              {detailLoading || !detail ? (
                <div className="py-12 flex justify-center"><div className="w-7 h-7 border-2 border-gray-300 border-t-gold rounded-full animate-spin" /></div>
              ) : (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                    <div className="rounded-lg bg-gray-50 p-3 text-center"><p className="text-[0.55rem] uppercase tracking-[1.5px] text-gray-400">Stamps</p><p className="font-cormorant font-bold text-2xl text-black mt-1">{detail.member.stamps || 0}/3</p></div>
                    <div className="rounded-lg bg-gray-50 p-3 text-center"><p className="text-[0.55rem] uppercase tracking-[1.5px] text-gray-400">Free Rewards</p><p className="font-cormorant font-bold text-2xl text-gold mt-1">{detail.member.freeRewards || 0}</p></div>
                    <div className="rounded-lg bg-gray-50 p-3 text-center"><p className="text-[0.55rem] uppercase tracking-[1.5px] text-gray-400">Visits</p><p className="font-cormorant font-bold text-2xl text-black mt-1">{detail.member.visitCount || 0}</p></div>
                    <div className="rounded-lg bg-gray-50 p-3 text-center"><p className="text-[0.55rem] uppercase tracking-[1.5px] text-gray-400">Redeemed</p><p className="font-cormorant font-bold text-2xl text-black mt-1">{detail.member.rewardsRedeemed || 0}</p></div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 mb-4 text-sm">
                    <div className="flex items-center gap-2.5 border-b border-black/5 py-2"><FiMail size={14} className="text-gray-400" /><span className="text-gray-700 break-all">{detail.member.email}</span></div>
                    <div className="flex items-center gap-2.5 border-b border-black/5 py-2"><FiPhone size={14} className="text-gray-400" /><span className="text-gray-700">{detail.member.phone}</span></div>
                    <div className="flex items-center gap-2.5 border-b border-black/5 py-2"><FiCreditCard size={14} className="text-gray-400" /><span className="text-gray-700 font-mono text-gold">{detail.member.membershipId}</span></div>
                    <div className="flex items-center gap-2.5 border-b border-black/5 py-2"><FiCalendar size={14} className="text-gray-400" /><span className="text-gray-700">Joined {fmtDate(detail.member.createdAt)}</span></div>
                  </div>

                  <div className="flex flex-wrap gap-2 mb-5">
                    {(detail.member.freeRewards || 0) > 0 && (
                      <button onClick={() => redeem(detail.member)} disabled={actionLoading === 'redeem-' + detail.member._id} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-gold text-black text-[0.7rem] font-semibold uppercase tracking-[1px] hover:bg-gold-light cursor-pointer disabled:opacity-50 border-none">
                        {actionLoading === 'redeem-' + detail.member._id ? <FiLoader size={13} className="animate-spin" /> : <FiGift size={13} />} Redeem Free Service
                      </button>
                    )}
                    <button onClick={() => toggleStatus(detail.member)} disabled={actionLoading === detail.member._id} className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-[0.7rem] font-semibold uppercase tracking-[1px] cursor-pointer disabled:opacity-50 border-none ${detail.member.membershipStatus === 'active' ? 'bg-amber-100 text-amber-800 hover:bg-amber-200' : 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'}`}>
                      {actionLoading === detail.member._id ? <FiLoader size={13} className="animate-spin" /> : detail.member.membershipStatus === 'active' ? <FiPauseCircle size={13} /> : <FiPlayCircle size={13} />}
                      {detail.member.membershipStatus === 'active' ? 'Suspend' : 'Reactivate'}
                    </button>
                  </div>

                  <div className="border-t border-black/5 pt-4">
                    <h4 className="font-cormorant font-semibold text-lg text-black mb-3">Visit History</h4>
                    {(!detail.visits || detail.visits.length === 0) ? (
                      <p className="text-sm text-gray-400">No visits recorded yet.</p>
                    ) : (
                      <div className="space-y-2">
                        {detail.visits.map((v) => (
                          <div key={v._id} className="flex items-center justify-between gap-3 py-2 border-b border-black/5 last:border-0">
                            <div>
                              <p className="text-sm font-medium text-black">{v.service}</p>
                              <p className="text-xs text-gray-400">{fmtDateTime(v.visitedAt)}{v.recordedByName ? ` · by ${v.recordedByName}` : ''}</p>
                            </div>
                            {v.rewardEarned && <span className="text-[0.58rem] font-semibold uppercase tracking-wider text-amber-700 bg-amber-50 px-2 py-1 rounded-full shrink-0">Reward earned</span>}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LoyaltyMembers;
