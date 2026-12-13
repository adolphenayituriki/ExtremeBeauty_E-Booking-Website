import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
  FiCamera, FiSearch, FiX, FiCheckCircle, FiLoader, FiAlertCircle, FiGift, FiAlertTriangle, FiRotateCcw, FiExternalLink, FiCameraOff,
} from 'react-icons/fi';
import { adminLoyaltyApi } from '../../utils/loyaltyApi';
import {
  Avatar, StatusBadge, StampProgress, PageHeader, SERVICES, STAMPS_PER_REWARD, fullNameOf, timeAgo, parseCardCode, btn,
} from './adminUi';

const inputCls = 'w-full px-3.5 py-2.5 rounded-xl border border-black/10 bg-white text-sm text-black placeholder:text-gray-400 focus:outline-none focus:border-[#b8956a] focus:ring-2 focus:ring-[#d4b896]/50';

const LoyaltyScanner = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [scanning, setScanning] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [manualId, setManualId] = useState('');
  const [lookingUp, setLookingUp] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const [member, setMember] = useState(null);
  const [service, setService] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [duplicate, setDuplicate] = useState(''); // warning text when a visit was just recorded
  const [confirmRedeem, setConfirmRedeem] = useState(false);
  const [redeeming, setRedeeming] = useState(false);
  const [result, setResult] = useState(null); // { type: 'visit' | 'redeem', rewardEarned, message }

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const timerRef = useRef(null);
  const busyRef = useRef(false);

  /* ---------- camera ---------- */
  const stopScanner = useCallback(() => {
    setScanning(false);
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    if (streamRef.current) { streamRef.current.getTracks().forEach((t) => t.stop()); streamRef.current = null; }
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  useEffect(() => stopScanner, [stopScanner]);

  /* ---------- lookup ---------- */
  const lookup = useCallback(async (payload) => {
    if (!payload) return;
    setLookingUp(true);
    setLookupError('');
    setResult(null);
    setDuplicate('');
    setConfirmRedeem(false);
    try {
      const data = await adminLoyaltyApi.scanQR(payload);
      setMember(data.data || data);
      if (navigator.vibrate) navigator.vibrate(60);
    } catch (e) {
      setMember(null);
      setLookupError(e.message);
    } finally {
      setLookingUp(false);
    }
  }, []);

  const handleCode = useCallback(async (raw) => {
    if (busyRef.current) return;
    busyRef.current = true;
    stopScanner();
    try {
      await lookup(parseCardCode(raw));
    } finally {
      busyRef.current = false;
    }
  }, [lookup, stopScanner]);

  const startScanner = async () => {
    setCameraError('');
    setLookupError('');
    setMember(null);
    setResult(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('This browser cannot open the camera. Type the member ID instead.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      setScanning(true);
      const video = videoRef.current;
      video.srcObject = stream;
      await video.play();
      const jsQR = (await import('jsqr')).default;
      timerRef.current = setInterval(() => {
        const canvas = canvasRef.current;
        if (!canvas || busyRef.current || video.readyState !== video.HAVE_ENOUGH_DATA) return;
        // Scan a downscaled frame: much faster on phones and still reads the card QR easily.
        const scale = Math.min(1, 640 / video.videoWidth);
        canvas.width = Math.round(video.videoWidth * scale);
        canvas.height = Math.round(video.videoHeight * scale);
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const { data, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(data, width, height, { inversionAttempts: 'dontInvert' });
        if (code?.data) handleCode(code.data);
      }, 200);
    } catch (e) {
      stopScanner();
      setCameraError(e?.name === 'NotAllowedError'
        ? 'Camera permission was refused. Allow the camera in your browser settings, or type the member ID.'
        : 'Could not open the camera. Type the member ID instead.');
    }
  };

  /* ---------- opened from a link: phone camera (?token=&mid=) or member page (?mid=) ---------- */
  const handledParams = useRef('');
  useEffect(() => {
    const token = searchParams.get('token');
    const mid = searchParams.get('mid');
    const key = `${token}|${mid}`;
    if ((!token && !mid) || handledParams.current === key) return;
    handledParams.current = key;
    if (mid) setManualId(mid);
    lookup({ qrToken: token || undefined, membershipId: mid || undefined });
    // Remove the secret token from the address bar once used.
    setSearchParams({}, { replace: true });
  }, [searchParams, setSearchParams, lookup]);

  /* ---------- actions ---------- */
  const recordVisit = async (force = false) => {
    if (!member || !service) { toast.error('Choose the service first'); return; }
    setSaving(true);
    try {
      const data = await adminLoyaltyApi.confirmVisit({ memberId: member._id, service, note, force });
      const payload = data.data || data;
      setMember((m) => ({ ...m, ...payload.member }));
      setResult({ type: 'visit', rewardEarned: payload.rewardEarned, message: payload.message, service });
      setService('');
      setNote('');
      setDuplicate('');
      toast.success(payload.rewardEarned ? 'Free service earned!' : 'Visit recorded');
    } catch (e) {
      if (e.code === 'RECENT_VISIT') setDuplicate(e.message);
      else toast.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  const redeem = async () => {
    setRedeeming(true);
    try {
      const data = await adminLoyaltyApi.redeemReward(member._id);
      const payload = data.data || data;
      setMember((m) => ({ ...m, ...(payload.member || { freeRewards: payload.freeRewards }) }));
      setResult({ type: 'redeem', message: 'Free service redeemed. Enjoy!' });
      setConfirmRedeem(false);
      toast.success('Free service redeemed');
    } catch (e) {
      toast.error(e.message);
    } finally {
      setRedeeming(false);
    }
  };

  const reset = () => {
    setMember(null); setResult(null); setLookupError(''); setService(''); setNote('');
    setManualId(''); setDuplicate(''); setConfirmRedeem(false);
  };

  // The camera view only exists while no member is shown, so start it after that re-render.
  const [startAfterReset, setStartAfterReset] = useState(false);
  const scanNext = () => { reset(); setStartAfterReset(true); };
  useEffect(() => {
    if (startAfterReset && !member) { setStartAfterReset(false); startScanner(); }
  });

  const submitManual = (e) => {
    e.preventDefault();
    const id = manualId.trim();
    if (id) lookup(parseCardCode(id));
  };

  const stamps = member?.stamps ?? 0;
  const freeRewards = member?.freeRewards ?? 0;
  const active = member?.membershipStatus === 'active';
  const left = STAMPS_PER_REWARD - stamps;

  return (
    <div className="space-y-5">
      <PageHeader title="Scan card" subtitle="Scan the customer's QR code after their service, then record the visit or redeem their free service." />

      {/* ---------- Find the member ---------- */}
      {!member && (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
          <section className="lg:col-span-3 bg-white rounded-2xl border border-black/[0.06] overflow-hidden">
            <div className="relative aspect-[4/3] sm:aspect-video bg-[#121212] flex items-center justify-center">
              <video ref={videoRef} className={`absolute inset-0 w-full h-full object-cover ${scanning ? '' : 'hidden'}`} playsInline muted />
              <canvas ref={canvasRef} className="hidden" />

              {scanning ? (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="relative w-[58%] max-w-[260px] aspect-square">
                    {['top-0 left-0 border-t-4 border-l-4 rounded-tl-2xl', 'top-0 right-0 border-t-4 border-r-4 rounded-tr-2xl', 'bottom-0 left-0 border-b-4 border-l-4 rounded-bl-2xl', 'bottom-0 right-0 border-b-4 border-r-4 rounded-br-2xl'].map((c) => (
                      <span key={c} className={`absolute w-10 h-10 border-[#d4b896] ${c}`} />
                    ))}
                    <span className="absolute left-3 right-3 top-1/2 h-0.5 bg-[#d4b896]/80 shadow-[0_0_12px_#d4b896] animate-pulse" />
                  </div>
                  <p className="absolute bottom-4 left-0 right-0 text-center text-sm text-white/90 font-medium">Hold the card's QR code inside the frame</p>
                </div>
              ) : (
                <div className="text-center px-6">
                  {cameraError ? (
                    <>
                      <FiCameraOff className="w-11 h-11 mx-auto mb-3 text-rose-300" />
                      <p className="text-sm text-rose-200 max-w-xs mx-auto">{cameraError}</p>
                    </>
                  ) : (
                    <>
                      <div className="w-16 h-16 rounded-2xl bg-[#d4b896]/10 border border-[#d4b896]/30 flex items-center justify-center mx-auto mb-3">
                        <FiCamera className="w-7 h-7 text-[#d4b896]" />
                      </div>
                      <p className="text-white font-semibold">Scan the customer's card</p>
                      <p className="text-sm text-white/60 mt-1">Uses the back camera on phones and tablets</p>
                    </>
                  )}
                </div>
              )}

              {lookingUp && (
                <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                  <FiLoader className="w-8 h-8 text-[#d4b896] animate-spin" />
                </div>
              )}
            </div>
            <div className="p-4 flex gap-2">
              {scanning ? (
                <button onClick={stopScanner} className={`${btn.ghost} flex-1`}><FiX size={16} /> Stop camera</button>
              ) : (
                <button onClick={startScanner} className={`${btn.primary} flex-1 py-3`}><FiCamera size={16} /> {cameraError ? 'Try camera again' : 'Start camera'}</button>
              )}
            </div>
          </section>

          <section className="lg:col-span-2 bg-white rounded-2xl border border-black/[0.06] p-5 self-start">
            <h2 className="font-cormorant font-semibold text-xl text-black">Type the member ID</h2>
            <p className="text-sm text-gray-500 mt-1 mb-4">It's printed under the QR code on the customer's card, e.g. <span className="font-mono text-[#7a5d3b]">EBR-0001</span>.</p>
            <form onSubmit={submitManual} className="flex gap-2">
              <input
                type="text"
                value={manualId}
                onChange={(e) => setManualId(e.target.value.toUpperCase())}
                placeholder="EBR-0001"
                aria-label="Member ID"
                autoComplete="off"
                className={`${inputCls} font-mono uppercase`}
              />
              <button type="submit" disabled={lookingUp || !manualId.trim()} className={`${btn.primary} px-4`} aria-label="Find member">
                {lookingUp ? <FiLoader size={16} className="animate-spin" /> : <FiSearch size={16} />}
              </button>
            </form>
            <p className="text-xs text-gray-400 mt-3">Or search by name or phone on the <Link to="/admin/loyalty/members" className="text-[#7a5d3b] font-semibold hover:underline">Members</Link> page.</p>

            {lookupError && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800 flex gap-2.5" role="alert">
                <FiAlertCircle size={17} className="shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">{lookupError}</p>
                  <p className="text-rose-700/80 text-xs mt-0.5">Check the ID, or ask the customer to open their card on the website.</p>
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {/* ---------- Member found ---------- */}
      {member && (
        <section className="bg-white rounded-2xl border border-black/[0.06] overflow-hidden animate-fade-in-up">
          {/* Member header */}
          <div className="bg-gradient-to-br from-[#111111] to-[#2b2b2b] text-white px-5 py-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <Avatar member={member} size="lg" />
                <div className="min-w-0">
                  <h2 className="font-cormorant font-bold text-2xl leading-tight truncate text-white">{fullNameOf(member)}</h2>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <span className="font-mono text-xs text-[#e3cfae]">{member.membershipId}</span>
                    {!active && <StatusBadge status={member.membershipStatus} />}
                    <span className="text-xs text-white/60">{'·'} last visit {timeAgo(member.lastVisitAt)}</span>
                  </div>
                </div>
              </div>
              <button onClick={reset} aria-label="Close" className="w-9 h-9 rounded-full flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 bg-transparent border-none cursor-pointer shrink-0">
                <FiX size={20} />
              </button>
            </div>
            <div className="mt-5 flex items-center justify-between gap-3 flex-wrap">
              <StampProgress stamps={stamps} freeRewards={freeRewards} size="lg" />
              <p className="text-sm text-white/85">
                {freeRewards > 0
                  ? <span className="font-semibold text-[#e3cfae]">{freeRewards} free service{freeRewards === 1 ? '' : 's'} waiting — redeem on their next visit</span>
                  : `${left} more visit${left === 1 ? '' : 's'} to a free service`}
              </p>
            </div>
          </div>

          <div className="p-5 space-y-5">
            {/* Result of the last action */}
            {result && (
              <div className={`rounded-2xl p-4 flex items-start gap-3 ${result.type === 'redeem' || result.rewardEarned ? 'bg-gradient-to-r from-[#ecdfcb] to-[#d4b896] text-[#1c1c1c]' : 'bg-emerald-50 text-emerald-900 border border-emerald-200'}`} role="status">
                <span className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${result.type === 'redeem' || result.rewardEarned ? 'bg-[#111111] text-[#e3cfae]' : 'bg-emerald-600 text-white'}`}>
                  {result.type === 'redeem' || result.rewardEarned ? <FiGift size={18} /> : <FiCheckCircle size={18} />}
                </span>
                <div className="flex-1">
                  <p className="font-semibold">
                    {result.type === 'redeem' ? 'Free service redeemed' : result.rewardEarned ? '3rd visit complete - FREE service earned!' : 'Visit recorded'}
                  </p>
                  <p className="text-sm opacity-80 mt-0.5">{result.type === 'visit' && result.service ? `${result.service}. ` : ''}{result.message}</p>
                </div>
              </div>
            )}

            {!active && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 flex items-start gap-2.5">
                <FiAlertCircle size={17} className="shrink-0 mt-0.5" />
                <p>This membership is suspended, so visits and rewards can't be recorded. Reactivate it from the <Link to={`/admin/loyalty/members?member=${member._id}`} className="font-semibold underline">member page</Link>.</p>
              </div>
            )}

            {/* Redeem */}
            {active && freeRewards > 0 && (
              <div className="rounded-2xl border border-[#b8956a]/60 bg-[#faf8f5] p-4">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-3">
                    <span className="w-10 h-10 rounded-full bg-[#111111] text-[#e3cfae] flex items-center justify-center shrink-0"><FiGift size={18} /></span>
                    <div>
                      <p className="font-semibold text-black">Free service available</p>
                      <p className="text-sm text-gray-600">This is their free visit (the 4th). Redeem it instead of recording a paid visit.</p>
                    </div>
                  </div>
                  {!confirmRedeem && <button onClick={() => setConfirmRedeem(true)} className={btn.gold}><FiGift size={15} /> Redeem free service</button>}
                </div>
                {confirmRedeem && (
                  <div className="mt-3 pt-3 border-t border-[#b8956a]/40 flex items-center justify-between gap-3 flex-wrap">
                    <p className="text-sm text-black">Redeem 1 free service for <span className="font-semibold">{fullNameOf(member)}</span>?</p>
                    <div className="flex gap-2">
                      <button onClick={() => setConfirmRedeem(false)} className={btn.ghost}>Cancel</button>
                      <button onClick={redeem} disabled={redeeming} className={btn.gold}>
                        {redeeming ? <FiLoader size={15} className="animate-spin" /> : <FiCheckCircle size={15} />} Yes, redeem
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Record paid visit */}
            {active && (
              <div>
                <h3 className="font-semibold text-black">Record a paid visit</h3>
                <p className="text-sm text-gray-500 mb-3">
                  {freeRewards > 0
                    ? 'A free service is already waiting - redeem it above. A paid visit now starts their next card.'
                    : stamps === STAMPS_PER_REWARD - 1
                      ? 'Adds 1 stamp. This 3rd visit completes the card and earns them a free service for their 4th visit.'
                      : `Adds 1 stamp. ${left} more visit${left === 1 ? '' : 's'} earn a free service.`}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block">
                    <span className="block text-xs font-semibold text-gray-600 mb-1">Service <span className="text-rose-500">*</span></span>
                    <select value={service} onChange={(e) => { setService(e.target.value); setDuplicate(''); }} className={inputCls}>
                      <option value="">Choose the service{'…'}</option>
                      {SERVICES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </label>
                  <label className="block">
                    <span className="block text-xs font-semibold text-gray-600 mb-1">Note <span className="text-gray-400 font-normal">(optional)</span></span>
                    <input type="text" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="e.g. refill, colour used" className={inputCls} />
                  </label>
                </div>

                {duplicate && (
                  <div className="mt-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900" role="alert">
                    <p className="flex items-start gap-2"><FiAlertTriangle size={17} className="shrink-0 mt-0.5" /><span><span className="font-semibold">{duplicate}</span> Is this a second, separate service?</span></p>
                    <div className="mt-2 flex gap-2 justify-end">
                      <button onClick={() => setDuplicate('')} className={btn.ghost}>No, cancel</button>
                      <button onClick={() => recordVisit(true)} disabled={saving} className={btn.primary}>Yes, record it</button>
                    </div>
                  </div>
                )}

                {!duplicate && (
                  <button onClick={() => recordVisit(false)} disabled={saving || !service} className={`${btn.primary} w-full mt-4 py-3 text-[0.95rem]`}>
                    {saving ? <><FiLoader size={16} className="animate-spin" /> Recording{'…'}</> : <><FiCheckCircle size={16} /> Record visit (+1 stamp)</>}
                  </button>
                )}
              </div>
            )}

            {/* Next */}
            <div className="pt-4 border-t border-black/[0.06] flex flex-col sm:flex-row gap-2">
              <button onClick={scanNext} className={`${btn.ghost} flex-1`}><FiRotateCcw size={15} /> Scan next customer</button>
              <Link to={`/admin/loyalty/members?member=${member._id}`} className={`${btn.ghost} flex-1`}><FiExternalLink size={15} /> Member details</Link>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};

export default LoyaltyScanner;
