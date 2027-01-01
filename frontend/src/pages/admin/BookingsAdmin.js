import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
  FiSearch, FiUser, FiCalendar, FiClock, FiMail, FiPhone, FiTrash2, FiChevronDown,
  FiChevronRight, FiRefreshCw, FiDownload, FiX, FiMessageSquare, FiMessageCircle, FiPlus, FiFileText, FiCheckCircle,
} from 'react-icons/fi';
import { adminFetch } from '../../utils/adminApi';
import { PremiumBadge, timeAgo } from './adminUi';
import AddBookingModal from './AddBookingModal';
import { downloadBookedList } from './bookedListPdf';
import { dayKey, localKey, fmtDay, fmtLongDate, fmtRowDate, clientName, phoneDigits, sortByAppointment } from './bookingHelpers';

const statusConfig = {
  pending: { label: 'Pending', color: 'bg-amber-100 text-amber-700' },
  approved: { label: 'Approved', color: 'bg-emerald-100 text-emerald-700' },
  confirmed: { label: 'Confirmed', color: 'bg-emerald-100 text-emerald-700' },
  cancelled: { label: 'Cancelled', color: 'bg-red-100 text-red-700' },
  completed: { label: 'Completed', color: 'bg-indigo-100 text-indigo-700' },
};

const statusOrder = ['pending', 'approved', 'confirmed', 'cancelled', 'completed'];
const UPCOMING = ['pending', 'approved', 'confirmed'];
const NEW_WINDOW_MS = 24 * 60 * 60 * 1000;
const REFRESH_MS = 60 * 1000;

const isNew = (b) => b.createdAt && Date.now() - new Date(b.createdAt).getTime() < NEW_WINDOW_MS;
const sortByBooked = (a, b) => new Date(b.createdAt) - new Date(a.createdAt);

const VIEWS = [
  { key: 'new', label: 'New', hint: 'Booked in the last 24 hours' },
  { key: 'today', label: 'Today' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'past', label: 'Past' },
  { key: 'all', label: 'All' },
];

const relativeDayLabel = (key) => {
  if (key === localKey(0)) return 'Today';
  if (key === localKey(1)) return 'Tomorrow';
  if (key === localKey(-1)) return 'Yesterday';
  return null;
};

const PhoneTag = () => (
  <span title="Booked by phone" className="ml-1.5 align-middle inline-flex items-center gap-1 px-1.5 py-px rounded-md bg-black/5 text-gray-600 text-[0.55rem] font-bold uppercase tracking-wider"><FiPhone size={9} /> Phone</span>
);

const BookingsAdmin = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [savingId, setSavingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [downloading, setDownloading] = useState(null); // 'pdf' | 'csv'
  const knownIds = useRef(null);

  const view = VIEWS.some((v) => v.key === searchParams.get('view')) ? searchParams.get('view') : 'upcoming';
  const selected = searchParams.get('open');
  const adding = searchParams.get('add') === '1';

  const setParam = useCallback((key, value) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value) next.set(key, value); else next.delete(key);
      return next;
    }, { replace: true });
  }, [setSearchParams]);

  const setView = (key) => setParam('view', key === 'upcoming' ? null : key);
  const setSelected = (id) => setParam('open', id);
  const closeAdd = useCallback(() => setParam('add', null), [setParam]);

  const fetchBookings = useCallback(async () => {
    const data = await adminFetch('/api/bookings');
    // On a background refresh, announce bookings that arrived since the last load.
    if (knownIds.current) {
      const fresh = data.filter((b) => !knownIds.current.has(b._id));
      fresh.slice(0, 3).forEach((b) => toast.info(`New booking: ${clientName(b)} · ${b.service} · ${fmtRowDate(b.date)} at ${b.time}`, { autoClose: 8000 }));
    }
    knownIds.current = new Set(data.map((b) => b._id));
    setBookings(data);
    return data;
  }, []);

  const loadBookings = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      await fetchBookings();
    } catch (error) {
      if (!silent) toast.error(error.message);
    } finally {
      if (!silent) setLoading(false);
    }
  }, [fetchBookings]);

  // A phone booking just recorded here: show it without announcing it as a new online one.
  const handleCreated = useCallback((booking) => {
    if (knownIds.current) knownIds.current.add(booking._id);
    setBookings((prev) => [booking, ...prev.filter((b) => b._id !== booking._id)]);
  }, []);

  useEffect(() => {
    loadBookings();
    const id = setInterval(() => { if (!document.hidden) loadBookings({ silent: true }); }, REFRESH_MS);
    return () => clearInterval(id);
  }, [loadBookings]);

  const updateStatus = async (id, status) => {
    setSavingId(id);
    try {
      const updated = await adminFetch(`/api/bookings/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      });
      setBookings((prev) => prev.map((b) => (b._id === id ? updated : b)));
      toast.success(`Status updated to ${status}`);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSavingId(null);
    }
  };

  const deleteBooking = async (id) => {
    if (!window.confirm('Delete this booking permanently?')) return;
    const wasSelected = selected === id;
    setDeletingId(id);
    try {
      await adminFetch(`/api/bookings/${id}`, { method: 'DELETE' });
      setBookings((prev) => prev.filter((b) => b._id !== id));
      if (wasSelected) setSelected(null);
      toast.success('Booking deleted');
    } catch (error) {
      toast.error(error.message);
    } finally {
      setDeletingId(null);
    }
  };

  const today = localKey(0);
  const inView = useCallback((b, key) => {
    const k = dayKey(b.date);
    if (key === 'new') return isNew(b);
    if (key === 'today') return k === today && b.status !== 'cancelled';
    if (key === 'upcoming') return k >= today && UPCOMING.includes(b.status);
    if (key === 'past') return k < today;
    return true;
  }, [today]);

  const viewCounts = useMemo(
    () => Object.fromEntries(VIEWS.map((v) => [v.key, bookings.filter((b) => inView(b, v.key)).length])),
    [bookings, inView],
  );

  const applyFilters = useCallback((all) => {
    const term = search.trim().toLowerCase();
    const list = all.filter((b) => {
      const matchesSearch =
        !term ||
        (b.bookingRef || '').toLowerCase().includes(term) ||
        `${b.firstName} ${b.lastName}`.toLowerCase().includes(term) ||
        (b.email || '').toLowerCase().includes(term) ||
        (b.phone || '').includes(term) ||
        (b.service || '').toLowerCase().includes(term);
      const matchesStatus = statusFilter === 'all' || b.status === statusFilter;
      // A search looks through every booking, whatever the view.
      return matchesSearch && matchesStatus && (term ? true : inView(b, view));
    });
    if (view === 'today' || view === 'upcoming') return list.sort(sortByAppointment);
    if (view === 'past') return list.sort((a, b) => sortByAppointment(b, a));
    return list.sort(sortByBooked);
  }, [search, statusFilter, view, inView]);

  const filtered = useMemo(() => applyFilters(bookings), [applyFilters, bookings]);

  const groupByDay = !search.trim() && ['today', 'upcoming', 'past'].includes(view);

  const statusCount = (s) => (s === 'all' ? bookings.length : bookings.filter((b) => b.status === s).length);

  const esc = (value) => {
    const s = value === null || value === undefined ? '' : String(value);
    if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };

  const fmtCSVDate = (d) => (d ? fmtDay(d, { day: '2-digit', month: '2-digit', year: 'numeric' }) : '');
  const fmtCSVDateTime = (d) => (d ? new Date(d).toLocaleString('en-GB') : '');

  // Downloads are always made from the server's current list, never from what was on screen.
  const download = async (kind, make) => {
    setDownloading(kind);
    try {
      let latest;
      try {
        latest = await fetchBookings();
      } catch (error) {
        toast.error(`Nothing was downloaded: the latest bookings could not be loaded. ${error.message}`);
        return;
      }
      await make(latest);
    } catch (error) {
      toast.error(`The file could not be created. ${error.message}`);
    } finally {
      setDownloading(null);
    }
  };

  const exportBookedList = () => download('pdf', (latest) => {
    const count = downloadBookedList(latest);
    toast.success(`Booked list downloaded: ${count} booked time${count === 1 ? '' : 's'} from today on`);
  });

  const exportCSV = () => download('csv', (latest) => {
    const shown = applyFilters(latest);
    const rows = shown.map((b) => [
      esc(b.bookingRef || ''),
      esc(clientName(b)),
      esc(b.email || ''),
      esc(b.phone || ''),
      esc(b.service || ''),
      esc(fmtCSVDate(b.date)),
      esc(b.time || ''),
      esc((statusConfig[b.status]?.label || b.status || '').toLowerCase()),
      esc(b.source === 'phone' ? 'phone' : 'online'),
      esc(fmtCSVDateTime(b.createdAt)),
      esc(b.message || ''),
    ]);
    const header = ['Booking Ref', 'Name', 'Email', 'Phone', 'Service', 'Date', 'Time', 'Status', 'Booked By', 'Created At', 'Notes'].map(esc);
    const csv = '﻿' + [header.join(','), ...rows.map((r) => r.join(','))].join('\r\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const stamp = new Date().toISOString().slice(0, 10);
    link.download = `bookings-${view}-${statusFilter === 'all' ? 'all' : statusFilter}-${stamp}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success(`Downloaded ${shown.length} booking${shown.length === 1 ? '' : 's'}`);
  });

  const active = selected ? bookings.find((b) => b._id === selected) : null;
  const activeStatus = active ? active.status : null;
  const activeDigits = active ? phoneDigits(active.phone) : '';

  // A link to a booking that is not in the list (deleted, or still loading) should not leave a stale param.
  useEffect(() => {
    if (!loading && selected && bookings.length && !active) {
      toast.warning('That booking could not be found. It may have been deleted.');
      setSelected(null);
    }
  }, [loading, selected, bookings.length, active]);

  useEffect(() => {
    if (!active) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setSelected(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active]);

  const emptyText = {
    new: 'No bookings in the last 24 hours.',
    today: 'No appointments today.',
    upcoming: 'No upcoming appointments.',
    past: 'No past appointments.',
    all: 'No bookings yet.',
  }[view];

  let lastDay = null;

  return (
    <div className="space-y-5">
      {/* Quick views */}
      <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1" role="tablist" aria-label="Booking views">
        {VIEWS.map((v) => {
          const on = view === v.key && !search.trim();
          const highlight = v.key === 'new' && viewCounts.new > 0;
          return (
            <button
              key={v.key}
              role="tab"
              aria-selected={on}
              title={v.hint}
              onClick={() => { setSearch(''); setView(v.key); }}
              className={`shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-full text-[0.78rem] font-semibold border cursor-pointer transition-colors ${
                on ? 'bg-[#111111] text-[#e3cfae] border-[#111111]' : 'bg-white text-gray-600 border-black/10 hover:border-[#b8956a]/60'
              }`}
            >
              {v.label}
              <span className={`min-w-[1.4rem] px-1.5 py-px rounded-full text-[0.68rem] ${
                highlight ? 'bg-[#d4b896] text-[#111111]' : on ? 'bg-white/15' : 'bg-black/5 text-gray-500'
              }`}>{viewCounts[v.key]}</span>
            </button>
          );
        })}
      </div>

      {/* Toolbar */}
      <div className="glass-card rounded-2xl p-4 flex flex-col md:flex-row gap-3 md:items-center hover:border-gold/20">
        <div className="flex items-center flex-1 glass-input border border-black/10 rounded-xl overflow-hidden">
          <FiSearch size={15} className="ml-3.5 text-gray-400 shrink-0" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search all bookings: name, ref, email, phone, service..."
            className="flex-1 px-3 py-2.5 text-[0.82rem] bg-transparent border-none outline-none text-black"
          />
          {search && (
            <button onClick={() => setSearch('')} aria-label="Clear search" className="mr-2 p-1 text-gray-400 hover:text-black bg-transparent border-none cursor-pointer"><FiX size={14} /></button>
          )}
        </div>
        <div className="relative">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="appearance-none glass-input border border-black/10 rounded-xl px-3.5 py-2.5 pr-10 text-[0.82rem] text-black outline-none cursor-pointer"
          >
            <option value="all">All statuses ({statusCount('all')})</option>
            {statusOrder.map((s) => (
              <option key={s} value={s}>{statusConfig[s].label} ({statusCount(s)})</option>
            ))}
          </select>
          <FiChevronDown size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setParam('add', '1')}
            title="Record the booking of a client who called"
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#d4b896] text-[#111111] text-[0.75rem] font-bold uppercase tracking-[1px] hover:brightness-95 cursor-pointer transition-all duration-300 border-none"
          >
            <FiPlus size={15} /> Add booking
          </button>
          <button
            onClick={exportBookedList}
            disabled={Boolean(downloading)}
            title="Download every booked date and time from today on (PDF)"
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-black text-white text-[0.75rem] font-semibold uppercase tracking-[1px] hover:bg-gold cursor-pointer transition-all duration-300 border-none disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <FiFileText size={14} /> {downloading === 'pdf' ? 'Preparing...' : 'Booked list'}
          </button>
          <button
            onClick={() => loadBookings()}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-[0.75rem] font-semibold uppercase tracking-[1px] text-gray-600 hover:text-gold hover:border-gold/40 hover:bg-gold/5 cursor-pointer transition-all duration-300"
          >
            <FiRefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
          <button
            onClick={exportCSV}
            disabled={filtered.length === 0 || Boolean(downloading)}
            title="Download the bookings shown below for Excel (CSV)"
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-[0.75rem] font-semibold uppercase tracking-[1px] text-gray-600 hover:text-gold hover:border-gold/40 hover:bg-gold/5 cursor-pointer transition-all duration-300 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <FiDownload size={14} /> {downloading === 'csv' ? 'Preparing...' : 'Excel'}
          </button>
        </div>
      </div>

      {search.trim() && (
        <p className="text-[0.75rem] text-gray-500 -mt-2">{filtered.length} result{filtered.length === 1 ? '' : 's'} across all bookings.</p>
      )}

      {loading && !bookings.length ? (
        <div className="flex items-center justify-center py-24">
          <div className="w-8 h-8 border-2 border-gray-300 border-t-gold rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-card rounded-2xl p-16 text-center">
          <p className="text-[0.9rem] text-gray-400">{search.trim() || statusFilter !== 'all' ? 'No bookings match your search.' : emptyText}</p>
        </div>
      ) : (
        <div className="glass-card rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-black/10 bg-black/[0.02]">
                  <th className="px-4 py-2.5 text-[0.6rem] uppercase tracking-[2px] text-gray-400 font-semibold">Appointment</th>
                  <th className="px-4 py-2.5 text-[0.6rem] uppercase tracking-[2px] text-gray-400 font-semibold">Client</th>
                  <th className="hidden md:table-cell px-4 py-2.5 text-[0.6rem] uppercase tracking-[2px] text-gray-400 font-semibold">Service</th>
                  <th className="px-4 py-2.5 text-[0.6rem] uppercase tracking-[2px] text-gray-400 font-semibold text-right">Status</th>
                  <th className="w-10 px-3 py-2.5" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((b) => {
                  const key = dayKey(b.date);
                  const showHeader = groupByDay && key !== lastDay;
                  lastDay = key;
                  const rel = relativeDayLabel(key);
                  const dayCount = showHeader ? filtered.filter((x) => dayKey(x.date) === key).length : 0;
                  return (
                    <React.Fragment key={b._id}>
                      {showHeader && (
                        <tr className="bg-[#f6f1ea]">
                          <td colSpan={5} className="px-4 py-2 text-[0.68rem] font-semibold uppercase tracking-[1.5px] text-[#7a5d3b]">
                            {rel ? `${rel} · ` : ''}{fmtLongDate(b.date)} <span className="text-gray-400 normal-case tracking-normal font-medium">· {dayCount} appointment{dayCount === 1 ? '' : 's'}</span>
                          </td>
                        </tr>
                      )}
                      <tr
                        onClick={() => setSelected(b._id)}
                        className={`border-b border-black/5 last:border-b-0 hover:bg-white/70 transition-colors duration-150 cursor-pointer ${isNew(b) ? 'bg-[#fbf7f0]' : ''}`}
                      >
                        <td className="px-4 py-2.5 whitespace-nowrap">
                          <p className="text-[0.9rem] font-bold text-black leading-tight">{b.time}</p>
                          {!groupByDay && (
                            <p className="text-[0.66rem] text-gray-500">{rel || fmtRowDate(b.date)}</p>
                          )}
                        </td>
                        <td className="px-4 py-2.5">
                          <p className="text-[0.8rem] font-medium text-black truncate leading-tight">
                            {b.firstName} {b.lastName}
                            {isNew(b) && <span className="ml-1.5 align-middle px-1.5 py-px rounded-md bg-[#d4b896] text-[#111111] text-[0.55rem] font-bold uppercase tracking-wider">New</span>}
                            {b.source === 'phone' && <PhoneTag />}
                            <PremiumBadge premium={b.premium} className="ml-1" />
                          </p>
                          <p className="text-[0.62rem] text-gray-500 truncate">
                            <span className="text-gray-600 font-medium">{b.bookingRef}</span>
                            {b.phone ? <> · {b.phone}</> : null}
                            <span className="md:hidden"> · {b.service}</span>
                          </p>
                        </td>
                        <td className="hidden md:table-cell px-4 py-2.5">
                          <p className="text-[0.76rem] text-gray-700 truncate max-w-[200px]">{b.service}</p>
                          <p className="text-[0.62rem] text-gray-400">booked {timeAgo(b.createdAt)}</p>
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <select
                            value={b.status}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => updateStatus(b._id, e.target.value)}
                            disabled={savingId === b._id}
                            aria-label={`Status of ${b.bookingRef}`}
                            className={`appearance-none px-2 py-1 pr-6 text-[0.6rem] font-semibold uppercase tracking-wider rounded-full border-none outline-none cursor-pointer ${statusConfig[b.status]?.color || 'bg-gray-100'}`}
                          >
                            {statusOrder.map((s) => (
                              <option key={s} value={s}>{statusConfig[s].label}</option>
                            ))}
                          </select>
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          <FiChevronRight size={15} className="text-gray-300 inline-block" />
                        </td>
                      </tr>
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {adding && <AddBookingModal bookings={bookings} onClose={closeAdd} onCreated={handleCreated} />}

      {/* Booking detail */}
      {active && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4" role="dialog" aria-modal="true" aria-label={`Booking ${active.bookingRef}`}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setSelected(null)} />

          <div className="relative w-full sm:max-w-[460px] bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden max-h-[88vh] flex flex-col animate-fade-in-up">
            <div className="relative bg-gray-950 text-white px-4 py-3.5 shrink-0">
              <button
                onClick={() => setSelected(null)}
                className="absolute top-2.5 right-2.5 text-gray-400 hover:text-white bg-transparent border-none cursor-pointer z-10"
                aria-label="Close"
              >
                <FiX size={19} />
              </button>
              <p className="text-[0.6rem] uppercase tracking-[2px] text-[#d4b896] font-semibold m-0">
                {relativeDayLabel(dayKey(active.date)) ? `${relativeDayLabel(dayKey(active.date))} · ` : ''}{fmtLongDate(active.date)}
              </p>
              <h3 className="text-[1.15rem] font-cormorant font-semibold leading-tight m-0 mt-0.5 pr-7">{active.time} · {active.service}</h3>
              <div className="flex items-center gap-1.5 text-[0.62rem] text-gray-400 mt-1 flex-wrap">
                <span className="text-gray-300">{active.bookingRef}</span>
                <span className="text-gray-600">·</span>
                <span className={`px-1.5 py-px text-[0.55rem] font-semibold uppercase tracking-wider rounded-full ${statusConfig[active.status]?.color || 'bg-gray-100'}`}>
                  {statusConfig[active.status]?.label || active.status}
                </span>
                <span className="text-gray-600">·</span>
                <span>booked {timeAgo(active.createdAt)}{active.source === 'phone' ? ` by phone${active.createdBy ? `, added by ${active.createdBy}` : ''}` : ''}</span>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-3">
              {/* Reach the client in one tap */}
              {activeDigits && (
                <div className="grid grid-cols-2 gap-2 mb-3">
                  <a href={`https://wa.me/${activeDigits}`} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[#25D366] text-white text-[0.72rem] font-semibold no-underline hover:brightness-95">
                    <FiMessageCircle size={14} /> WhatsApp
                  </a>
                  <a href={`tel:+${activeDigits}`} className="flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[#111111] text-[#e3cfae] text-[0.72rem] font-semibold no-underline hover:bg-[#2b2b2b]">
                    <FiPhone size={14} /> Call
                  </a>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 mb-3">
                <InfoTile icon={<FiUser size={13} />} label="Client" value={clientName(active)} />
                <InfoTile icon={<FiPhone size={13} />} label="Phone" value={active.phone} href={activeDigits ? `tel:+${activeDigits}` : undefined} />
                <InfoTile icon={<FiMail size={13} />} label="Email" value={active.email || 'Not given'} href={active.email ? `mailto:${active.email}` : undefined} />
                <InfoTile icon={<FiCalendar size={13} />} label="Service" value={active.service} />
                {active.price && !active.premium?.covered && <InfoTile icon={<FiCheckCircle size={13} />} label="To pay" value={active.discount?.price ? `${active.discount.price} (${active.discount.percent}% off ${active.price})` : active.price} />}
                <InfoTile icon={<FiCalendar size={13} />} label="Date" value={fmtLongDate(active.date)} />
                <InfoTile icon={<FiClock size={13} />} label="Time" value={active.time} />
              </div>
              {active.premium?.membershipRef && (
                <div className="mb-3 rounded-xl bg-[#111111] text-white px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
                  <div>
                    <p className="text-[0.6rem] uppercase tracking-[2px] text-[#d4b896] font-semibold m-0">Lash Member · priority</p>
                    <p className="text-[0.8rem] m-0 mt-0.5">{active.premium.membershipRef} · {active.premium.plan === 'annual' ? 'Annual VIP' : 'Monthly'}</p>
                  </div>
                  <span className={`text-[0.68rem] font-semibold px-2.5 py-1 rounded-full ${active.premium.covered ? 'bg-emerald-500/15 text-emerald-300' : 'bg-white/10 text-white/70'}`}>
                    {active.premium.covered ? 'Covered by membership' : 'Not a lash service: charge normally'}
                  </span>
                </div>
              )}

              <div className="mb-3">
                <p className="text-[0.58rem] uppercase tracking-[1.5px] text-gray-400 mb-1 flex items-center gap-1.5">
                  <FiMessageSquare size={11} /> Client notes
                </p>
                <div className="glass-input border border-black/10 rounded-lg px-3 py-2 bg-white/70">
                  <p className="text-[0.78rem] text-gray-700 leading-snug whitespace-pre-wrap">{active.message || <span className="text-gray-400">No notes.</span>}</p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-black/5 pt-3">
                <div className="flex flex-wrap gap-1.5">
                  {statusOrder.map((s) => (
                    <button
                      key={s}
                      onClick={() => updateStatus(active._id, s)}
                      disabled={savingId === active._id}
                      className={`px-2.5 py-1 rounded-md text-[0.6rem] font-semibold uppercase tracking-[1px] border transition-all duration-200 cursor-pointer disabled:opacity-60 ${
                        activeStatus === s
                          ? `${statusConfig[s].color} border-black/10`
                          : 'bg-white text-gray-500 border-gray-200 hover:border-black/30 hover:text-black'
                      }`}
                    >
                      {statusConfig[s].label}
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => deleteBooking(active._id)}
                  disabled={deletingId === active._id}
                  className="flex items-center gap-1 shrink-0 px-3 py-1.5 rounded-lg text-[0.66rem] font-semibold uppercase tracking-[1px] text-red-500 border border-red-200 hover:bg-red-50 cursor-pointer disabled:opacity-50 transition-all bg-white"
                >
                  <FiTrash2 size={12} /> {deletingId === active._id ? 'Deleting...' : 'Delete'}
                </button>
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

export default BookingsAdmin;
