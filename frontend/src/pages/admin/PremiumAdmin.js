import React, { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import {
  FiAward, FiCheck, FiX, FiClock, FiRefreshCw, FiSearch, FiMail,
  FiPhone, FiTrash2, FiSave, FiInbox,
} from 'react-icons/fi';
import { adminFetch } from '../../utils/adminApi';
import { PageHeader, btn, fmtDateTime, Spinner } from './adminUi';

const STATUS_META = {
  pending: { label: 'Pending', badge: 'bg-amber-50 text-amber-700 ring-amber-200', dot: 'bg-amber-500' },
  contacted: { label: 'Contacted', badge: 'bg-sky-50 text-sky-700 ring-sky-200', dot: 'bg-sky-500' },
  approved: { label: 'Approved', badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200', dot: 'bg-emerald-500' },
  declined: { label: 'Declined', badge: 'bg-rose-50 text-rose-700 ring-rose-200', dot: 'bg-rose-500' },
};

const ACTIONS = [
  { key: 'contacted', label: 'Contacted', icon: <FiClock size={12} />, cls: 'bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100' },
  { key: 'approved', label: 'Approve', icon: <FiCheck size={12} />, cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100' },
  { key: 'declined', label: 'Decline', icon: <FiX size={12} />, cls: 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100' },
];

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'contacted', label: 'Contacted' },
  { key: 'approved', label: 'Approved' },
  { key: 'declined', label: 'Declined' },
];

const initialsOf = (name) => String(name || '')
  .split(/\s+/)
  .filter(Boolean)
  .slice(0, 2)
  .map((part) => part[0])
  .join('')
  .toUpperCase() || 'P';

const PremiumAdmin = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [notes, setNotes] = useState({});

  const loadRequests = async () => {
    setLoading(true);
    try {
      const data = await adminFetch('/api/admin/premium');
      setRequests(Array.isArray(data) ? data : []);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadRequests(); }, []);

  const counts = useMemo(() => requests.reduce((acc, request) => {
    acc.all += 1;
    acc[request.status] = (acc[request.status] || 0) + 1;
    return acc;
  }, { all: 0, pending: 0, contacted: 0, approved: 0, declined: 0 }), [requests]);

  const filtered = requests.filter((request) => {
    if (filter !== 'all' && request.status !== filter) return false;
    const term = search.trim().toLowerCase();
    if (!term) return true;
    return [request.name, request.email, request.phone, request.interest, request.message]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(term));
  });

  const updateRequest = async (id, patch) => {
    setBusyId(id);
    try {
      const updated = await adminFetch(`/api/admin/premium/${id}`, {
        method: 'PUT',
        body: JSON.stringify(patch),
      });
      setRequests((prev) => prev.map((request) => (request._id === id ? updated : request)));
      return updated;
    } catch (error) {
      toast.error(error.message);
      return null;
    } finally {
      setBusyId(null);
    }
  };

  const changeStatus = async (request, status) => {
    const updated = await updateRequest(request._id, { status });
    if (updated) toast.success(`${updated.name} marked as ${STATUS_META[status].label.toLowerCase()}`);
  };

  const saveNote = async (request) => {
    const value = notes[request._id] !== undefined ? notes[request._id] : (request.adminNote || '');
    const updated = await updateRequest(request._id, { adminNote: value });
    if (updated) {
      setNotes((prev) => { const next = { ...prev }; delete next[request._id]; return next; });
      toast.success('Note saved');
    }
  };

  const deleteRequest = async (request) => {
    if (!window.confirm(`Delete the request from ${request.name}?`)) return;
    setBusyId(request._id);
    try {
      await adminFetch(`/api/admin/premium/${request._id}`, { method: 'DELETE' });
      setRequests((prev) => prev.filter((item) => item._id !== request._id));
      toast.success('Request deleted');
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Membership"
        title="Premium Requests"
        subtitle="Review applications and manage who joins the premium circle."
      >
        <button type="button" onClick={loadRequests} className={btn.ghost}>
          <FiRefreshCw size={15} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </PageHeader>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {FILTERS.filter((item) => item.key !== 'all').map((item) => {
          const meta = STATUS_META[item.key];
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setFilter(filter === item.key ? 'all' : item.key)}
              className={`text-left bg-white rounded-2xl border p-4 transition-all duration-300 ${filter === item.key ? 'border-[#b8956a] shadow-[0_8px_24px_rgba(40,32,22,0.08)]' : 'border-black/[0.06] hover:border-[#b8956a]/40'}`}
            >
              <span className="flex items-center gap-2 text-[0.62rem] font-semibold uppercase tracking-[1.2px] text-gray-500">
                <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} /> {meta.label}
              </span>
              <span className="block mt-2 font-cormorant font-bold text-2xl text-black leading-none">{counts[item.key] || 0}</span>
            </button>
          );
        })}
      </div>

      <div className="bg-white rounded-2xl border border-black/[0.06] p-3 flex flex-col md:flex-row gap-3 md:items-center">
        <div className="flex items-center flex-1 rounded-xl border border-black/10 bg-white overflow-hidden">
          <FiSearch size={15} className="ml-3.5 text-gray-400 shrink-0" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, phone or interest..."
            className="flex-1 px-3 py-2.5 text-[0.82rem] bg-transparent border-none outline-none text-black"
          />
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          {FILTERS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setFilter(item.key)}
              className={`px-3.5 py-2 rounded-lg text-[0.72rem] font-semibold transition-colors ${filter === item.key ? 'bg-[#111111] text-[#e3cfae]' : 'text-gray-500 hover:bg-gray-100'}`}
            >
              {item.label} <span className="opacity-60">{counts[item.key] || 0}</span>
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <Spinner />
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-black/[0.06] py-16 px-6 text-center">
          <span className="w-14 h-14 rounded-2xl bg-[#f3ece2] text-[#7a5d3b] flex items-center justify-center mx-auto mb-4">
            <FiInbox size={24} />
          </span>
          <p className="font-cormorant font-semibold text-xl text-black">No requests here yet</p>
          <p className="text-gray-400 text-sm mt-1">
            {search ? 'Try a different search term.' : 'New premium applications will appear here.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {filtered.map((request) => {
            const meta = STATUS_META[request.status] || STATUS_META.pending;
            const busy = busyId === request._id;
            const noteValue = notes[request._id] !== undefined ? notes[request._id] : (request.adminNote || '');
            return (
              <article key={request._id} className="bg-white rounded-2xl border border-black/[0.06] p-5 flex flex-col hover:border-[#b8956a]/40 transition-colors">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-10 h-10 rounded-full bg-[#111111] text-[#d4b896] ring-2 ring-[#b8956a]/40 flex items-center justify-center font-semibold text-[0.72rem] shrink-0">
                      {initialsOf(request.name)}
                    </span>
                    <div className="min-w-0">
                      <p className="font-semibold text-black truncate">{request.name}</p>
                      <a href={`mailto:${request.email}`} className="text-[0.72rem] text-gray-400 hover:text-[#a68560] truncate block">{request.email}</a>
                    </div>
                  </div>
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[0.6rem] font-semibold uppercase tracking-wider rounded-full ring-1 shrink-0 ${meta.badge}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} /> {meta.label}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[0.75rem] text-gray-500 mt-3">
                  {request.phone && (
                    <a href={`tel:${request.phone}`} className="inline-flex items-center gap-1.5 hover:text-[#a68560]">
                      <FiPhone size={12} /> {request.phone}
                    </a>
                  )}
                  {request.interest && (
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#f3ece2] text-[#7a5d3b] text-[0.68rem] font-semibold">
                      <FiAward size={11} /> {request.interest}
                    </span>
                  )}
                  <span className="ml-auto text-[0.68rem] text-gray-400">{fmtDateTime(request.createdAt)}</span>
                </div>

                {request.message && (
                  <p className="mt-3 text-[0.82rem] text-gray-600 leading-relaxed bg-gray-50 border border-black/[0.04] rounded-xl p-3">
                    {request.message}
                  </p>
                )}

                <div className="mt-4">
                  <p className="text-[0.62rem] font-semibold uppercase tracking-[1.2px] text-gray-400 mb-2">Set status</p>
                  <div className="flex flex-wrap gap-2">
                    {ACTIONS.filter((action) => action.key !== request.status).map((action) => (
                      <button
                        key={action.key}
                        type="button"
                        disabled={busy}
                        onClick={() => changeStatus(request, action.key)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[0.7rem] font-semibold border transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${action.cls}`}
                      >
                        {action.icon} {action.label}
                      </button>
                    ))}
                    {request.status !== 'pending' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => changeStatus(request, 'pending')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[0.7rem] font-semibold border border-gray-200 bg-gray-50 text-gray-600 hover:bg-gray-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <FiClock size={12} /> Reopen
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-black/[0.06]">
                  <textarea
                    value={noteValue}
                    onChange={(e) => setNotes((prev) => ({ ...prev, [request._id]: e.target.value }))}
                    rows={2}
                    placeholder="Internal note (only visible to the team)..."
                    className="w-full px-3 py-2.5 text-[0.8rem] bg-gray-50 border border-black/10 rounded-xl outline-none focus:border-[#b8956a] resize-y"
                  />
                  <div className="flex items-center justify-between gap-2 mt-2.5">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => saveNote(request)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[0.7rem] font-semibold border border-[#b8956a]/40 bg-[#f3ece2] text-[#7a5d3b] hover:bg-[#ece1d1] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <FiSave size={12} /> Save note
                    </button>
                    <div className="flex items-center gap-2">
                      <a
                        href={`mailto:${request.email}?subject=${encodeURIComponent('Your Extreme Beauty Premium Membership')}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[0.7rem] font-semibold border border-gray-200 bg-white text-gray-600 hover:text-[#a68560] hover:border-[#b8956a]/40 transition-colors"
                      >
                        <FiMail size={12} /> Email
                      </a>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => deleteRequest(request)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[0.7rem] font-semibold border border-rose-200 bg-white text-rose-600 hover:bg-rose-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <FiTrash2 size={12} /> Delete
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default PremiumAdmin;
