import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
  FiCalendar, FiClock, FiCheckCircle, FiInbox, FiArrowRight,
  FiUser, FiMail, FiPhone, FiX, FiMessageSquare, FiTrash2, FiChevronRight, FiLoader,
  FiSend, FiCheck, FiCamera, FiAward, FiGift, FiUsers, FiRefreshCw, FiPlus,
} from 'react-icons/fi';
import { adminFetch } from '../../utils/adminApi';
import { adminLoyaltyApi } from '../../utils/loyaltyApi';
import { StatCard, Panel, Spinner, btn, timeAgo, PremiumBadge } from './adminUi';

const statusConfig = {
  pending: { label: 'Pending', color: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200' },
  approved: { label: 'Approved', color: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' },
  confirmed: { label: 'Confirmed', color: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' },
  cancelled: { label: 'Cancelled', color: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200' },
  completed: { label: 'Completed', color: 'bg-sky-50 text-sky-700 ring-1 ring-sky-200' },
};

const statusOrder = ['pending', 'approved', 'confirmed', 'cancelled', 'completed'];

const fmtLongDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '';

// Booking dates are UTC midnight of the calendar day: compare as "YYYY-MM-DD".
const dayKey = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');
const localKey = (offsetDays = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const isNewBooking = (b) => b.createdAt && Date.now() - new Date(b.createdAt).getTime() < 24 * 60 * 60 * 1000;
const phoneDigits = (phone) => {
  let d = String(phone || '').replace(/\D/g, '');
  if (d.startsWith('0')) d = `250${d.slice(1)}`;
  else if (d.length === 9 && d.startsWith('7')) d = `250${d}`;
  return d;
};
const NewTag = () => <span className="ml-1.5 align-middle px-1.5 py-px rounded-md bg-[#d4b896] text-[#111111] text-[0.55rem] font-bold uppercase tracking-wider">New</span>;

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [selectedContact, setSelectedContact] = useState(null);
  const [updatingStatus, setUpdatingStatus] = useState(null);
  const [deletingBooking, setDeletingBooking] = useState(null);
  const [deletingContact, setDeletingContact] = useState(null);
  const [replyingContact, setReplyingContact] = useState(false);
  const [replySubject, setReplySubject] = useState('');
  const [replyMessage, setReplyMessage] = useState('');
  const [sendingContactReply, setSendingContactReply] = useState(false);
  const [loyalty, setLoyalty] = useState(null);

  const loadStats = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    adminLoyaltyApi.getDashboard().then((d) => setLoyalty(d?.stats || null)).catch(() => { if (!silent) setLoyalty(null); });
    try {
      const data = await adminFetch('/api/stats');
      setStats({ ...data, upcomingBookings: data.upcomingBookings || [] });
    } catch (error) {
      // A failed background refresh keeps what is on screen.
      if (!silent) {
        setStats(null);
        toast.error(error.message);
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
    // Keep the numbers current while the dashboard stays open (paused when the tab is hidden).
    const id = setInterval(() => { if (!document.hidden) loadStats({ silent: true }); }, 60000);
    return () => clearInterval(id);
  }, [loadStats]);

  const updateBookingStatus = async (id, status) => {
    setUpdatingStatus(id);
    try {
      const updated = await adminFetch(`/api/bookings/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      });
      const swap = (list) => list.map((b) => (b._id === id ? updated : b));
      setStats((prev) => ({ ...prev, recentBookings: swap(prev.recentBookings), upcomingBookings: swap(prev.upcomingBookings) }));
      toast.success(`Status updated to ${status}`);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setUpdatingStatus(null);
    }
  };

  const deleteBooking = async (id) => {
    if (!window.confirm('Delete this booking permanently?')) return;
    setDeletingBooking(id);
    try {
      await adminFetch(`/api/bookings/${id}`, { method: 'DELETE' });
      setStats((prev) => ({
        ...prev,
        recentBookings: prev.recentBookings.filter((b) => b._id !== id),
        upcomingBookings: prev.upcomingBookings.filter((b) => b._id !== id),
        totals: { ...prev.totals, bookings: prev.totals.bookings - 1 },
      }));
      setSelectedBooking(null);
      toast.success('Booking deleted');
    } catch (error) {
      toast.error(error.message);
    } finally {
      setDeletingBooking(null);
    }
  };

  const deleteContact = async (id) => {
    if (!window.confirm('Delete this message?')) return;
    setDeletingContact(id);
    try {
      await adminFetch(`/api/contacts/${id}`, { method: 'DELETE' });
      setStats((prev) => ({
        ...prev,
        recentContacts: prev.recentContacts.filter((c) => c._id !== id),
        totals: { ...prev.totals, contacts: prev.totals.contacts - 1 },
      }));
      setSelectedContact(null);
      toast.success('Message deleted');
    } catch (error) {
      toast.error(error.message);
    } finally {
      setDeletingContact(null);
    }
  };

  const handleContactReply = async () => {
    if (!replyMessage.trim()) {
      toast.error('Write a reply message first');
      return;
    }
    setSendingContactReply(true);
    try {
      const res = await adminFetch(`/api/contacts/${selectedContact}/reply`, {
        method: 'POST',
        body: JSON.stringify({ subject: replySubject, message: replyMessage }),
      });
      const contact = res.data || res;
      setStats((prev) => ({ ...prev, recentContacts: prev.recentContacts.map((c) => (c._id === contact._id ? contact : c)) }));
      toast.success(res.message || 'Reply sent');
      setReplyingContact(false);
      setReplyMessage('');
      setReplySubject('');
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSendingContactReply(false);
    }
  };

  const activeBooking = selectedBooking ? [...stats.recentBookings, ...stats.upcomingBookings].find((b) => b._id === selectedBooking) : null;
  const activeContact = selectedContact ? stats.recentContacts.find((c) => c._id === selectedContact) : null;


  if (loading && !stats) return <Spinner className="py-32" />;

  if (!stats) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="glass-card rounded-2xl p-8 text-center max-w-sm">
          <p className="font-cormorant font-semibold text-[1.05rem] text-black mb-1">Could not load the dashboard</p>
          <p className="text-[0.75rem] text-gray-500 mb-5">There was a problem fetching your statistics. Check your connection and try again.</p>
          <button
            onClick={loadStats}
            className="inline-flex items-center gap-2 bg-gradient-to-r from-gold via-gold-light to-gold text-black px-5 py-2.5 rounded-xl text-[0.72rem] font-bold uppercase tracking-[2px] transition-shadow hover:shadow-[0_8px_24px_rgba(184,149,106,0.4)]"
          >
            <FiLoader size={14} /> Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Greeting + quick actions */}
      <div className="rounded-3xl bg-gradient-to-br from-[#111111] via-[#1c1c1c] to-[#2b2b2b] text-white p-5 sm:p-7 relative overflow-hidden">
        <div className="absolute -right-16 -top-20 w-72 h-72 rounded-full bg-[radial-gradient(closest-side,rgba(212, 184, 150,0.25),transparent)] pointer-events-none" />
        <div className="relative flex items-end justify-between gap-5 flex-wrap">
          <div>
            <p className="text-[0.65rem] tracking-[3px] uppercase text-[#d4b896] font-semibold m-0">{new Date().toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
            <h1 className="font-cormorant font-bold text-3xl sm:text-4xl text-white leading-tight mt-1 mb-0">Studio dashboard</h1>
            <p className="text-white/70 text-sm mt-1.5 mb-0">
              {[
                stats.totals.today > 0 ? `${stats.totals.today} appointment${stats.totals.today === 1 ? '' : 's'} today` : 'No appointments today',
                (stats.totals.newLast24h || 0) > 0 ? `${stats.totals.newLast24h} new booking${stats.totals.newLast24h === 1 ? '' : 's'} in the last 24 h` : null,
                stats.totals.pending > 0 ? `${stats.totals.pending} pending approval` : null,
                stats.totals.unreplied > 0 ? `${stats.totals.unreplied} message${stats.totals.unreplied === 1 ? '' : 's'} to answer` : null,
              ].filter(Boolean).join(' \u00B7 ')}
            </p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Link to="/admin/loyalty/scan" className={`${btn.gold} py-2.5`}><FiCamera size={15} /> Scan card</Link>
            <Link to="/admin/bookings?add=1" className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white border border-white/20 hover:bg-white/10 transition-colors"><FiPhone size={15} /> Add phone booking</Link>
            <Link to="/admin/bookings" className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white border border-white/20 hover:bg-white/10 transition-colors"><FiCalendar size={15} /> Bookings</Link>
            <Link to="/admin/services" className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white border border-white/20 hover:bg-white/10 transition-colors"><FiPlus size={15} /> Services</Link>
            <button onClick={() => loadStats()} aria-label="Refresh" className="inline-flex items-center justify-center w-10 rounded-xl text-white border border-white/20 hover:bg-white/10 bg-transparent cursor-pointer"><FiRefreshCw size={15} className={loading ? 'animate-spin' : ''} /></button>
          </div>
        </div>
      </div>

      {/* Key numbers */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard as={Link} to="/admin/bookings?view=new" icon={<FiPlus size={17} />} label="New bookings" value={stats.totals.newLast24h || 0} hint="Booked in the last 24 hours" accent={(stats.totals.newLast24h || 0) > 0} />
        <StatCard as={Link} to="/admin/bookings?view=today" icon={<FiClock size={17} />} label="Today" value={stats.totals.today} hint={stats.totals.today > 0 ? 'Appointments today' : 'Nothing booked today'} />
        <StatCard as={Link} to="/admin/bookings" icon={<FiCalendar size={17} />} label="Upcoming" value={(stats.totals.upcoming || 0).toLocaleString()} hint={`${stats.totals.bookings.toLocaleString()} bookings in total`} />
        <StatCard as={Link} to="/admin/contacts" icon={<FiInbox size={17} />} label="Messages" value={stats.totals.unreplied} hint={stats.totals.unreplied > 0 ? 'Waiting for a reply' : `All ${stats.totals.contacts} answered`} accent={stats.totals.unreplied > 0} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Upcoming appointments */}
        <Panel
          className="xl:col-span-2"
          title="Upcoming appointments"
          icon={<FiCalendar size={15} />}
          action={<Link to="/admin/bookings" className="text-xs font-semibold text-[#7a5d3b] hover:underline inline-flex items-center gap-1">All bookings <FiArrowRight size={12} /></Link>}
        >
          {stats.upcomingBookings.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-gray-400">No upcoming appointments.</p>
          ) : (
            <ul className="divide-y divide-black/[0.05] list-none m-0 p-0">
              {stats.upcomingBookings.map((b) => {
                const key = dayKey(b.date);
                const isToday = key === localKey(0);
                const isTomorrow = key === localKey(1);
                const dayLabel = isToday ? 'Today' : isTomorrow ? 'Tomorrow'
                  : new Date(b.date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
                return (
                  <li key={b._id}>
                    <button onClick={() => setSelectedBooking(b._id)} className="w-full text-left px-5 py-3 flex items-center gap-4 bg-transparent border-none cursor-pointer hover:bg-[#faf8f5] transition-colors">
                      <div className={`w-16 shrink-0 rounded-xl text-center py-1.5 ${isToday ? 'bg-[#111111] text-[#e3cfae]' : 'bg-[#f3ece2] text-[#3d3d3d]'}`}>
                        <p className="m-0 text-[0.58rem] uppercase tracking-[1px] font-semibold opacity-80 truncate px-1">{isToday ? 'Today' : isTomorrow ? 'Tomorrow' : new Date(b.date).toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' })}</p>
                        <p className="m-0 leading-none font-bold text-[0.95rem] mt-0.5">{b.time}</p>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-black truncate m-0">{b.firstName} {b.lastName}{isNewBooking(b) && <NewTag />} <PremiumBadge premium={b.premium} className="ml-1" /></p>
                        <p className="text-xs text-gray-500 truncate m-0 mt-0.5">{`${b.service} \u00B7 ${dayLabel}`}</p>
                      </div>
                      <span className={`px-2.5 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wider rounded-full shrink-0 ${statusConfig[b.status]?.color || 'bg-gray-100 text-gray-600'}`}>{statusConfig[b.status]?.label || b.status}</span>
                      <FiChevronRight size={16} className="text-gray-300 shrink-0 hidden sm:block" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        {/* Loyalty snapshot */}
        <Panel title="Loyalty" icon={<FiAward size={15} />} action={<Link to="/admin/loyalty" className="text-xs font-semibold text-[#7a5d3b] hover:underline inline-flex items-center gap-1">Open <FiArrowRight size={12} /></Link>}>
          {!loyalty ? (
            <p className="px-5 py-10 text-center text-sm text-gray-400">Loyalty data unavailable.</p>
          ) : (
            <div className="p-5 space-y-3">
              <Link to="/admin/loyalty/members?filter=reward" className="flex items-center gap-3 rounded-xl bg-gradient-to-r from-[#ecdfcb] to-[#d4b896] p-3.5 text-[#1c1c1c] hover:brightness-[1.03]">
                <span className="w-10 h-10 rounded-full bg-[#111111] text-[#e3cfae] flex items-center justify-center shrink-0"><FiGift size={17} /></span>
                <div className="flex-1">
                  <p className="m-0 font-cormorant font-bold text-2xl leading-none">{loyalty.rewardsAvailable || 0}</p>
                  <p className="m-0 text-xs font-semibold mt-1">Free services waiting</p>
                </div>
                <FiChevronRight className="shrink-0" />
              </Link>
              <div className="grid grid-cols-2 gap-3">
                {[
                  [<FiUsers size={14} />, loyalty.totalMembers || 0, 'Members', `${loyalty.newMembersThisMonth || 0} new this month`],
                  [<FiCheckCircle size={14} />, loyalty.visitsThisMonth || 0, 'Visits this month', `${loyalty.totalVisits || 0} in total`],
                ].map(([icon, value, label, hint]) => (
                  <div key={label} className="rounded-xl border border-black/[0.06] p-3">
                    <span className="text-[#7a5d3b]">{icon}</span>
                    <p className="m-0 mt-1.5 font-cormorant font-bold text-2xl leading-none text-black">{value}</p>
                    <p className="m-0 mt-1 text-[0.65rem] uppercase tracking-[1.2px] font-semibold text-gray-500">{label}</p>
                    <p className="m-0 text-[0.68rem] text-gray-400">{hint}</p>
                  </div>
                ))}
              </div>
              <Link to="/admin/loyalty/scan" className={`${btn.primary} w-full`}><FiCamera size={15} /> Scan a customer card</Link>
            </div>
          )}
        </Panel>
      </div>

      {/* Recent bookings + messages */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Panel title="Latest bookings" icon={<FiCalendar size={15} />} action={<Link to="/admin/bookings" className="text-xs font-semibold text-[#7a5d3b] hover:underline inline-flex items-center gap-1">View all <FiArrowRight size={12} /></Link>}>
          {stats.recentBookings.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-gray-400">No bookings yet.</p>
          ) : (
            <ul className="divide-y divide-black/[0.05] list-none m-0 p-0">
              {stats.recentBookings.slice(0, 5).map((b) => (
                <li key={b._id}>
                  <button onClick={() => setSelectedBooking(b._id)} className="w-full text-left px-5 py-3 flex items-center gap-3 bg-transparent border-none cursor-pointer hover:bg-[#faf8f5] transition-colors">
                    <div className="w-9 h-9 rounded-full bg-[#111111] text-[#d4b896] flex items-center justify-center text-[0.7rem] font-semibold shrink-0">
                      {((b.firstName?.[0] || '') + (b.lastName?.[0] || '')).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-black truncate m-0">{b.firstName} {b.lastName}{isNewBooking(b) && <NewTag />} <PremiumBadge premium={b.premium} className="ml-1" /></p>
                      <p className="text-xs text-gray-500 truncate m-0 mt-0.5">{b.service}{b.date ? ` \u00B7 ${new Date(b.date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })}${b.time ? ` ${b.time}` : ''}` : ''}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span className={`px-2.5 py-0.5 text-[0.6rem] font-semibold uppercase tracking-wider rounded-full ${statusConfig[b.status]?.color || 'bg-gray-100 text-gray-600'}`}>{statusConfig[b.status]?.label || b.status}</span>
                      <span className="text-[0.68rem] text-gray-400 whitespace-nowrap">booked {timeAgo(b.createdAt)}</span>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Latest messages" icon={<FiInbox size={15} />} action={<Link to="/admin/contacts" className="text-xs font-semibold text-[#7a5d3b] hover:underline inline-flex items-center gap-1">View all <FiArrowRight size={12} /></Link>}>
          {stats.recentContacts.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-gray-400">No messages yet.</p>
          ) : (
            <ul className="divide-y divide-black/[0.05] list-none m-0 p-0">
              {stats.recentContacts.slice(0, 5).map((c) => (
                <li key={c._id}>
                  <button onClick={() => setSelectedContact(c._id)} className="w-full text-left px-5 py-3 flex items-start gap-3 bg-transparent border-none cursor-pointer hover:bg-[#faf8f5] transition-colors">
                    <div className="w-9 h-9 rounded-full bg-[#f3ece2] text-[#6b5132] flex items-center justify-center text-[0.75rem] font-bold shrink-0">
                      {(c.name?.[0] || '?').toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-black truncate m-0">{c.name}</p>
                        <span className="text-[0.68rem] text-gray-400 shrink-0">{timeAgo(c.createdAt)}</span>
                      </div>
                      <p className="text-xs text-black/80 font-medium truncate m-0 mt-0.5">{c.subject}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <p className="text-xs text-gray-500 truncate m-0 flex-1">{c.message}</p>
                        {c.replied
                          ? <span className="text-[0.58rem] font-semibold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-full shrink-0">Replied</span>
                          : <span className="text-[0.58rem] font-semibold uppercase tracking-wider text-[#6b5132] bg-[#ecdfcb] px-1.5 py-0.5 rounded-full shrink-0">New</span>}
                      </div>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      {/* Booking detail modal */}
      {activeBooking && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setSelectedBooking(null)} />
          <div className="relative w-full sm:max-w-[440px] bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden max-h-[85vh] flex flex-col animate-fade-in-up">
            <div className="relative bg-gradient-to-br from-[#111111] to-[#2b2b2b] text-white px-4 py-3.5 shrink-0">
              <button onClick={() => setSelectedBooking(null)} className="absolute top-2.5 right-2.5 text-gray-400 hover:text-white bg-transparent border-none cursor-pointer z-10" aria-label="Close">
                <FiX size={19} />
              </button>
              <div className="relative flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-white/10 border border-white/15 flex items-center justify-center text-white text-[0.95rem] font-cormorant font-bold shrink-0">
                  {`${activeBooking.firstName || ''} ${activeBooking.lastName || ''}`.trim().charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 pr-7">
                  <h3 className="text-[1rem] font-cormorant font-semibold leading-tight truncate">{activeBooking.firstName} {activeBooking.lastName}</h3>
                  <div className="flex items-center gap-1.5 text-[0.58rem] text-gray-400 mt-0.5">
                    <span className="text-gray-300">{activeBooking.bookingRef}</span>
                    <span className="text-gray-600">·</span>
                    <span className={`px-1.5 py-px text-[0.55rem] font-semibold uppercase tracking-wider rounded-full ${statusConfig[activeBooking.status]?.color || 'bg-gray-100'}`}>
                      {statusConfig[activeBooking.status]?.label || activeBooking.status}
                    </span>
                  </div>
                </div>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto px-4 py-3">
              {phoneDigits(activeBooking.phone) && (
                <div className="grid grid-cols-2 gap-2 mb-3">
                  <a href={`https://wa.me/${phoneDigits(activeBooking.phone)}`} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[#25D366] text-white text-[0.72rem] font-semibold no-underline hover:brightness-95">
                    <FiMessageSquare size={14} /> WhatsApp
                  </a>
                  <a href={`tel:+${phoneDigits(activeBooking.phone)}`} className="flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[#111111] text-[#e3cfae] text-[0.72rem] font-semibold no-underline hover:bg-[#2b2b2b]">
                    <FiPhone size={14} /> Call
                  </a>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 mb-3">
                <InfoTile icon={<FiCalendar size={13} />} label="Service" value={activeBooking.service} />
                <InfoTile icon={<FiClock size={13} />} label="Time" value={activeBooking.time} />
                <InfoTile icon={<FiCalendar size={13} />} label="Date" value={fmtLongDate(activeBooking.date)} />
                <InfoTile icon={<FiUser size={13} />} label="Client" value={`${activeBooking.firstName} ${activeBooking.lastName}`} />
                <InfoTile icon={<FiPhone size={13} />} label="Phone" value={activeBooking.phone} href={`tel:${activeBooking.phone}`} />
                <InfoTile icon={<FiMail size={13} />} label="Email" value={activeBooking.email || 'Not given'} href={activeBooking.email ? `mailto:${activeBooking.email}` : undefined} />
              </div>
              {activeBooking.premium?.membershipRef && (
                <div className="mb-3 rounded-xl bg-[#111111] text-white px-4 py-2.5 flex items-center justify-between gap-3 flex-wrap">
                  <p className="text-[0.74rem] m-0"><span className="text-[#d4b896] font-semibold">&#9733; Lash Member</span> {activeBooking.premium.membershipRef}</p>
                  <span className="text-[0.66rem] font-semibold text-white/80">{activeBooking.premium.covered ? 'Covered by membership' : 'Charge normally'}</span>
                </div>
              )}
              {activeBooking.message && (
                <div className="mb-3">
                  <p className="text-[0.58rem] uppercase tracking-[1.5px] text-gray-400 mb-1 flex items-center gap-1.5"><FiMessageSquare size={11} /> Notes</p>
                  <div className="glass-input border border-black/10 rounded-lg px-3 py-2 bg-white/70"><p className="text-[0.78rem] text-gray-700 leading-snug whitespace-pre-wrap">{activeBooking.message}</p></div>
                </div>
              )}
              <div className="flex items-center justify-between gap-2 flex-wrap border-t border-black/5 pt-3">
                <div className="flex flex-wrap gap-1.5">
                  {statusOrder.map((s) => (
                    <button
                      key={s}
                      onClick={() => updateBookingStatus(activeBooking._id, s)}
                      disabled={updatingStatus === activeBooking._id}
                      className={`px-2.5 py-1 rounded-md text-[0.6rem] font-semibold uppercase tracking-[1px] border transition-all duration-200 cursor-pointer disabled:opacity-60 ${
                        activeBooking.status === s ? `${statusConfig[s].color} border-black/10` : 'bg-white text-gray-500 border-gray-200 hover:border-black/30 hover:text-black'
                      }`}
                    >
                      {statusConfig[s].label}
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => deleteBooking(activeBooking._id)}
                  disabled={deletingBooking === activeBooking._id}
                  className="flex items-center gap-1 shrink-0 px-3 py-1.5 rounded-lg text-[0.66rem] font-semibold uppercase tracking-[1px] text-red-500 border border-red-200 hover:bg-red-50 cursor-pointer disabled:opacity-50 transition-all bg-white"
                >
                  <FiTrash2 size={12} /> {deletingBooking === activeBooking._id ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Contact detail modal */}
      {activeContact && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setSelectedContact(null)} />
          <div className="relative w-full sm:max-w-[440px] bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden max-h-[85vh] flex flex-col animate-fade-in-up">
            <div className="relative bg-gradient-to-br from-[#111111] to-[#2b2b2b] text-white px-4 py-3.5 shrink-0">
              <button onClick={() => setSelectedContact(null)} className="absolute top-2.5 right-2.5 text-gray-400 hover:text-white bg-transparent border-none cursor-pointer z-10" aria-label="Close">
                <FiX size={19} />
              </button>
              <div className="relative flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-white/10 border border-white/15 flex items-center justify-center text-white text-[0.95rem] font-cormorant font-bold shrink-0">
                  {(activeContact.name || '?').charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 pr-7">
                  <h3 className="text-[1rem] font-cormorant font-semibold leading-tight truncate">{activeContact.name}</h3>
                  <div className="flex items-center gap-1.5 text-[0.58rem] text-gray-400 mt-0.5">
                    <span className="text-gray-300">{activeContact.email}</span>
                    {activeContact.subject && <><span className="text-gray-600">·</span><span className="text-gold font-medium">{activeContact.subject}</span></>}
                  </div>
                </div>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto px-4 py-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 mb-3">
                <InfoTile icon={<FiUser size={13} />} label="Name" value={activeContact.name} />
                <InfoTile icon={<FiMail size={13} />} label="Email" value={activeContact.email} href={`mailto:${activeContact.email}`} />
                {activeContact.phone && <InfoTile icon={<FiPhone size={13} />} label="Phone" value={activeContact.phone} href={`tel:${activeContact.phone}`} />}
                <InfoTile icon={<FiCalendar size={13} />} label="Received" value={activeContact.createdAt ? new Date(activeContact.createdAt).toLocaleString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }) : ''} />
              </div>
              <div className="mb-3">
                <p className="text-[0.58rem] uppercase tracking-[1.5px] text-gray-400 mb-1 flex items-center gap-1.5"><FiMessageSquare size={11} /> Message</p>
                <div className="glass-input border border-black/10 rounded-lg px-3 py-2 bg-white/70"><p className="text-[0.8rem] text-gray-700 leading-relaxed whitespace-pre-wrap">{activeContact.message}</p></div>
              </div>
              {Array.isArray(activeContact.replies) && activeContact.replies.length > 0 && (
                <div className="mb-3">
                  <p className="text-[0.58rem] uppercase tracking-[1.5px] text-gray-400 mb-1 flex items-center gap-1.5">
                    <FiCheckCircle size={11} /> Replies {activeContact.replied ? <FiCheck size={11} className="text-gold" /> : null}
                  </p>
                  <div className="space-y-2">
                    {activeContact.replies.map((r, idx) => (
                      <div key={idx} className="glass-input border border-black/10 rounded-lg px-3 py-2 bg-gold/[0.04]">
                        <div className="flex items-center justify-between mb-1">
                          <p className="text-[0.7rem] text-black font-medium">{r.subject}</p>
                          <span className="text-[0.58rem] text-gray-400">{r.sentAt ? new Date(r.sentAt).toLocaleDateString('en-US', { day: 'numeric', month: 'short' }) : ''}</span>
                        </div>
                        <p className="text-[0.78rem] text-gray-700 leading-relaxed whitespace-pre-wrap">{r.message}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <div className="border-t border-black/5 pt-3">
                {replyingContact ? (
                  <div className="space-y-2.5">
                    <div>
                      <label className="text-[0.58rem] uppercase tracking-[1.5px] text-gray-400 mb-1 block">Subject</label>
                      <input
                        value={replySubject}
                        onChange={(e) => setReplySubject(e.target.value)}
                        placeholder={`Re: ${activeContact.subject || 'your message'}`}
                        className="w-full px-3 py-2 glass-input border border-black/10 text-[0.8rem] text-black outline-none rounded-lg placeholder:text-gray-400 focus:border-gold/50"
                      />
                    </div>
                    <div>
                      <label className="text-[0.58rem] uppercase tracking-[1.5px] text-gray-400 mb-1 block">Reply Message</label>
                      <textarea
                        value={replyMessage}
                        onChange={(e) => setReplyMessage(e.target.value)}
                        rows="4"
                        placeholder={`Write your reply to ${activeContact.name}...`}
                        className="w-full px-3 py-2 glass-input border border-black/10 text-[0.8rem] text-black outline-none rounded-lg placeholder:text-gray-400 focus:border-gold/50 resize-y"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <button
                        onClick={handleContactReply}
                        disabled={sendingContactReply}
                        className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-black text-white text-[0.68rem] font-semibold uppercase tracking-[1px] hover:bg-gold cursor-pointer disabled:opacity-50 transition-all duration-300 border-none"
                      >
                        <FiSend size={13} /> {sendingContactReply ? 'Sending...' : 'Send Reply'}
                      </button>
                      <button
                        onClick={() => setReplyingContact(false)}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-200 bg-white text-[0.68rem] font-semibold uppercase tracking-[1px] text-gray-600 hover:text-black hover:border-black/30 cursor-pointer transition-all"
                      >
                        <FiX size={13} /> Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <button
                      onClick={() => {
                        setReplySubject('');
                        setReplyMessage('');
                        setReplyingContact(true);
                      }}
                      className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-black text-white text-[0.68rem] font-semibold uppercase tracking-[1px] hover:bg-gold cursor-pointer transition-all duration-300 border-none"
                    >
                      <FiSend size={12} /> Reply
                    </button>
                    <button
                      onClick={() => deleteContact(activeContact._id)}
                      disabled={deletingContact === activeContact._id}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-[0.66rem] font-semibold uppercase tracking-[1px] text-red-500 border border-red-200 hover:bg-red-50 cursor-pointer disabled:opacity-50 transition-all bg-white"
                    >
                      <FiTrash2 size={12} /> {deletingContact === activeContact._id ? 'Deleting...' : 'Delete'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const InfoTile = ({ icon, label, value, href }) => (
  <div className="flex items-center gap-2.5 border-b border-black/5 py-1.5">
    <span className="text-gray-400 shrink-0">{icon}</span>
    <div className="min-w-0">
      <p className="text-[0.55rem] uppercase tracking-[1px] text-gray-400">{label}</p>
      {href ? (
        <a href={href} className="text-[0.78rem] text-black font-medium hover:text-gold break-all">{value}</a>
      ) : (
        <p className="text-[0.78rem] text-black font-medium break-words">{value}</p>
      )}
    </div>
  </div>
);

export default Dashboard;
