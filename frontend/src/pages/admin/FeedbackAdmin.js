import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { FiStar, FiRefreshCw, FiEye, FiEyeOff, FiTrash2, FiCheck, FiRotateCcw, FiPhone, FiMail, FiMessageCircle } from 'react-icons/fi';
import { adminFetch } from '../../utils/adminApi';
import { Spinner, btn, timeAgo } from './adminUi';
import { phoneDigits } from './bookingHelpers';

const TABS = [
  { key: 'waiting', label: 'Reviews to check', hint: 'New reviews: publish them to show them on the home page', test: (f) => f.kind === 'review' && f.status === 'new' },
  { key: 'published', label: 'On the website', test: (f) => f.kind === 'review' && f.status === 'published' },
  { key: 'suggestions', label: 'Suggestions', test: (f) => f.kind === 'suggestion' && f.status === 'new' },
  { key: 'archived', label: 'Archived', test: (f) => f.status === 'archived' },
];

const Stars = ({ value }) => (
  <span className="inline-flex gap-0.5" aria-label={`${value} out of 5 stars`}>
    {[1, 2, 3, 4, 5].map((n) => <FiStar key={n} size={14} className={n <= value ? 'text-[#b8956a] fill-[#b8956a]' : 'text-gray-300'} />)}
  </span>
);

const small = 'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[0.75rem] font-semibold border cursor-pointer transition-colors disabled:opacity-50';

const ContactLinks = ({ contact }) => {
  if (!contact) return null;
  if (contact.includes('@')) {
    return <a href={`mailto:${contact}`} className="inline-flex items-center gap-1 text-[0.78rem] text-[#7a5d3b] hover:underline"><FiMail size={12} /> {contact}</a>;
  }
  const digits = phoneDigits(contact);
  return (
    <span className="inline-flex items-center gap-3 text-[0.78rem]">
      <a href={`tel:+${digits}`} className="inline-flex items-center gap-1 text-[#7a5d3b] hover:underline"><FiPhone size={12} /> {contact}</a>
      <a href={`https://wa.me/${digits}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-emerald-700 hover:underline"><FiMessageCircle size={12} /> WhatsApp</a>
    </span>
  );
};

const FeedbackAdmin = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = TABS.find((t) => t.key === searchParams.get('tab')) || TABS[0];

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await adminFetch('/api/feedback'));
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const counts = useMemo(() => Object.fromEntries(TABS.map((t) => [t.key, items.filter(t.test).length])), [items]);
  const shown = items.filter(tab.test);

  const setStatus = async (item, status, done) => {
    setBusyId(item._id);
    try {
      const updated = await adminFetch(`/api/feedback/${item._id}`, { method: 'PUT', body: JSON.stringify({ status }) });
      setItems((prev) => prev.map((f) => (f._id === item._id ? updated : f)));
      toast.success(done);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (item) => {
    if (!window.confirm(`Delete this ${item.kind} permanently?`)) return;
    setBusyId(item._id);
    try {
      await adminFetch(`/api/feedback/${item._id}`, { method: 'DELETE' });
      setItems((prev) => prev.filter((f) => f._id !== item._id));
      toast.success('Deleted');
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusyId(null);
    }
  };

  const empty = {
    waiting: 'No new reviews to check.',
    published: 'No reviews on the website yet. Publish one from "Reviews to check".',
    suggestions: 'No new suggestions.',
    archived: 'Nothing archived.',
  }[tab.key];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Reviews and suggestions">
          {TABS.map((t) => {
            const on = t.key === tab.key;
            const alert = (t.key === 'waiting' || t.key === 'suggestions') && counts[t.key] > 0;
            return (
              <button
                key={t.key}
                role="tab"
                aria-selected={on}
                title={t.hint}
                onClick={() => setSearchParams(t.key === TABS[0].key ? {} : { tab: t.key }, { replace: true })}
                className={`shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-full text-[0.78rem] font-semibold border cursor-pointer transition-colors ${on ? 'bg-[#111111] text-[#e3cfae] border-[#111111]' : 'bg-white text-gray-600 border-black/10 hover:border-[#b8956a]/60'}`}
              >
                {t.label}
                <span className={`min-w-[1.4rem] px-1.5 py-px rounded-full text-[0.68rem] ${alert ? 'bg-[#d4b896] text-[#111111]' : on ? 'bg-white/15' : 'bg-black/5 text-gray-500'}`}>{counts[t.key]}</span>
              </button>
            );
          })}
        </div>
        <button onClick={load} className={btn.ghost}><FiRefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh</button>
      </div>

      {tab.key === 'waiting' && (
        <p className="text-[0.8rem] text-gray-500 m-0">Nothing a client writes shows on the home page until you click <strong>Publish</strong>. The website shows only their first name and the first letter of their last name.</p>
      )}

      {loading && !items.length ? <Spinner /> : shown.length === 0 ? (
        <div className="bg-white rounded-2xl border border-black/[0.06] p-12 text-center text-[0.88rem] text-gray-500">{empty}</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {shown.map((f) => (
            <article key={f._id} className="bg-white rounded-2xl border border-black/[0.06] p-4 flex flex-col gap-2.5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[0.9rem] font-semibold text-black m-0 truncate">{f.name || 'Anonymous'}</p>
                  <p className="text-[0.72rem] text-gray-500 m-0">
                    {f.kind === 'review' ? 'Review' : 'Suggestion'}{f.service ? ` · ${f.service}` : ''} · {timeAgo(f.createdAt)}
                    {f.status === 'published' && f.publishedAt ? ` · published ${timeAgo(f.publishedAt)}` : ''}
                  </p>
                </div>
                {f.rating ? <Stars value={f.rating} /> : null}
              </div>
              <p className="text-[0.86rem] text-gray-700 leading-relaxed whitespace-pre-line m-0">{f.message}</p>
              <ContactLinks contact={f.contact} />
              <div className="flex flex-wrap gap-2 pt-2 border-t border-black/5 mt-auto">
                {f.kind === 'review' && f.status !== 'published' && (
                  <button disabled={busyId === f._id} onClick={() => setStatus(f, 'published', 'Published: it now shows on the home page')} className={`${small} bg-[#111111] text-[#e3cfae] border-[#111111] hover:bg-[#2b2b2b]`}><FiEye size={13} /> Publish</button>
                )}
                {f.status === 'published' && (
                  <button disabled={busyId === f._id} onClick={() => setStatus(f, 'archived', 'Removed from the website')} className={`${small} bg-white text-gray-700 border-black/10 hover:border-[#b8956a]`}><FiEyeOff size={13} /> Remove from website</button>
                )}
                {f.status === 'new' && (
                  <button disabled={busyId === f._id} onClick={() => setStatus(f, 'archived', f.kind === 'review' ? 'Archived: it will not be shown' : 'Marked as done')} className={`${small} bg-white text-gray-700 border-black/10 hover:border-[#b8956a]`}>
                    <FiCheck size={13} /> {f.kind === 'review' ? "Don't show" : 'Done'}
                  </button>
                )}
                {f.status === 'archived' && f.kind === 'suggestion' && (
                  <button disabled={busyId === f._id} onClick={() => setStatus(f, 'new', 'Moved back to suggestions')} className={`${small} bg-white text-gray-700 border-black/10 hover:border-[#b8956a]`}><FiRotateCcw size={13} /> Move back</button>
                )}
                <button disabled={busyId === f._id} onClick={() => remove(f)} className={`${small} ml-auto bg-white text-rose-700 border-rose-200 hover:bg-rose-50`}><FiTrash2 size={13} /> Delete</button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

export default FeedbackAdmin;
