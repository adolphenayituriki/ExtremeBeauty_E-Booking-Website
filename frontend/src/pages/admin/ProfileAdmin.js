import React, { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { FiUser, FiMail, FiShield, FiClock, FiSave, FiLoader, FiLogIn } from 'react-icons/fi';
import { adminFetch, getAdmin, setAuth, getToken } from '../../utils/adminApi';
import { useAuth } from '../../context/AdminAuthContext';
import { PageHeader, Spinner, btn } from './adminUi';

const fmt = (d) => (d ? new Date(d).toLocaleString('en-US', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—');

const ProfileAdmin = () => {
  const { setAdmin } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: '', email: '' });

  useEffect(() => {
    (async () => {
      try {
        const data = await adminFetch('/api/admin/me');
        const p = data?.admin || data;
        setProfile(p);
        setForm({ name: p?.name || '', email: p?.email || '' });
      } catch (e) { toast.error(e.message || 'Could not load profile'); }
      finally { setLoading(false); }
    })();
  }, []);

  const save = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) return toast.error('Name and email are required');
    setSaving(true);
    try {
      const res = await adminFetch('/api/admin/me', { method: 'PUT', body: JSON.stringify({ name: form.name.trim(), email: form.email.trim() }) });
      const updated = res?.data || res?.admin || res;
      setProfile((p) => ({ ...(p || {}), ...updated }));
      const token = updated?.token || getToken();
      const current = getAdmin() || {};
      const nextAdmin = { ...current, name: updated?.name || form.name.trim(), email: updated?.email || form.email.trim(), role: updated?.role || current.role, _id: updated?._id || current._id };
      setAuth(token, nextAdmin);
      setAdmin(nextAdmin);
      toast.success('Profile updated');
    } catch (e) { toast.error(e.message || 'Could not update profile'); }
    finally { setSaving(false); }
  };

  if (loading) return <Spinner />;
  const role = profile?.role === 'superadmin' ? 'Owner' : 'Staff';

  return (
    <div>
      <PageHeader title="My Profile" subtitle="Manage your account details and see your sign-in info." />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-1 bg-white rounded-2xl border border-black/[0.06] p-5">
          <div className="flex items-center gap-4 mb-5">
            <div className="w-14 h-14 rounded-full bg-gradient-to-b from-[#d4b896] to-[#a68560] text-[#111111] flex items-center justify-center font-bold text-xl shrink-0">{(profile?.name || 'A').charAt(0).toUpperCase()}</div>
            <div className="min-w-0">
              <p className="m-0 text-base font-semibold text-[#111111] truncate">{profile?.name || 'Admin'}</p>
              <p className="m-0 text-sm text-gray-500 truncate">{profile?.email}</p>
            </div>
          </div>
          <div className="space-y-3 text-sm">
            <div className="flex items-center gap-3 text-gray-700"><span className="w-8 h-8 rounded-lg bg-[#f6f3ef] flex items-center justify-center text-[#8a6628]"><FiShield size={15} /></span><div><p className="m-0 text-[0.65rem] uppercase tracking-wider text-gray-400 font-semibold">Role</p><p className="m-0 font-medium">{role}</p></div></div>
            <div className="flex items-center gap-3 text-gray-700"><span className="w-8 h-8 rounded-lg bg-[#f6f3ef] flex items-center justify-center text-[#8a6628]"><FiLogIn size={15} /></span><div><p className="m-0 text-[0.65rem] uppercase tracking-wider text-gray-400 font-semibold">Last sign-in</p><p className="m-0 font-medium">{fmt(profile?.lastLogin)}</p></div></div>
            <div className="flex items-center gap-3 text-gray-700"><span className="w-8 h-8 rounded-lg bg-[#f6f3ef] flex items-center justify-center text-[#8a6628]"><FiClock size={15} /></span><div><p className="m-0 text-[0.65rem] uppercase tracking-wider text-gray-400 font-semibold">Account created</p><p className="m-0 font-medium">{fmt(profile?.createdAt)}</p></div></div>
          </div>
        </div>
        <form onSubmit={save} className="lg:col-span-2 bg-white rounded-2xl border border-black/[0.06] p-5">
          <h2 className="m-0 text-base font-semibold text-[#111111]">Account details</h2>
          <p className="mt-1 mb-5 text-sm text-gray-500">Update your name or email used to sign in.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="block text-sm font-medium text-gray-700 mb-1">Name</span>
              <div className="relative"><FiUser className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} /><input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 text-sm text-black focus:outline-none focus:border-[#b8956a]" placeholder="Your name" /></div>
            </label>
            <label className="block">
              <span className="block text-sm font-medium text-gray-700 mb-1">Email</span>
              <div className="relative"><FiMail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} /><input type="email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 text-sm text-black focus:outline-none focus:border-[#b8956a]" placeholder="you@example.com" /></div>
            </label>
          </div>
          <p className="mt-4 mb-0 text-xs text-gray-500">For password changes, use the “Password” button in the sidebar (OTP verification).</p>
          <div className="mt-5 flex justify-end">
            <button type="submit" disabled={saving} className={btn.primary}>{saving ? <FiLoader size={15} className="animate-spin" /> : <FiSave size={15} />} Save changes</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProfileAdmin;
