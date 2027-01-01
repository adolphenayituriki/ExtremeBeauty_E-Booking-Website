import React, { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { FiChevronDown, FiLoader, FiPlus, FiRotateCcw, FiSave, FiTrash2, FiUpload } from 'react-icons/fi';
import { adminFetch, resolveAssetUrl } from '../../utils/adminApi';
import { HOME_BLOCKS, blockStorageKey, isInSeason, readBlocks } from '../../utils/homeBlocks';
import { compressImage } from './ServicesAdmin';

const input = 'w-full px-3 py-2 bg-white border border-black/10 text-[0.82rem] text-black outline-none rounded-lg placeholder:text-gray-400 focus:border-gold';
const label = 'block text-[0.7rem] font-semibold text-gray-600 mb-1';
const smallButton = 'inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-gray-200 bg-white text-[0.72rem] font-semibold text-gray-600 hover:text-gold hover:border-gold/40 transition-colors cursor-pointer disabled:opacity-50';
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS_IN = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const two = (n) => String(n).padStart(2, '0');

const Switch = ({ on, onChange, disabled, name }) => (
  <button
    type="button"
    role="switch"
    aria-checked={on}
    aria-label={`Show ${name}`}
    disabled={disabled}
    onClick={onChange}
    className={`relative w-12 h-7 rounded-full border-none cursor-pointer transition-colors duration-200 shrink-0 disabled:opacity-50 ${on ? 'bg-emerald-500' : 'bg-gray-300'}`}
  >
    <span className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow transition-transform duration-200 ${on ? 'translate-x-5' : ''}`} />
  </button>
);

const MonthDay = ({ value, onChange, name }) => {
  const [month, day] = value.split('-').map(Number);
  const set = (m, d) => onChange(`${two(m)}-${two(Math.min(d, DAYS_IN[m - 1]))}`);
  return (
    <div className="flex gap-2">
      <select aria-label={`${name}: day`} value={day} onChange={(e) => set(month, Number(e.target.value))} className={`${input} !w-20`}>
        {Array.from({ length: DAYS_IN[month - 1] }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
      </select>
      <select aria-label={`${name}: month`} value={month} onChange={(e) => set(Number(e.target.value), day)} className={input}>
        {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
      </select>
    </div>
  );
};

const ImageField = ({ value, onChange, isVideo, allowUpload, name }) => {
  const [busy, setBusy] = useState(false);
  const uploaded = value?.startsWith('data:');
  const upload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast.warning('Please choose an image file'); return; }
    if (file.size > 5 * 1024 * 1024) { toast.warning('Image must be 5MB or smaller'); return; }
    setBusy(true);
    try {
      onChange(await compressImage(file));
      toast.info('Photo ready. Click Save to put it on the website.');
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex items-center gap-2.5">
      {value && (isVideo
        ? <video src={resolveAssetUrl(value)} muted preload="metadata" className="w-14 h-14 rounded-lg object-cover bg-black/5 shrink-0" />
        : <img src={resolveAssetUrl(value)} alt="" className="w-14 h-14 rounded-lg object-cover bg-black/5 shrink-0" />)}
      <div className="flex-1 min-w-0 space-y-1.5">
        {uploaded
          ? <p className="text-[0.78rem] text-gray-500 m-0">Uploaded photo</p>
          : <input aria-label={name} value={value || ''} onChange={(e) => onChange(e.target.value)} placeholder={isVideo ? '/videos/... or https://...' : '/images/... or https://...'} className={input} />}
        {allowUpload && (
          <label className={`${smallButton} !py-1.5`}>
            {busy ? <FiLoader size={12} className="animate-spin" /> : <FiUpload size={12} />} Upload photo
            <input type="file" accept="image/*" className="sr-only" onChange={upload} disabled={busy} />
          </label>
        )}
      </div>
    </div>
  );
};

const Field = ({ field, values, onChange }) => {
  const value = values[field.name] ?? '';
  const set = (v) => onChange(field.name, v);
  const wide = field.type === 'area' ? 'sm:col-span-2' : '';
  let control;
  if (field.type === 'area') control = <textarea aria-label={field.label} rows={3} value={value} onChange={(e) => set(e.target.value)} className={input} />;
  else if (field.type === 'monthday') control = <MonthDay value={value} onChange={set} name={field.label} />;
  else if (field.type === 'type') {
    control = (
      <select aria-label={field.label} value={value} onChange={(e) => set(e.target.value)} className={input}>
        <option value="image">Photo</option>
        <option value="video">Video</option>
      </select>
    );
  } else if (field.type === 'percent') {
    control = <input type="number" min={1} max={90} aria-label={field.label} value={value} onChange={(e) => set(e.target.value === '' ? '' : Math.max(0, Math.min(90, Math.round(Number(e.target.value)))))} className={input} />;
  } else if (field.type === 'who') {
    control = (
      <select aria-label={field.label} value={value} onChange={(e) => set(e.target.value)} className={input}>
        <option value="all">Every new booking</option>
        <option value="first">Only a client's first booking</option>
      </select>
    );
  } else if (field.type === 'image') control = <ImageField value={value} onChange={set} allowUpload name={field.label} />;
  else if (field.type === 'media') control = <ImageField value={value} onChange={set} isVideo={values.type !== 'image'} allowUpload={values.type === 'image'} name={field.label} />;
  else control = <input aria-label={field.label} value={value} onChange={(e) => set(e.target.value)} className={input} />;
  return <div className={wide}><span className={label}>{field.label}</span>{control}</div>;
};

const Block = ({ block, saved, onSaved }) => {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(saved);
  const [onWord, offWord] = block.words || ['Shown', 'Hidden'];
  const [saving, setSaving] = useState(false);
  const editable = block.fields.length > 0 || block.items;
  const changed = JSON.stringify({ ...draft, on: saved.on }) !== JSON.stringify(saved);

  const store = async (data, message) => {
    setSaving(true);
    try {
      await adminFetch('/api/content', { method: 'PUT', body: JSON.stringify({ key: blockStorageKey(block.key), data }) });
      onSaved(block.key, data);
      toast.success(message);
      return true;
    } catch (error) {
      toast.error(error.message);
      return false;
    } finally {
      setSaving(false);
    }
  };

  // The switch saves at once, and only the switch: text still being edited is not published with it.
  const toggle = () => store({ ...saved, on: !saved.on }, `${block.label} is now ${(saved.on ? offWord : onWord).toLowerCase()}`);
  const save = () => {
    if (block.key === 'bookingOffer' && !(draft.percent > 0)) { toast.warning('Enter a discount from 1 to 90, or use the switch to turn it off.'); return undefined; }
    return store({ ...draft, on: saved.on }, `${block.label} saved`);
  };
  const set = (name, value) => setDraft((d) => ({ ...d, [name]: value }));
  const setItem = (index, name, value) => setDraft((d) => ({ ...d, items: d.items.map((it, i) => (i === index ? { ...it, [name]: value } : it)) }));

  let status = saved.on ? onWord : offWord;
  if (saved.from && saved.on && !isInSeason(saved.from, saved.to)) status = 'On, waiting for its dates';

  return (
    <section className="border border-black/10 rounded-xl bg-white">
      <div className="flex items-center gap-3 p-4">
        {!block.alwaysOn && <Switch on={saved.on} onChange={toggle} disabled={saving} name={block.label} />}
        <div className="flex-1 min-w-0">
          <h4 className="text-[0.9rem] font-semibold text-black leading-tight">{block.label}</h4>
          <p className="text-[0.75rem] text-gray-500 leading-snug m-0 mt-0.5">
            {!block.alwaysOn && <span className={saved.on ? 'text-emerald-700 font-semibold' : 'font-semibold'}>{status}. </span>}
            {block.hint}
            {changed && <span className="text-amber-700 font-semibold"> Not saved yet.</span>}
          </p>
        </div>
        {editable && (
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={`Edit ${block.label}`} className={smallButton}>
            Edit <FiChevronDown size={13} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
          </button>
        )}
      </div>

      {open && (
        <div className="px-4 pb-4 pt-4 border-t border-black/5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {block.fields.map((field) => <Field key={field.name} field={field} values={draft} onChange={set} />)}
          </div>

          {block.items && (
            <div className="mt-4 space-y-3">
              {draft.items.map((item, i) => (
                <div key={i} className="border border-black/10 rounded-lg p-3 bg-gray-50">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[0.75rem] font-semibold text-gray-500">{block.items.label} {i + 1}</span>
                    <button type="button" aria-label={`Remove ${block.items.label} ${i + 1}`} onClick={() => set('items', draft.items.filter((_, j) => j !== i))} className="w-8 h-8 rounded-lg flex items-center justify-center text-red-500 border border-red-200 bg-white hover:bg-red-50 cursor-pointer">
                      <FiTrash2 size={14} />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {block.items.fields.map((field) => <Field key={field.name} field={field} values={item} onChange={(name, value) => setItem(i, name, value)} />)}
                  </div>
                </div>
              ))}
              <button type="button" onClick={() => set('items', [...draft.items, { ...block.items.template }])} className={smallButton}>
                <FiPlus size={13} /> Add {block.items.label.toLowerCase()}
              </button>
            </div>
          )}

          <div className="flex flex-wrap justify-end gap-2 mt-4 pt-3 border-t border-black/5">
            <button type="button" onClick={() => setDraft({ ...block.defaults, on: saved.on })} disabled={saving} className={smallButton}>
              <FiRotateCcw size={13} /> Original text
            </button>
            <button type="button" onClick={save} disabled={saving || !changed} className="inline-flex items-center justify-center gap-1.5 px-5 py-2 rounded-lg border-none bg-black text-white text-[0.72rem] font-semibold hover:bg-gold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed">
              {saving ? <FiLoader size={13} className="animate-spin" /> : <FiSave size={13} />} Save
            </button>
          </div>
        </div>
      )}
    </section>
  );
};

const HomeBlocksAdmin = () => {
  const [blocks, setBlocks] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      setBlocks(readBlocks(await adminFetch('/api/content/all')));
    } catch (e) {
      // No form without the saved values: saving over them would lose them.
      setError(e.message);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  if (error) {
    return (
      <div className="glass-card rounded-2xl p-6 text-center">
        <p className="text-[0.85rem] text-gray-600 mb-3">Could not load the home page settings: {error}</p>
        <button type="button" onClick={load} className={smallButton}>Try again</button>
      </div>
    );
  }
  if (!blocks) return <p className="text-center text-[0.85rem] text-gray-500 py-16">Loading...</p>;

  return (
    <div className="glass-card rounded-2xl p-4 sm:p-5">
      <h3 className="text-[1.05rem] font-cormorant font-semibold text-black leading-tight">Home Page Sections</h3>
      <p className="text-[0.8rem] text-gray-500 mt-1 mb-4">
        Use the switch to show or hide a section: it is saved at once. Use Edit to change the text and photos, then Save.
      </p>
      <div className="space-y-3">
        {HOME_BLOCKS.map((block) => (
          <Block key={block.key} block={block} saved={blocks[block.key]} onSaved={(key, data) => setBlocks((b) => ({ ...b, [key]: data }))} />
        ))}
      </div>
    </div>
  );
};

export default HomeBlocksAdmin;
