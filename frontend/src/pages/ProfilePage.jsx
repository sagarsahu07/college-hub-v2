import { useState, useRef } from 'react';
import { User, Camera, Save, Lock, Loader, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authAPI, usersAPI } from '../utils/api';
import toast from 'react-hot-toast';
import './ProfilePage.css';

const BRANCHES = ['CSE', 'ECE', 'ME', 'Civil', 'EEE', 'IT', 'MBA', 'MCA', 'Other'];

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const fileInputRef = useRef(null);

  const [form, setForm] = useState({
    name: user?.name || '', branch: user?.branch || '', semester: user?.semester || '',
  });
  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [showPwd, setShowPwd] = useState({ current: false, new: false, confirm: false });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const { data } = await authAPI.updateProfile(form);
      updateUser(data.user);
      toast.success('Profile updated!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (pwdForm.newPassword.length < 6) { toast.error('New password must be at least 6 characters.'); return; }
    if (pwdForm.newPassword !== pwdForm.confirmPassword) { toast.error('Passwords do not match.'); return; }

    setSavingPwd(true);
    try {
      await authAPI.changePassword({ currentPassword: pwdForm.currentPassword, newPassword: pwdForm.newPassword });
      toast.success('Password changed successfully!');
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not change password.');
    } finally {
      setSavingPwd(false);
    }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { toast.error('Avatar must be under 5MB.'); return; }

    setUploadingAvatar(true);
    try {
      const fd = new FormData();
      fd.append('avatar', file);
      const { data } = await usersAPI.uploadAvatar(fd);
      updateUser({ ...user, avatar: data.avatarUrl });
      toast.success('Avatar updated!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Avatar upload failed.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const togglePwd = (key) => setShowPwd(s => ({ ...s, [key]: !s[key] }));

  return (
    <div className="profile-page">
      <div className="container" style={{ maxWidth: 640 }}>
        <div className="page-header">
          <div className="page-title-wrap">
            <div className="page-icon"><User size={22} /></div>
            <div>
              <h1 className="page-title">My Profile</h1>
              <p className="page-subtitle">Manage your account details and security.</p>
            </div>
          </div>
        </div>

        {/* Avatar */}
        <div className="card profile-avatar-card">
          <div className="avatar-upload-wrap">
            <div className="avatar-big">
              {user?.avatar ? <img src={user.avatar} alt={user.name} /> : user?.name?.[0]?.toUpperCase()}
            </div>
            <button
              type="button" className="avatar-camera-btn"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingAvatar}
            >
              <Camera size={14} />
            </button>
            <input ref={fileInputRef} type="file" accept="image/*" hidden onChange={handleAvatarChange} />
          </div>
          <div>
            <h3>{user?.name}</h3>
            <p className="profile-email">{user?.email}</p>
            <span className={`badge badge-${user?.role === 'admin' ? 'danger' : user?.role === 'faculty' ? 'success' : 'primary'}`} style={{ marginTop: 6, display: 'inline-block' }}>
              {user?.role}
            </span>
          </div>
        </div>

        {/* Profile form */}
        <form onSubmit={handleProfileSubmit} className="card profile-form">
          <h3 className="profile-section-title">Account Details</h3>

          <div className="form-group">
            <label className="form-label">Full Name</label>
            <input type="text" className="form-input" value={form.name}
              onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} required />
          </div>

          <div className="form-group">
            <label className="form-label">Email</label>
            <input type="email" className="form-input" value={user?.email} disabled style={{ opacity: 0.6, cursor: 'not-allowed' }} />
            <p className="form-hint">Email cannot be changed.</p>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Branch</label>
              <select className="form-select" value={form.branch} onChange={(e) => setForm(f => ({ ...f, branch: e.target.value }))}>
                <option value="">Select branch</option>
                {BRANCHES.map(b => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>
            {user?.role === 'student' && (
              <div className="form-group">
                <label className="form-label">Semester</label>
                <select className="form-select" value={form.semester} onChange={(e) => setForm(f => ({ ...f, semester: e.target.value }))}>
                  <option value="">Select semester</option>
                  {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Semester {s}</option>)}
                </select>
              </div>
            )}
          </div>

          <button type="submit" className="btn btn-primary" disabled={savingProfile}>
            {savingProfile ? <><Loader size={15} className="spin" /> Saving…</> : <><Save size={15} /> Save Changes</>}
          </button>
        </form>

        {/* Password form */}
        <form onSubmit={handlePasswordSubmit} className="card profile-form">
          <h3 className="profile-section-title"><Lock size={15} /> Change Password</h3>

          <div className="form-group">
            <label className="form-label">Current Password</label>
            <div className="pwd-wrap">
              <input
                type={showPwd.current ? 'text' : 'password'} className="form-input"
                value={pwdForm.currentPassword}
                onChange={(e) => setPwdForm(f => ({ ...f, currentPassword: e.target.value }))}
                required
              />
              <button type="button" className="pwd-toggle" onClick={() => togglePwd('current')}>
                {showPwd.current ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">New Password</label>
              <div className="pwd-wrap">
                <input
                  type={showPwd.new ? 'text' : 'password'} className="form-input"
                  value={pwdForm.newPassword}
                  onChange={(e) => setPwdForm(f => ({ ...f, newPassword: e.target.value }))}
                  required minLength={6}
                />
                <button type="button" className="pwd-toggle" onClick={() => togglePwd('new')}>
                  {showPwd.new ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Confirm New Password</label>
              <div className="pwd-wrap">
                <input
                  type={showPwd.confirm ? 'text' : 'password'} className="form-input"
                  value={pwdForm.confirmPassword}
                  onChange={(e) => setPwdForm(f => ({ ...f, confirmPassword: e.target.value }))}
                  required minLength={6}
                />
                <button type="button" className="pwd-toggle" onClick={() => togglePwd('confirm')}>
                  {showPwd.confirm ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
          </div>

          <button type="submit" className="btn btn-primary" disabled={savingPwd}>
            {savingPwd ? <><Loader size={15} className="spin" /> Updating…</> : <><Lock size={15} /> Change Password</>}
          </button>
        </form>
      </div>
    </div>
  );
}
