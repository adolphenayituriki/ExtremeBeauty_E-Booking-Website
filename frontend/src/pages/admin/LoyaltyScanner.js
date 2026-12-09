import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { FiCamera, FiSearch, FiX, FiCheckCircle, FiLoader, FiAlertCircle, FiUser, FiGift } from 'react-icons/fi';
import { adminLoyaltyApi } from '../../utils/loyaltyApi';

const SERVICES = [
  'Microblading Eyebrows', 'Ombré, microshading', 'Hybrid / Combination Brows', 'Brows Lamination',
  'Lash Lift', 'Classic Set', 'Hybrid Set', 'Volume Set', 'Mega Volume Set', 'Wispy Sets',
  'Lash Removal', 'Eyebrows Retouch', 'Lipbrush', 'Other',
];

const LoyaltyScanner = () => {
  const [searchParams] = useSearchParams();
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState(null);
  const [manualId, setManualId] = useState('');
  const [lookingUp, setLookingUp] = useState(false);
  const [member, setMember] = useState(null);
  const [service, setService] = useState('');
  const [note, setNote] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [redeeming, setRedeeming] = useState(false);
  const [result, setResult] = useState(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const intervalRef = useRef(null);
  const busyRef = useRef(false);
  const autoLookupDone = useRef(false);

  const stopScanner = () => {
    setScanning(false);
    if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; }
    if (streamRef.current) { streamRef.current.getTracks().forEach((t) => t.stop()); streamRef.current = null; }
    if (videoRef.current) videoRef.current.srcObject = null;
  };

  const lookup = async (payload) => {
    setLookingUp(true);
    setScanError(null);
    try {
      const data = await adminLoyaltyApi.scanQR(payload);
      setMember(data.data || data);
      setResult(null);
    } catch (e) {
      setScanError(e.message);
      toast.error(e.message);
    } finally {
      setLookingUp(false);
    }
  };

  const handleCode = async (raw) => {
    if (busyRef.current) return;
    busyRef.current = true;
    stopScanner();
    try {
      let payload = { qrToken: raw };
      try {
        const parsed = JSON.parse(raw);
        payload = { qrToken: parsed.token, membershipId: parsed.membershipId };
      } catch { /* plain token */ }
      await lookup(payload);
    } finally {
      busyRef.current = false;
    }
  };

  const startScanner = async () => {
    setScanError(null);
    setMember(null);
    setResult(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setScanning(true);
      intervalRef.current = setInterval(async () => {
        if (!videoRef.current || !canvasRef.current || busyRef.current) return;
        if (videoRef.current.readyState !== videoRef.current.HAVE_ENOUGH_DATA) return;
        const canvas = canvasRef.current;
        const video = videoRef.current;
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        try {
          const jsQR = (await import('jsqr')).default;
          const code = jsQR(imageData.data, canvas.width, canvas.height, { inversionAttempts: 'dontInvert' });
          if (code?.data) handleCode(code.data);
        } catch { /* ignore frame */ }
      }, 250);
    } catch (e) {
      setScanError('Camera access denied. Use manual lookup below.');
    }
  };

  useEffect(() => () => stopScanner(), []);

  useEffect(() => {
    const token = searchParams.get('token');
    const mid = searchParams.get('mid');
    if (autoLookupDone.current || (!token && !mid)) return;
    autoLookupDone.current = true;
    if (mid) setManualId(mid);
    (async () => {
      setLookingUp(true);
      setScanError(null);
      try {
        const data = await adminLoyaltyApi.scanQR({ qrToken: token || undefined, membershipId: mid || undefined });
        setMember(data.data || data);
        setResult(null);
      } catch (e) {
        setScanError(e.message);
        toast.error(e.message);
      } finally {
        setLookingUp(false);
      }
    })();
  }, [searchParams]);

  const confirm = async () => {
    if (!member || !service) { toast.error('Select a service'); return; }
    setConfirming(true);
    try {
      const data = await adminLoyaltyApi.confirmVisit({ memberId: member._id, service, note });
      const payload = data.data || data;
      setResult(payload);
      setMember((m) => ({ ...m, ...payload.member }));
      setService('');
      setNote('');
      toast.success(payload.message || 'Visit recorded');
    } catch (e) {
      toast.error(e.message);
    } finally {
      setConfirming(false);
    }
  };

  const redeem = async () => {
    if (!member) return;
    if (!window.confirm(`Redeem 1 free service for ${member.fullName || member.membershipId}?`)) return;
    setRedeeming(true);
    try {
      const data = await adminLoyaltyApi.redeemReward(member._id);
      const payload = data.data || data;
      setMember((m) => ({ ...m, freeRewards: payload.freeRewards }));
      toast.success('Free service redeemed');
      setResult((r) => ({ ...(r || {}), redeemed: true, message: 'Free service redeemed successfully.' }));
    } catch (e) {
      toast.error(e.message);
    } finally {
      setRedeeming(false);
    }
  };

  const reset = () => { setMember(null); setResult(null); setScanError(null); setService(''); setNote(''); setManualId(''); };

  const stamps = member?.stamps ?? 0;
  const freeRewards = member?.freeRewards ?? 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-cormorant font-bold text-2xl text-black">Scan Loyalty Card</h1>
        <p className="text-gray-500 mt-1 text-sm">Scan a customer's QR code, then record a paid visit or redeem their free service.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-black/5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-lg bg-black text-gold flex items-center justify-center shrink-0"><FiCamera size={15} /></span>
              <h3 className="text-[0.98rem] font-cormorant font-semibold text-black">QR Scanner</h3>
            </div>
            {!scanning ? (
              <button onClick={startScanner} className="btn-secondary text-sm px-4 py-2"><FiCamera className="mr-2" /> Start Camera</button>
            ) : (
              <button onClick={stopScanner} className="btn-secondary text-sm px-4 py-2 text-red-600 border-red-200 hover:bg-red-50"><FiX className="mr-2" /> Stop</button>
            )}
          </div>

          <div className="relative h-[280px] bg-gray-950 flex items-center justify-center">
            <video ref={videoRef} className={`w-full h-full object-cover ${scanning ? '' : 'hidden'}`} playsInline muted />
            <canvas ref={canvasRef} className="hidden" />
            {scanning && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-52 h-52 border-2 border-gold/60 rounded-xl relative">
                  <div className="absolute -top-1 -left-1 w-5 h-5 border-t-2 border-l-2 border-gold" />
                  <div className="absolute -top-1 -right-1 w-5 h-5 border-t-2 border-r-2 border-gold" />
                  <div className="absolute -bottom-1 -left-1 w-5 h-5 border-b-2 border-l-2 border-gold" />
                  <div className="absolute -bottom-1 -right-1 w-5 h-5 border-b-2 border-r-2 border-gold" />
                </div>
              </div>
            )}
            {!scanning && !scanError && (
              <div className="text-center text-gray-400 px-6">
                <FiCamera className="w-12 h-12 mx-auto mb-3 text-gray-500" />
                <p className="text-sm">Point the camera at the customer's QR code</p>
                <p className="text-xs text-gray-500 mt-1">Or use manual lookup</p>
              </div>
            )}
            {scanError && !scanning && (
              <div className="text-center text-red-400 px-6">
                <FiAlertCircle className="w-10 h-10 mx-auto mb-2" />
                <p className="text-sm">{scanError}</p>
              </div>
            )}
          </div>
        </div>

        <div className="glass-card rounded-xl p-5">
          <h3 className="font-cormorant font-semibold text-xl text-black mb-1">Manual Lookup</h3>
          <p className="text-sm text-gray-500 mb-4">Enter the membership ID if the camera can't scan.</p>
          <label className="block text-sm font-medium text-gray-700 mb-1">Membership ID</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={manualId}
              onChange={(e) => setManualId(e.target.value.toUpperCase())}
              onKeyDown={(e) => e.key === 'Enter' && manualId.trim() && lookup({ membershipId: manualId.trim() })}
              placeholder="EBR-0001"
              className="glass-input flex-1 px-4 py-2.5 rounded-lg text-black placeholder:text-gray-400 focus:border-gold/50 uppercase"
            />
            <button onClick={() => manualId.trim() && lookup({ membershipId: manualId.trim() })} disabled={lookingUp || !manualId.trim()} className="btn-primary px-5 disabled:opacity-50">
              {lookingUp ? <FiLoader className="animate-spin" /> : <FiSearch />}
            </button>
          </div>
        </div>
      </div>

      {member && (
        <div className="glass-card rounded-xl overflow-hidden animate-fade-in-up">
          <div className="px-4 py-3 border-b border-black/5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-lg bg-black text-gold flex items-center justify-center shrink-0"><FiUser size={15} /></span>
              <div>
                <h3 className="text-[0.98rem] font-cormorant font-semibold text-black leading-tight">{member.fullName || `${member.firstName} ${member.lastName}`}</h3>
                <p className="text-[0.62rem] text-gray-400">{member.membershipId} · {member.phone}</p>
              </div>
            </div>
            <button onClick={reset} className="text-gray-400 hover:text-black bg-transparent border-none cursor-pointer"><FiX size={18} /></button>
          </div>

          <div className="p-5">
            {member.membershipStatus !== 'active' && (
              <div className="mb-4 px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-sm flex items-center gap-2">
                <FiAlertCircle size={15} /> This membership is {member.membershipStatus}. Visits cannot be recorded.
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
              <div className="rounded-lg border border-black/5 p-3 text-center">
                <p className="text-[0.55rem] uppercase tracking-[1.5px] text-gray-400">Stamps</p>
                <p className="font-cormorant font-bold text-2xl text-black mt-1">{stamps}<span className="text-gray-400 text-base">/3</span></p>
              </div>
              <div className="rounded-lg border border-black/5 p-3 text-center">
                <p className="text-[0.55rem] uppercase tracking-[1.5px] text-gray-400">Free Rewards</p>
                <p className="font-cormorant font-bold text-2xl text-gold mt-1">{freeRewards}</p>
              </div>
              <div className="rounded-lg border border-black/5 p-3 text-center">
                <p className="text-[0.55rem] uppercase tracking-[1.5px] text-gray-400">Total Visits</p>
                <p className="font-cormorant font-bold text-2xl text-black mt-1">{member.visitCount || 0}</p>
              </div>
              <div className="rounded-lg border border-black/5 p-3 text-center">
                <p className="text-[0.55rem] uppercase tracking-[1.5px] text-gray-400">Next reward in</p>
                <p className="font-cormorant font-bold text-2xl text-black mt-1">{freeRewards > 0 ? <span className="text-gold text-base">Ready!</span> : `${3 - stamps} visit${3 - stamps === 1 ? '' : 's'}`}</p>
              </div>
            </div>

            <div className="flex items-center gap-2 mb-5">
              {[1, 2, 3].map((i) => (
                <div key={i} className={`flex-1 h-9 rounded-lg border flex items-center justify-center ${i <= stamps ? 'bg-gold/15 border-gold/40 text-gold' : 'bg-gray-50 border-gray-200 text-gray-300'}`}>
                  {i <= stamps ? <FiCheckCircle size={16} /> : <span className="text-xs font-semibold">{i}</span>}
                </div>
              ))}
              <div className="w-px h-7 bg-gray-200 mx-1" />
              <div className={`flex-1 h-9 rounded-lg border flex items-center justify-center ${freeRewards > 0 ? 'bg-gold text-black border-gold' : 'bg-gray-50 border-gold/30 text-gold/50'}`}>
                <FiGift size={15} />
              </div>
            </div>

            {freeRewards > 0 && (
              <div className="mb-5 px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center shrink-0"><FiGift size={18} className="text-amber-700" /></div>
                  <div>
                    <p className="font-semibold text-sm text-amber-900">Free service available</p>
                    <p className="text-xs text-amber-800/80">Use this when the customer comes for their free (4th) service.</p>
                  </div>
                </div>
                <button onClick={redeem} disabled={redeeming} className="px-4 py-2 rounded-lg bg-amber-600 text-white text-[0.72rem] font-semibold uppercase tracking-[1px] hover:bg-amber-700 cursor-pointer disabled:opacity-50 border-none">
                  {redeeming ? 'Redeeming...' : 'Redeem Free Service'}
                </button>
              </div>
            )}

            {result?.rewardEarned && (
              <div className="mb-5 px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-center gap-3">
                <FiCheckCircle size={18} className="text-emerald-600 shrink-0" />
                <div>
                  <p className="font-semibold text-sm">3rd visit recorded — free service earned!</p>
                  <p className="text-xs text-emerald-800/80">The next visit can be redeemed as free.</p>
                </div>
              </div>
            )}

            <div className="border-t border-black/5 pt-4">
              <h4 className="font-semibold text-black text-sm mb-1">Record a paid visit</h4>
              <p className="text-xs text-gray-500 mb-3">Use this for normal visits. Each visit adds 1 stamp. After 3 stamps, the customer earns a free service.</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Service *</label>
                  <select value={service} onChange={(e) => setService(e.target.value)} className="glass-input w-full px-4 py-2.5 rounded-lg text-black focus:border-gold/50">
                    <option value="">Select service...</option>
                    {SERVICES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Note (optional)</label>
                  <input type="text" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Any note..." className="glass-input w-full px-4 py-2.5 rounded-lg text-black placeholder:text-gray-400 focus:border-gold/50" />
                </div>
              </div>
              <div className="mt-4 flex gap-3">
                <button onClick={confirm} disabled={confirming || !service || member.membershipStatus !== 'active'} className="btn-primary flex-1 py-3 flex items-center justify-center gap-2 disabled:opacity-50">
                  {confirming ? <><FiLoader size={16} className="animate-spin" /> Recording...</> : <><FiCheckCircle size={16} /> Record Visit (+1 stamp)</>}
                </button>
                <button onClick={reset} className="btn-secondary px-5">Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LoyaltyScanner;
