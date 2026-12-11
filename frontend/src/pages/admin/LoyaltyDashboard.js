import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { FiUsers, FiActivity, FiGift, FiArrowRight, FiCamera, FiCheckCircle, FiAward, FiRefreshCw, FiUserPlus } from 'react-icons/fi';
import { adminLoyaltyApi } from '../../utils/loyaltyApi';
import { Avatar, StampProgress, StatCard, Spinner, PageHeader, Panel, RewardBadge, fullNameOf, timeAgo, fmtDate, btn } from './adminUi';

const memberLink = (m) => `/admin/loyalty/members?member=${m._id}`;

const Empty = ({ children }) => <p className="px-5 py-10 text-center text-sm text-gray-400">{children}</p>;

const LoyaltyDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await adminLoyaltyApi.getDashboard();
      setData(res.data || res);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (loading) return <Spinner className="py-32" />;

  const s = data?.stats || {};
  const members = data?.recentMembers || [];
  const visits = data?.recentVisits || [];
  const ready = data?.rewardReadyMembers || [];

  return (
    <div className="space-y-6">
      <PageHeader title="Overview" subtitle="3 paid visits earn the 4th service free.">
        <button onClick={() => { setRefreshing(true); load(); }} className={btn.ghost} aria-label="Refresh">
          <FiRefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />
        </button>
        <Link to="/admin/loyalty/members" className={btn.ghost}><FiUsers size={15} /> Members</Link>
        <Link to="/admin/loyalty/scan" className={btn.primary}><FiCamera size={15} /> Scan card</Link>
      </PageHeader>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard as={Link} to="/admin/loyalty/members" icon={<FiUsers size={17} />} label="Members" value={s.totalMembers || 0}
          hint={`${s.newMembersThisMonth || 0} new this month${s.suspendedMembers ? ` · ${s.suspendedMembers} suspended` : ''}`} />
        <StatCard as={Link} to="/admin/loyalty/scan" icon={<FiActivity size={17} />} label="Paid visits" value={s.totalVisits || 0}
          hint={`${s.visitsThisMonth || 0} this month`} />
        <StatCard as={Link} to="/admin/loyalty/members?filter=reward" accent icon={<FiGift size={17} />} label="Rewards ready" value={s.rewardsAvailable || 0}
          hint="Free services waiting" />
        <StatCard icon={<FiAward size={17} />} label="Rewards redeemed" value={s.rewardsRedeemed || 0} hint="Free services given" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Rewards ready: the list staff act on */}
        <div className="lg:col-span-2">
          <Panel
            title="Free service ready"
            action={<Link to="/admin/loyalty/members?filter=reward" className="text-xs font-semibold text-[#a07a2a] hover:underline inline-flex items-center gap-1">All <FiArrowRight size={12} /></Link>}
          >
            {ready.length === 0 ? <Empty>No customer has a free service waiting.</Empty> : (
              <ul className="divide-y divide-black/[0.05] list-none m-0 p-0">
                {ready.map((m) => (
                  <li key={m._id}>
                    <Link to={memberLink(m)} className="px-5 py-3 flex items-center gap-3 hover:bg-[#fdf8ec] transition-colors">
                      <Avatar member={m} size="sm" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-black truncate">{fullNameOf(m)}</p>
                        <p className="text-xs text-gray-500 truncate">{m.membershipId} {'·'} last visit {timeAgo(m.lastVisitAt)}</p>
                      </div>
                      <RewardBadge count={m.freeRewards} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        {/* Recent activity */}
        <div className="lg:col-span-3">
          <Panel
            title="Recent activity"
            action={<Link to="/admin/loyalty/scan" className="text-xs font-semibold text-[#a07a2a] hover:underline inline-flex items-center gap-1">Scan card <FiArrowRight size={12} /></Link>}
          >
            {visits.length === 0 ? <Empty>No visits recorded yet. Scan a customer's card after their service.</Empty> : (
              <ul className="divide-y divide-black/[0.05] list-none m-0 p-0">
                {visits.map((v) => {
                  const redemption = v.kind === 'redemption';
                  const content = (
                    <>
                      <span className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${redemption ? 'bg-[#1f1406] text-[#f6d873]' : v.rewardEarned ? 'bg-[#fbefb0] text-[#8a6628]' : 'bg-emerald-50 text-emerald-600'}`}>
                        {redemption || v.rewardEarned ? <FiGift size={15} /> : <FiCheckCircle size={15} />}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-black truncate">{v.member ? fullNameOf(v.member) : 'Deleted member'}</p>
                        <p className="text-xs text-gray-500 truncate">
                          {redemption ? 'Redeemed free service' : v.service}
                          {v.recordedByName ? ` · by ${v.recordedByName}` : ''}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        {redemption
                          ? <p className="text-[0.6rem] font-bold uppercase tracking-wider text-[#1f1406] bg-[#f6d873] px-2 py-0.5 rounded-full mb-1">Redeemed</p>
                          : v.rewardEarned && <p className="text-[0.6rem] font-bold uppercase tracking-wider text-[#8a6628] bg-[#fbefb0] px-2 py-0.5 rounded-full mb-1">Reward earned</p>}
                        <p className="text-[0.7rem] text-gray-400">{timeAgo(v.visitedAt)}</p>
                      </div>
                    </>
                  );
                  return (
                    <li key={v._id}>
                      {v.member
                        ? <Link to={memberLink(v.member)} className="px-5 py-3 flex items-center gap-3 hover:bg-[#fdf8ec] transition-colors">{content}</Link>
                        : <div className="px-5 py-3 flex items-center gap-3">{content}</div>}
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
        </div>
      </div>

      {/* New members */}
      <Panel
        title="Newest members"
        action={<Link to="/admin/loyalty/members" className="text-xs font-semibold text-[#a07a2a] hover:underline inline-flex items-center gap-1">View all <FiArrowRight size={12} /></Link>}
      >
        {members.length === 0 ? <Empty>No members yet. Customers join from the website's Rewards page.</Empty> : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 divide-y sm:divide-y-0 divide-black/[0.05]">
            {members.map((m) => (
              <Link key={m._id} to={memberLink(m)} className="px-5 py-4 flex items-center gap-3 hover:bg-[#fdf8ec] transition-colors">
                <Avatar member={m} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-black truncate">{fullNameOf(m)}</p>
                  <p className="text-xs text-gray-500 truncate flex items-center gap-1"><FiUserPlus size={11} className="shrink-0" /> Joined {fmtDate(m.createdAt)}</p>
                  <div className="mt-1.5"><StampProgress stamps={m.stamps || 0} freeRewards={m.freeRewards || 0} /></div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </Panel>

      {/* How it works */}
      <section className="rounded-2xl border border-[#d9b24a]/30 bg-gradient-to-br from-[#fdf8ec] to-white p-5">
        <h2 className="font-cormorant font-semibold text-xl text-black mb-3">How staff use it</h2>
        <ol className="grid grid-cols-1 sm:grid-cols-3 gap-4 list-none m-0 p-0">
          {[
            ['Scan the card', 'After a paid service, open Scan card and point the camera at the customer’s QR code (or type their member ID).'],
            ['Record the visit', 'Pick the service and confirm. That adds 1 stamp; the 3rd stamp earns a free service.'],
            ['Redeem the free service', 'When they come for their free 4th service, scan again and press Redeem.'],
          ].map(([title, text], i) => (
            <li key={title} className="flex gap-3">
              <span className="w-7 h-7 rounded-full bg-[#1f1406] text-[#f6d873] text-xs font-bold flex items-center justify-center shrink-0">{i + 1}</span>
              <div>
                <p className="text-sm font-semibold text-black">{title}</p>
                <p className="text-sm text-gray-600 mt-0.5">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
};

export default LoyaltyDashboard;
