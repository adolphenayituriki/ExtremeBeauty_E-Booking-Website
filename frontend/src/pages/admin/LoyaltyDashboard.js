import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { FiUsers, FiActivity, FiGift, FiArrowRight, FiCamera, FiCheckCircle } from 'react-icons/fi';
import { adminLoyaltyApi } from '../../utils/loyaltyApi';

const fmtDate = (d) => d ? new Date(d).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }) : '';

const LoyaltyDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await adminLoyaltyApi.getDashboard();
      setData(res.data || res);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (loading) return <div className="flex items-center justify-center py-32"><div className="w-8 h-8 border-2 border-gray-300 border-t-gold rounded-full animate-spin" /></div>;

  const s = data?.stats || {};
  const members = data?.recentMembers || [];
  const visits = data?.recentVisits || [];

  const cards = [
    { label: 'Total Members', value: s.totalMembers || 0, icon: <FiUsers size={16} />, to: '/admin/loyalty/members' },
    { label: 'Active Members', value: s.activeMembers || 0, icon: <FiCheckCircle size={16} />, to: '/admin/loyalty/members' },
    { label: 'Visits Recorded', value: s.totalVisits || 0, icon: <FiActivity size={16} />, to: '/admin/loyalty/scan' },
    { label: 'Free Rewards Ready', value: s.rewardsAvailable || 0, icon: <FiGift size={16} />, to: '/admin/loyalty/members' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-cormorant font-bold text-2xl text-black">Loyalty Program</h1>
          <p className="text-gray-500 mt-1 text-sm">Simple stamp card: 3 visits, 4th service free.</p>
        </div>
        <Link to="/admin/loyalty/scan" className="btn-primary px-5 py-2.5 text-[0.72rem] inline-flex items-center gap-2"><FiCamera size={15} /> Scan Customer Card</Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {cards.map((c) => (
          <Link key={c.label} to={c.to} className="group glass-card rounded-xl p-4 hover:-translate-y-0.5 transition-all duration-300">
            <div className="flex items-center justify-between mb-3">
              <div className="w-8 h-8 rounded-lg bg-black text-gold flex items-center justify-center">{c.icon}</div>
              <FiArrowRight size={13} className="text-gray-300 group-hover:text-gold transition-colors" />
            </div>
            <p className="font-cormorant font-bold text-2xl text-black leading-none">{c.value}</p>
            <p className="text-[0.6rem] text-gray-500 uppercase tracking-[1.5px] font-medium mt-1.5">{c.label}</p>
          </Link>
        ))}
      </div>

      <div className="glass-card rounded-xl p-5 border border-gold/15 bg-gold/[0.03]">
        <h3 className="font-cormorant font-semibold text-lg text-black mb-2">How it works</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
          <div className="flex gap-3"><span className="w-6 h-6 rounded-full bg-gold/10 text-gold text-[0.65rem] font-bold flex items-center justify-center shrink-0">1</span><p className="text-gray-600"><span className="text-black font-medium">Customer creates a card</span> on the website and shows their QR code.</p></div>
          <div className="flex gap-3"><span className="w-6 h-6 rounded-full bg-gold/10 text-gold text-[0.65rem] font-bold flex items-center justify-center shrink-0">2</span><p className="text-gray-600"><span className="text-black font-medium">You scan it</span> after a service and confirm the visit. +1 stamp.</p></div>
          <div className="flex gap-3"><span className="w-6 h-6 rounded-full bg-gold/10 text-gold text-[0.65rem] font-bold flex items-center justify-center shrink-0">3</span><p className="text-gray-600"><span className="text-black font-medium">After 3 visits</span>, the 4th service is free. Redeem it from the member page.</p></div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-black/5 flex items-center justify-between">
            <h3 className="text-[0.98rem] font-cormorant font-semibold text-black">Recent Members</h3>
            <Link to="/admin/loyalty/members" className="text-[0.7rem] text-gray-500 hover:text-gold flex items-center gap-1">View all <FiArrowRight size={12} /></Link>
          </div>
          {members.length === 0 ? <p className="p-5 text-sm text-gray-400">No members yet.</p> : (
            <div className="divide-y divide-black/5">
              {members.map((m) => (
                <Link key={m._id} to="/admin/loyalty/members" className="px-4 py-3 flex items-center gap-3 hover:bg-white/70 transition-colors">
                  <div className="w-9 h-9 rounded-full bg-black text-white flex items-center justify-center text-[0.68rem] font-semibold shrink-0">{(m.firstName?.[0] || '') + (m.lastName?.[0] || '')}</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[0.82rem] font-semibold text-black truncate">{m.firstName} {m.lastName}</p>
                    <p className="text-[0.66rem] text-gray-400 truncate">{m.membershipId} · {m.phone}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-[0.72rem] font-medium text-black">{m.stamps || 0}/3 stamps</p>
                    <p className="text-[0.6rem] text-gray-400">{fmtDate(m.createdAt)}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="glass-card rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-black/5 flex items-center justify-between">
            <h3 className="text-[0.98rem] font-cormorant font-semibold text-black">Recent Visits</h3>
            <Link to="/admin/loyalty/scan" className="text-[0.7rem] text-gray-500 hover:text-gold flex items-center gap-1">Scan card <FiArrowRight size={12} /></Link>
          </div>
          {visits.length === 0 ? <p className="p-5 text-sm text-gray-400">No visits recorded yet.</p> : (
            <div className="divide-y divide-black/5">
              {visits.map((v) => (
                <div key={v._id} className="px-4 py-3 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-gold/10 text-gold flex items-center justify-center shrink-0"><FiCheckCircle size={15} /></div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[0.82rem] font-semibold text-black truncate">{v.member?.firstName} {v.member?.lastName}</p>
                    <p className="text-[0.66rem] text-gray-400 truncate">{v.service}</p>
                  </div>
                  <div className="text-right shrink-0">
                    {v.rewardEarned && <p className="text-[0.58rem] font-semibold uppercase tracking-wider text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full mb-1">Free reward</p>}
                    <p className="text-[0.6rem] text-gray-400">{fmtDate(v.visitedAt)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default LoyaltyDashboard;
