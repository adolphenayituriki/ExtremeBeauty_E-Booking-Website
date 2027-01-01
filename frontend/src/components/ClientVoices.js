import React, { useEffect, useState } from 'react';
import { FiStar, FiCheckCircle, FiMessageSquare, FiHeart } from 'react-icons/fi';
import { requestJson } from '../utils/adminApi';
import { useServices } from '../utils/liveServices';

const SHOWN_AT_FIRST = 6;

const Stars = ({ value, size = 14 }) => (
  <span className="inline-flex gap-0.5" role="img" aria-label={`${value} out of 5 stars`}>
    {[1, 2, 3, 4, 5].map((n) => (
      <FiStar key={n} size={size} className={n <= Math.round(value) ? 'text-gold fill-gold' : 'text-gray-300'} />
    ))}
  </span>
);

const fmtMonth = (d) => (d ? new Date(d).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) : '');

const inputClass = 'w-full rounded-xl border border-black/10 bg-white px-3.5 py-2.5 text-[0.88rem] text-black outline-none focus:border-gold transition-colors';
const labelClass = 'block text-[0.72rem] font-semibold text-gray-600 mb-1';

// Field people never see; automated spam fills it in and is quietly dropped by the server.
const Trap = ({ value, onChange }) => (
  <div aria-hidden="true" className="absolute -left-[9999px] w-px h-px overflow-hidden">
    <label>Website<input tabIndex={-1} autoComplete="off" value={value} onChange={onChange} /></label>
  </div>
);

const useSend = () => {
  const [state, setState] = useState({ sending: false, sent: false, error: '' });
  const send = async (payload) => {
    setState({ sending: true, sent: false, error: '' });
    try {
      await requestJson('/api/feedback', { method: 'POST', body: JSON.stringify(payload) });
      setState({ sending: false, sent: true, error: '' });
      return true;
    } catch (error) {
      setState({ sending: false, sent: false, error: error.message || 'Could not send. Please try again.' });
      return false;
    }
  };
  return [state, send, () => setState({ sending: false, sent: false, error: '' })];
};

const Thanks = ({ title, text, onAgain, again }) => (
  <div className="text-center py-8" role="status">
    <FiCheckCircle size={34} className="text-gold mx-auto" />
    <p className="font-cormorant font-semibold text-[1.3rem] text-black mt-3 mb-1">{title}</p>
    <p className="text-[0.85rem] text-gray-500 max-w-[320px] mx-auto mb-4">{text}</p>
    <button type="button" onClick={onAgain} className="text-[0.78rem] font-semibold text-gold underline bg-transparent border-none cursor-pointer">{again}</button>
  </div>
);

const ReviewForm = () => {
  const { services } = useServices();
  const empty = { name: '', service: '', rating: 0, message: '', consent: false, website: '' };
  const [form, setForm] = useState(empty);
  const [hover, setHover] = useState(0);
  const [state, send, reset] = useSend();
  const [problem, setProblem] = useState('');
  const set = (key) => (e) => { const v = e.target.type === 'checkbox' ? e.target.checked : e.target.value; setForm((p) => ({ ...p, [key]: v })); };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.rating) return setProblem('Please choose your stars.');
    if (form.name.trim().length < 2) return setProblem('Please enter your name.');
    if (form.message.trim().length < 10) return setProblem('Please write a few words about your visit.');
    if (!form.consent) return setProblem('Please tick the box so we may show your review.');
    setProblem('');
    if (await send({ kind: 'review', ...form })) setForm(empty);
    return undefined;
  };

  if (state.sent) {
    return <Thanks title="Thank you for your review!" text="It will appear here once our team has read it." again="Write another review" onAgain={reset} />;
  }
  const shownStars = hover || form.rating;
  return (
    <form onSubmit={submit} noValidate className="relative space-y-3">
      <Trap value={form.website} onChange={set('website')} />
      <div>
        <span className={labelClass} id="review-stars">Your rating</span>
        <div className="flex gap-1" role="radiogroup" aria-labelledby="review-stars" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={form.rating === n}
              aria-label={`${n} star${n === 1 ? '' : 's'}`}
              onMouseEnter={() => setHover(n)}
              onClick={() => setForm((p) => ({ ...p, rating: n }))}
              className="p-1 bg-transparent border-none cursor-pointer"
            >
              <FiStar size={26} className={n <= shownStars ? 'text-gold fill-gold' : 'text-gray-300'} />
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="block"><span className={labelClass}>Your name</span><input value={form.name} onChange={set('name')} maxLength={60} autoComplete="name" className={inputClass} /></label>
        <label className="block">
          <span className={labelClass}>Service <span className="font-normal text-gray-500">(optional)</span></span>
          <select value={form.service} onChange={set('service')} className={inputClass}>
            <option value="">Choose a service</option>
            {services.map((s) => <option key={s.name} value={s.name}>{s.name === 'Lipbrush' ? 'Lip Blush' : s.name}</option>)}
          </select>
        </label>
      </div>
      <label className="block"><span className={labelClass}>Your review</span><textarea rows={3} value={form.message} onChange={set('message')} maxLength={1000} placeholder="How was your visit?" className={`${inputClass} resize-y`} /></label>
      <label className="flex items-start gap-2 text-[0.78rem] text-gray-600 cursor-pointer">
        <input type="checkbox" checked={form.consent} onChange={set('consent')} className="mt-0.5 accent-[#b8956a]" />
        <span>You may show my first name and review on this website.</span>
      </label>
      {(problem || state.error) && <p className="text-[0.8rem] text-red-600 m-0" role="alert">{problem || state.error}</p>}
      <button type="submit" disabled={state.sending} className="btn-primary w-full disabled:opacity-60">{state.sending ? 'Sending...' : 'Send my review'}</button>
    </form>
  );
};

const SuggestionForm = () => {
  const empty = { message: '', name: '', contact: '', website: '' };
  const [form, setForm] = useState(empty);
  const [state, send, reset] = useSend();
  const [problem, setProblem] = useState('');
  const set = (key) => (e) => { const { value } = e.target; setForm((p) => ({ ...p, [key]: value })); };

  const submit = async (e) => {
    e.preventDefault();
    if (form.message.trim().length < 5) return setProblem('Please write your suggestion.');
    setProblem('');
    if (await send({ kind: 'suggestion', ...form })) setForm(empty);
    return undefined;
  };

  if (state.sent) {
    return <Thanks title="Thank you for your idea!" text="Our team reads every suggestion." again="Send another suggestion" onAgain={reset} />;
  }
  return (
    <form onSubmit={submit} noValidate className="relative space-y-3">
      <Trap value={form.website} onChange={set('website')} />
      <label className="block"><span className={labelClass}>Your suggestion</span><textarea rows={4} value={form.message} onChange={set('message')} maxLength={1000} placeholder="What could we do better, or what would you like us to offer?" className={`${inputClass} resize-y`} /></label>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="block"><span className={labelClass}>Name <span className="font-normal text-gray-500">(optional)</span></span><input value={form.name} onChange={set('name')} maxLength={60} autoComplete="name" className={inputClass} /></label>
        <label className="block"><span className={labelClass}>Phone or email <span className="font-normal text-gray-500">(optional)</span></span><input value={form.contact} onChange={set('contact')} maxLength={100} placeholder="If you'd like a reply" className={inputClass} /></label>
      </div>
      <p className="text-[0.74rem] text-gray-500 m-0">You can stay anonymous. Suggestions are only read by our team, never shown on the website.</p>
      {(problem || state.error) && <p className="text-[0.8rem] text-red-600 m-0" role="alert">{problem || state.error}</p>}
      <button type="submit" disabled={state.sending} className="btn-primary w-full disabled:opacity-60">{state.sending ? 'Sending...' : 'Send my suggestion'}</button>
    </form>
  );
};

// Home page: published client reviews, a form to leave one, and the suggestion box.
const ClientVoices = () => {
  const [data, setData] = useState(null);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    let current = true;
    requestJson('/api/feedback/reviews')
      .then((json) => { if (current) setData(json.data || null); })
      .catch(() => { if (current) setData(null); });
    return () => { current = false; };
  }, []);

  const reviews = data?.reviews || [];
  const shown = showAll ? reviews : reviews.slice(0, SHOWN_AT_FIRST);

  return (
    <section id="reviews" className="py-20 px-5 bg-white relative">
      <div className="max-w-[1200px] mx-auto">
        <div className="text-center mb-10">
          <p className="text-[0.7rem] tracking-[4px] uppercase text-gold mb-2 font-medium">Client Reviews</p>
          <h2 className="text-[2rem] mb-2 font-cormorant font-semibold">What Our Clients Say</h2>
          {data?.total > 0 ? (
            <p className="text-[0.88rem] text-gray-500 flex items-center justify-center gap-2 flex-wrap">
              <Stars value={data.average} /> <strong className="text-black">{data.average.toFixed(1)}</strong> out of 5 · {data.total} review{data.total === 1 ? '' : 's'}
            </p>
          ) : (
            <p className="text-[0.88rem] text-gray-500">Visited us? Your words help other clients choose with confidence.</p>
          )}
        </div>

        {reviews.length > 0 && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {shown.map((r) => (
                <figure key={r.id} className="m-0 rounded-2xl border border-black/[0.06] bg-[#faf7f2] p-5 flex flex-col">
                  <Stars value={r.rating} />
                  <blockquote className="m-0 mt-3 text-[0.88rem] text-gray-700 leading-[1.75] whitespace-pre-line flex-1">{r.message}</blockquote>
                  <figcaption className="mt-4 text-[0.78rem]">
                    <span className="font-semibold text-black">{r.name}</span>
                    <span className="text-gray-500">{r.service ? ` · ${r.service === 'Lipbrush' ? 'Lip Blush' : r.service}` : ''} · {fmtMonth(r.date)}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
            {reviews.length > SHOWN_AT_FIRST && !showAll && (
              <div className="text-center mt-5">
                <button type="button" onClick={() => setShowAll(true)} className="text-[0.8rem] font-semibold text-gold underline bg-transparent border-none cursor-pointer">Show more reviews</button>
              </div>
            )}
          </>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mt-12">
          <div className="rounded-2xl border border-black/[0.08] p-5 sm:p-6 shadow-[0_10px_30px_rgba(40,32,22,0.05)]">
            <h3 className="font-cormorant font-semibold text-[1.4rem] text-black m-0 flex items-center gap-2"><FiHeart size={18} className="text-gold" /> Share your experience</h3>
            <p className="text-[0.82rem] text-gray-500 mt-1 mb-4">Tell us about your visit. Reviews appear after our team has read them.</p>
            <ReviewForm />
          </div>
          <div className="rounded-2xl border border-black/[0.08] p-5 sm:p-6 shadow-[0_10px_30px_rgba(40,32,22,0.05)] bg-[#faf7f2]">
            <h3 className="font-cormorant font-semibold text-[1.4rem] text-black m-0 flex items-center gap-2"><FiMessageSquare size={18} className="text-gold" /> Suggestion box</h3>
            <p className="text-[0.82rem] text-gray-500 mt-1 mb-4">Ideas, wishes or something we could improve: we would love to hear it.</p>
            <SuggestionForm />
          </div>
        </div>
      </div>
    </section>
  );
};

export default ClientVoices;
