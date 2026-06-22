import { useState, useEffect, useCallback } from 'react';
import { Bell, Plus, X, Trash2 } from 'lucide-react';
import { noticesAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import EmptyState from '../components/common/EmptyState';
import toast from 'react-hot-toast';
import { formatDistanceToNow } from 'date-fns';
import './NoticesPage.css';

const CATEGORIES = ['general', 'exam', 'event', 'holiday', 'urgent', 'result'];
const BRANCHES = ['ALL', 'CSE', 'ECE', 'ME', 'Civil', 'EEE', 'IT', 'MBA', 'MCA'];

export default function NoticesPage() {
  const { canApprove } = useAuth();
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ title: '', message: '', category: 'general', priority: 'medium', targetBranch: 'ALL' });

  const fetchNotices = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await noticesAPI.getAll({ category: category || undefined, limit: 30 });
      setNotices(data.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [category]);

  useEffect(() => { fetchNotices(); }, [fetchNotices]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await noticesAPI.create(form);
      toast.success('Notice posted!');
      setShowForm(false);
      setForm({ title: '', message: '', category: 'general', priority: 'medium', targetBranch: 'ALL' });
      fetchNotices();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not post notice.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this notice?')) return;
    try {
      await noticesAPI.delete(id);
      setNotices(prev => prev.filter(n => n._id !== id));
      toast.success('Notice deleted.');
    } catch {
      toast.error('Could not delete notice.');
    }
  };

  return (
    <div className="notices-page">
      <div className="container" style={{ maxWidth: 800 }}>
        <div className="page-header">
          <div className="page-title-wrap">
            <div className="page-icon" style={{ background: 'linear-gradient(135deg, var(--danger), #f87171)' }}><Bell size={22} /></div>
            <div>
              <h1 className="page-title">Notices</h1>
              <p className="page-subtitle">Important announcements from faculty and admin.</p>
            </div>
          </div>
          {canApprove && (
            <button className="btn btn-primary btn-sm" onClick={() => setShowForm(s => !s)}>
              {showForm ? <X size={14} /> : <Plus size={14} />} {showForm ? 'Cancel' : 'Post Notice'}
            </button>
          )}
        </div>

        {showForm && (
          <form onSubmit={handleSubmit} className="card notice-form fade-in">
            <div className="form-group">
              <label className="form-label">Title *</label>
              <input type="text" className="form-input" value={form.title}
                onChange={(e) => setForm(f => ({ ...f, title: e.target.value }))} required maxLength={200} />
            </div>
            <div className="form-group">
              <label className="form-label">Message *</label>
              <textarea className="form-textarea" rows={4} value={form.message}
                onChange={(e) => setForm(f => ({ ...f, message: e.target.value }))} required maxLength={5000} />
            </div>
            <div className="form-row-3">
              <div className="form-group">
                <label className="form-label">Category</label>
                <select className="form-select" value={form.category} onChange={(e) => setForm(f => ({ ...f, category: e.target.value }))}>
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={form.priority} onChange={(e) => setForm(f => ({ ...f, priority: e.target.value }))}>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Target Branch</label>
                <select className="form-select" value={form.targetBranch} onChange={(e) => setForm(f => ({ ...f, targetBranch: e.target.value }))}>
                  {BRANCHES.map(b => <option key={b} value={b}>{b}</option>)}
                </select>
              </div>
            </div>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Posting…' : 'Post Notice'}
            </button>
          </form>
        )}

        <div className="notif-filter-tabs">
          <button className={category === '' ? 'active' : ''} onClick={() => setCategory('')}>All</button>
          {CATEGORIES.map(c => (
            <button key={c} className={category === c ? 'active' : ''} onClick={() => setCategory(c)}>
              {c.charAt(0).toUpperCase() + c.slice(1)}
            </button>
          ))}
        </div>

        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[...Array(4)].map((_, i) => <div key={i} className="skeleton" style={{ height: 90 }} />)}
          </div>
        ) : notices.length > 0 ? (
          <div className="notices-full-list">
            {notices.map(n => (
              <div key={n._id} className={`notice-item priority-${n.priority}`}>
                <div className={`notice-dot dot-${n.category}`} />
                <div className="notice-content">
                  <div className="flex-between">
                    <h4 className="notice-title">{n.title}</h4>
                    {canApprove && (
                      <button className="notice-delete-btn" onClick={() => handleDelete(n._id)}><Trash2 size={14} /></button>
                    )}
                  </div>
                  <p className="notice-msg">{n.message}</p>
                  <div className="notice-footer-row">
                    <span className="notice-time">{formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })} · by {n.postedBy?.name}</span>
                    <span className={`badge badge-${n.priority === 'high' ? 'danger' : n.priority === 'medium' ? 'warning' : 'muted'}`}>{n.category}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState icon={Bell} title="No notices yet" description="Check back later for announcements." />
        )}
      </div>
    </div>
  );
}
