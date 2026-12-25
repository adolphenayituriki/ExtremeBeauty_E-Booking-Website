import React, { useState, useEffect, useRef } from 'react';
import { NavLink, Outlet, useNavigate, useLocation, Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
  FiGrid, FiCalendar, FiInbox, FiLayers, FiFileText, FiLogOut, FiUsers,
  FiMenu, FiX, FiExternalLink, FiBell, FiCheckCircle, FiArrowRight, FiClock, FiLock, FiLoader,
  FiAward, FiCamera, FiShield, FiStar, FiHeart,
} from 'react-icons/fi';
import { useAuth } from '../../context/AdminAuthContext';
import { adminFetch } from '../../utils/adminApi';
import { SITE_URL } from '../../utils/apiConfig';
import { SeoNoindex } from '../../utils/Seo';
import { BrandMark, btn } from './adminUi';

const SEEN_KEY = 'eb_admin_last_seen';

const fmtTime = (d) => {
  if (!d) return '';
  const date = new Date(d);
  const now = new Date();
  const diffMs = now - date;
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
};

// Menu, grouped by what staff are doing. `badge` picks a live count (new bookings / new messages).
// Notification kinds sent by /api/admin/notifications
const NOTIF_KIND = {
  booking: { to: '/admin/bookings', label: 'New booking', Icon: FiCalendar },
  message: { to: '/admin/contacts', label: 'New message', Icon: FiInbox },
  premium: { to: '/admin/membership', label: 'Membership application', Icon: FiStar },
  feedback: { to: '/admin/feedback', label: 'Review or suggestion', Icon: FiHeart },
};

const NAV_GROUPS = [
  { title: 'Studio', items: [
    { to: '/admin', label: 'Dashboard', icon: <FiGrid size={17} />, end: true },
    { to: '/admin/bookings', label: 'Bookings', icon: <FiCalendar size={17} />, badge: 'booking' },
    { to: '/admin/contacts', label: 'Messages', icon: <FiInbox size={17} />, badge: 'message' },
    { to: '/admin/feedback', label: 'Reviews & Ideas', icon: <FiHeart size={17} />, badge: 'feedback' },
  ] },
  { title: 'Loyalty', items: [
    { to: '/admin/loyalty', label: 'Overview', icon: <FiAward size={17} />, end: true },
    { to: '/admin/loyalty/members', label: 'Members', icon: <FiUsers size={17} /> },
    { to: '/admin/loyalty/scan', label: 'Scan Card', icon: <FiCamera size={17} /> },
  ] },
  { title: 'Membership', items: [
    { to: '/admin/membership', label: 'Lash Membership', icon: <FiStar size={17} />, badge: 'premium' },
  ] },
  { title: 'Website', items: [
    { to: '/admin/services', label: 'Services & Prices', icon: <FiLayers size={17} /> },
    { to: '/admin/content', label: 'Site Content', icon: <FiFileText size={17} /> },
  ] },
];
const OWNER_GROUP = { title: 'Settings', items: [{ to: '/admin/admins', label: 'Team', icon: <FiShield size={17} /> }] };

const AdminLayout = () => {
  const { admin, logout } = useAuth();
  const isOwner = admin?.role === 'superadmin';
  const groups = isOwner ? [...NAV_GROUPS, OWNER_GROUP] : NAV_GROUPS;
  const NAV = groups.flatMap((g) => g.items.map((item) => ({ ...item, group: g.title })));
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifs, setNotifs] = useState([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef(null);
  const [showPw, setShowPw] = useState(false);
  const [pwStep, setPwStep] = useState(1);
  const [pwCurrent, setPwCurrent] = useState('');
  const [pwOtp, setPwOtp] = useState('');
  const [pwNew, setPwNew] = useState('');
  const [pwLoading, setPwLoading] = useState(false);

  const lastSeen = () => { const v = localStorage.getItem(SEEN_KEY); return v ? new Date(parseInt(v, 10)) : new Date(0); };
  const unread = notifs.filter((n) => new Date(n.createdAt) > lastSeen());
  const unreadCount = unread.length;
  const badgeCount = (kind) => unread.filter((n) => n.kind === kind).length;

  const loadNotifications = async () => {
    try { const data = await adminFetch('/api/admin/notifications'); setNotifs(data.recent || []); } catch { /* ignore */ }
  };

  useEffect(() => { loadNotifications(); const id = setInterval(loadNotifications, 30000); return () => clearInterval(id); }, []);
  useEffect(() => { const onClick = (e) => { if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false); }; document.addEventListener('mousedown', onClick); return () => document.removeEventListener('mousedown', onClick); }, []);

  const markAllRead = () => { localStorage.setItem(SEEN_KEY, String(Date.now())); setNotifOpen(false); };
  const handleLogout = () => { logout(); toast.info('Logged out'); navigate('/admin/login'); };

  const requestPasswordOtp = async () => {
    if (!pwCurrent.trim()) { toast.error('Enter your current password'); return; }
    setPwLoading(true);
    try {
      await adminFetch('/api/admin/change-password/request', { method: 'POST', body: JSON.stringify({ currentPassword: pwCurrent }) });
      toast.success('Verification code sent to your email');
      setPwStep(2);
    } catch (error) { toast.error(error.message); } finally { setPwLoading(false); }
  };

  const confirmPasswordChange = async () => {
    if (!pwOtp.trim() || !pwNew.trim()) { toast.error('Enter the code and your new password'); return; }
    if (pwNew.length < 6) { toast.error('New password must be at least 6 characters'); return; }
    setPwLoading(true);
    try {
      const res = await adminFetch('/api/admin/change-password/confirm', { method: 'POST', body: JSON.stringify({ code: pwOtp, newPassword: pwNew }) });
      if (res.token) localStorage.setItem('eb_admin_token', res.token);
      toast.success('Password changed successfully');
      setShowPw(false); setPwStep(1); setPwCurrent(''); setPwOtp(''); setPwNew('');
    } catch (error) { toast.error(error.message); } finally { setPwLoading(false); }
  };

  const openPw = () => { setShowPw(true); setPwStep(1); setPwCurrent(''); setPwOtp(''); setPwNew(''); };
  const current = NAV.find((n) => (n.end ? location.pathname === n.to : location.pathname.startsWith(n.to)));
  const onScanPage = location.pathname.startsWith('/admin/loyalty/scan');
  const hour = new Date().getHours();

  const linkClass = ({ isActive }) => `relative flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[0.85rem] font-medium transition-colors duration-200 ${isActive ? 'bg-[#d4b896]/[0.12] text-[#e3cfae]' : 'text-white/65 hover:bg-white/[0.06] hover:text-white'}`;

  return (
    <>
      <SeoNoindex />
      <div className="admin-ui min-h-screen bg-[#f6f3ef] flex">
      {sidebarOpen && <div className="fixed inset-0 bg-black/50 backdrop-blur-[2px] z-30 lg:hidden" onClick={() => setSidebarOpen(false)} />}

      <aside className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-[250px] bg-gradient-to-b from-[#1a1a1a] via-[#121212] to-[#0a0a0a] text-white flex flex-col border-r border-[#b8956a]/10 transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div className="px-5 pt-6 pb-5 shrink-0 flex items-center justify-between">
          <Link to="/admin" onClick={() => setSidebarOpen(false)} className="no-underline flex-1 flex justify-center"><BrandMark subtitle="Admin" width={168} /></Link>
          <button onClick={() => setSidebarOpen(false)} aria-label="Close menu" className="lg:hidden w-9 h-9 rounded-lg flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10 bg-transparent border-none cursor-pointer"><FiX size={20} /></button>
        </div>
        <div className="mx-5 h-px bg-gradient-to-r from-[#b8956a]/40 via-[#b8956a]/10 to-transparent shrink-0" />

        <nav className="flex-1 px-3 py-4 overflow-y-auto min-h-0 space-y-5" aria-label="Admin menu">
          {groups.map((g) => (
            <div key={g.title}>
              <p className="px-3.5 mb-1.5 text-[0.6rem] uppercase tracking-[2.5px] text-white/35 font-semibold">{g.title}</p>
              <div className="space-y-0.5">
                {g.items.map((item) => {
                  const count = item.badge ? badgeCount(item.badge) : 0;
                  return (
                    <NavLink key={item.to} to={item.to} end={item.end} className={linkClass} onClick={() => setSidebarOpen(false)}>
                      {({ isActive }) => (
                        <>
                          {isActive && <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full bg-[#d4b896]" />}
                          <span className={isActive ? 'text-[#d4b896]' : 'text-white/50'}>{item.icon}</span>
                          <span className="flex-1">{item.label}</span>
                          {count > 0 && <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#d4b896] text-[#111111] text-[0.65rem] font-bold flex items-center justify-center">{count > 99 ? '99+' : count}</span>}
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="p-3 shrink-0">
          <div className="rounded-2xl bg-white/[0.05] border border-white/10 p-3">
            <Link to="/admin/profile" onClick={() => setSidebarOpen(false)} className="flex items-center gap-3 rounded-xl no-underline hover:bg-white/[0.04] -mx-1 px-1 py-1 transition-colors" title="Open profile">
              <div className="w-10 h-10 rounded-full bg-gradient-to-b from-[#d4b896] to-[#a68560] text-[#111111] flex items-center justify-center font-bold text-sm shrink-0">{(admin?.name || 'A').charAt(0).toUpperCase()}</div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold truncate m-0 text-white">{admin?.name || 'Admin'}</p>
                <p className="text-[0.65rem] text-[#d4b896]/80 m-0">{isOwner ? 'Owner' : 'Staff'} · Profile</p>
              </div>
            </Link>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button onClick={openPw} className="flex items-center justify-center gap-1.5 py-2 rounded-lg text-[0.72rem] font-semibold text-white/80 hover:text-[#111111] hover:bg-[#d4b896] border border-white/10 bg-transparent cursor-pointer transition-colors"><FiLock size={13} /> Password</button>
              <button onClick={handleLogout} className="flex items-center justify-center gap-1.5 py-2 rounded-lg text-[0.72rem] font-semibold text-white/80 hover:text-white hover:bg-white/10 border border-white/10 bg-transparent cursor-pointer transition-colors"><FiLogOut size={13} /> Log out</button>
            </div>
          </div>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 bg-[#f6f3ef]/85 backdrop-blur-md border-b border-black/[0.06]">
          <div className="flex items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 h-16">
            <div className="flex items-center gap-3 min-w-0">
              <button onClick={() => setSidebarOpen(true)} aria-label="Open menu" className="lg:hidden w-10 h-10 rounded-xl flex items-center justify-center text-[#111111] bg-white border border-black/10 cursor-pointer shrink-0"><FiMenu size={19} /></button>
              <div className="min-w-0">
                <p className="text-[0.62rem] tracking-[2.5px] uppercase text-[#7a5d3b] font-semibold m-0 truncate">
                  {current && current.to !== '/admin' ? `${current.group} \u203A ${current.label}` : `Good ${hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'}`}
                </p>
                <p className="text-[0.95rem] font-semibold text-[#111111] m-0 truncate">
                  {current && current.to !== '/admin' ? current.label : (admin?.name ? admin.name.split(' ')[0] : 'Welcome')}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {!onScanPage && (
                <Link to="/admin/loyalty/scan" className={`${btn.primary} px-3 sm:px-4 py-2`} title="Scan a loyalty card">
                  <FiCamera size={15} /><span className="hidden sm:inline">Scan card</span>
                </Link>
              )}
              <div className="relative" ref={notifRef}>
                <button onClick={() => setNotifOpen((o) => !o)} className="relative inline-flex items-center justify-center w-10 h-10 rounded-xl text-[#111111] hover:bg-[#f3ece2] border border-black/10 bg-white cursor-pointer transition-colors" aria-label="Notifications">
                  <FiBell size={17} />
                  {unreadCount > 0 && <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#b8956a] text-[#111111] text-[0.6rem] font-bold ring-2 ring-[#f6f3ef] flex items-center justify-center">{unreadCount > 99 ? '99+' : unreadCount}</span>}
                </button>
                {notifOpen && (
                  <div className="fixed md:absolute left-2 right-2 top-[4.25rem] md:left-auto md:right-0 md:top-11 z-50 w-auto md:w-[360px] max-h-[min(70vh,calc(100vh-5.5rem))] bg-white rounded-2xl shadow-2xl ring-1 ring-black/5 overflow-hidden text-black animate-fade-in-up flex flex-col">
                    <div className="px-5 py-4 border-b border-black/5 flex items-center justify-between">
                      <div>
                        <p className="text-[1.05rem] font-cormorant font-semibold text-black leading-tight">Notifications</p>
                        <p className="text-[0.62rem] text-gray-400 mt-0.5">{unreadCount > 0 ? `${unreadCount} new` : "You're all caught up"}</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {unreadCount > 0 && <button onClick={markAllRead} className="flex items-center gap-1 text-[0.62rem] font-semibold uppercase tracking-[1px] text-gold hover:underline cursor-pointer bg-transparent border-none"><FiCheckCircle size={11} /> Mark all read</button>}
                        <button onClick={() => setNotifOpen(false)} className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-400 hover:text-black hover:bg-black/5 cursor-pointer transition-all duration-150 bg-transparent border-none" aria-label="Close notifications"><FiX size={16} /></button>
                      </div>
                    </div>
                    {notifs.length === 0 ? <div className="p-12 text-center"><FiBell size={26} className="mx-auto text-gray-200" strokeWidth={1.5} /><p className="text-[0.8rem] text-gray-400 mt-3">No new activity yet.</p></div> : (
                      <div className="flex-1 min-h-0 overflow-y-auto py-1.5">
                        {notifs.slice(0, 12).map((n) => {
                          const isNew = new Date(n.createdAt) > lastSeen();
                          const base = NOTIF_KIND[n.kind]?.to || '/admin/contacts';
                          const to = n.kind === 'booking' && n.id ? `${base}?open=${n.id}` : base;
                          return (
                            <Link key={`${n.kind}-${n.id}`} to={to} onClick={() => setNotifOpen(false)} className={`group relative flex items-start gap-3.5 px-5 py-3 transition-all duration-150 cursor-pointer ${isNew ? '' : 'opacity-60 hover:opacity-100'}`}>
                              {isNew && <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-6 rounded-r bg-gold" />}
                              {React.createElement(NOTIF_KIND[n.kind]?.Icon || FiInbox, { size: 17, className: 'text-black group-hover:text-gold mt-0.5 shrink-0', strokeWidth: 1.5 })}
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between gap-2"><p className="text-[0.8rem] font-medium text-black truncate leading-tight">{n.title}</p>{isNew && <span className="w-1.5 h-1.5 rounded-full bg-gold shrink-0" />}</div>
                                <p className="text-[0.68rem] text-gray-500 truncate mt-1">{NOTIF_KIND[n.kind]?.label || 'New message'}{n.subtitle ? ` · ${n.subtitle}` : ''}</p>
                                <p className="text-[0.62rem] text-gray-400 mt-0.5 flex items-center gap-1"><FiClock size={10} /> {fmtTime(n.createdAt)}</p>
                              </div>
                              <FiArrowRight size={13} className="text-gray-300 group-hover:text-gold mt-1.5 shrink-0 transition-colors duration-150" />
                            </Link>
                          );
                        })}
                      </div>
                    )}
                    <Link to="/admin" onClick={() => setNotifOpen(false)} className="block text-center py-3 text-[0.64rem] font-semibold uppercase tracking-[1.5px] text-gray-500 hover:text-gold bg-black/[0.02] border-t border-black/5 cursor-pointer transition-colors duration-200">View Dashboard</Link>
                  </div>
                )}
              </div>
              <a href={`${SITE_URL}/`} target="_blank" rel="noreferrer" title="Open the website" className="hidden sm:inline-flex items-center justify-center w-10 h-10 rounded-xl text-[#111111] hover:bg-[#f3ece2] border border-black/10 bg-white transition-colors"><FiExternalLink size={16} /></a>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-7"><div className="max-w-[1400px] mx-auto"><Outlet /></div></main>
      </div>

      {showPw && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowPw(false)} />
          <div className="relative w-full sm:max-w-[400px] bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden animate-fade-in-up">
            <div className="bg-gradient-to-br from-[#111111] to-[#2b2b2b] text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5"><span className="w-9 h-9 rounded-lg bg-[#d4b896] text-[#111111] flex items-center justify-center"><FiLock size={16} /></span><h3 className="text-xl font-cormorant font-semibold text-white m-0">Change password</h3></div>
              <button onClick={() => setShowPw(false)} className="text-gray-400 hover:text-white bg-transparent border-none cursor-pointer" aria-label="Close"><FiX size={19} /></button>
            </div>
            <div className="px-5 py-4">
              {pwStep === 1 ? (
                <div className="space-y-3.5">
                  <p className="text-[0.78rem] text-gray-500">Enter your current password to receive a verification code.</p>
                  <div>
                    <label className="text-[0.6rem] uppercase tracking-[1.5px] text-gray-400 mb-1 block font-medium">Current Password</label>
                    <input type="password" value={pwCurrent} onChange={(e) => setPwCurrent(e.target.value)} placeholder="Enter current password" className="w-full px-3 py-2.5 glass-input border border-black/10 text-[0.82rem] text-black outline-none rounded-lg placeholder:text-gray-400 focus:border-gold/50" />
                  </div>
                  <button onClick={requestPasswordOtp} disabled={pwLoading} className={`${btn.primary} w-full`}>
                    {pwLoading ? <><FiLoader size={14} className="animate-spin" /> Sending...</> : <>Send Verification Code <FiArrowRight size={13} /></>}
                  </button>
                </div>
              ) : (
                <div className="space-y-3.5">
                  <p className="text-[0.78rem] text-gray-500">Enter the 6-digit code sent to your email and your new password.</p>
                  <div>
                    <label className="text-[0.6rem] uppercase tracking-[1.5px] text-gray-400 mb-1 block font-medium">Verification Code</label>
                    <input type="text" value={pwOtp} onChange={(e) => setPwOtp(e.target.value)} placeholder="000000" maxLength={6} className="w-full px-3 py-2.5 glass-input border border-black/10 text-[0.82rem] text-black outline-none rounded-lg placeholder:text-gray-400 focus:border-gold/50 text-center tracking-[6px] font-mono" />
                  </div>
                  <div>
                    <label className="text-[0.6rem] uppercase tracking-[1.5px] text-gray-400 mb-1 block font-medium">New Password</label>
                    <input type="password" value={pwNew} onChange={(e) => setPwNew(e.target.value)} placeholder="Min. 6 characters" className="w-full px-3 py-2.5 glass-input border border-black/10 text-[0.82rem] text-black outline-none rounded-lg placeholder:text-gray-400 focus:border-gold/50" />
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => setPwStep(1)} className={`${btn.ghost} flex-1`}>Back</button>
                    <button onClick={confirmPasswordChange} disabled={pwLoading} className={`${btn.primary} flex-1`}>
                      {pwLoading ? <><FiLoader size={14} className="animate-spin" /> Saving...</> : <>Change Password <FiCheckCircle size={13} /></>}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
    </>
  );
};

export default AdminLayout;
