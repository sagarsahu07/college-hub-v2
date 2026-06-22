import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText, Download, Bookmark, Heart, Bell, Clock,
  CheckCircle, XCircle, AlertCircle, TrendingUp, Plus,
} from 'lucide-react';
import { usersAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import PageLoader from '../components/common/PageLoader';
import { formatDistanceToNow } from 'date-fns';
import './DashboardPage.css';

const STATUS_CONFIG = {
  approved: { icon: CheckCircle, color: 'success', label: 'Approved' },
  pending:  { icon: Clock,       color: 'warning', label: 'Pending' },
  rejected: { icon: XCircle,     color: 'danger',  label: 'Rejected' },
};

export default function DashboardPage() {
  const { user, isFaculty, isStudent } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchDashboard = useCallback(async () => {
    try {
      const { data: res } = await usersAPI.getDashboard();
      setData(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchDashboard(); }, [fetchDashboard]);

  if (loading) return <PageLoader label="Loading your dashboard…" />;

  const stats = data?.stats || {};

  const statCards = isStudent ? [
    { icon: Download,  label: 'Downloads Made', value: stats.downloadCount || 0, color: 'primary' },
    { icon: Bookmark,  label: 'Bookmarks',      value: stats.bookmarkCount || 0, color: 'accent' },
  ] : [
    { icon: FileText,  label: 'Total Uploads',  value: stats.uploadCount || 0,  color: 'primary' },
    { icon: CheckCircle, label: 'Approved',     value: stats.approvedCount || 0, color: 'secondary' },
    { icon: Clock,     label: 'Pending Review', value: stats.pendingCount || 0,  color: 'accent' },
    { icon: Download,  label: 'Downloads Made', value: stats.downloadCount || 0, color: 'primary' },
    { icon: Bookmark,  label: 'Bookmarks',      value: stats.bookmarkCount || 0, color: 'accent' },
    { icon: Heart,     label: 'Likes Received', value: stats.totalLikesReceived || 0, color: 'danger' },
  ];

  return (
    <div className="dashboard-page">
      <div className="container">
        {/* Welcome header */}
        <div className="dash-welcome">
          <div>
            <h1 className="dash-greeting">Welcome back, {user?.name?.split(' ')[0]} 👋</h1>
            <p className="dash-sub">
              {isFaculty ? "Here's an overview of your contributions and pending reviews." : "Here's what's happening with your account."}
            </p>
          </div>
          {!isStudent && (
            <Link to="/upload" className="btn btn-primary">
              <Plus size={16} /> Upload Resource
            </Link>
          )}
        </div>

        {/* Stats grid */}
        <div className="dash-stats-grid">
          {statCards.map(({ icon: Icon, label, value, color }) => (
            <div key={label} className="dash-stat-card card">
              <div className={`dash-stat-icon icon-${color}`}><Icon size={20} /></div>
              <div>
                <p className="dash-stat-value">{value}</p>
                <p className="dash-stat-label">{label}</p>
              </div>
            </div>
          ))}
        </div>

        <div className={isStudent ? 'dash-grid-2 dash-grid-single' : 'dash-grid-2'}>
          {/* Recent uploads — faculty/admin only, since students can't upload */}
          {!isStudent && (
            <div className="card dash-panel">
              <div className="dash-panel-header">
                <h3>Recent Uploads</h3>
                <Link to="/dashboard/uploads" className="dash-panel-link">View all</Link>
              </div>
              {data?.recentUploads?.length > 0 ? (
                <div className="dash-list">
                  {data.recentUploads.map(r => {
                    const cfg = STATUS_CONFIG[r.status] || STATUS_CONFIG.pending;
                    const StatusIcon = cfg.icon;
                    return (
                      <Link key={r._id} to={`/resources/${r._id}`} className="dash-list-item">
                        <FileText size={16} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                        <div className="dash-list-content">
                          <p className="dash-list-title">{r.title}</p>
                          <span className="dash-list-meta">{r.subject?.name} · {formatDistanceToNow(new Date(r.createdAt), { addSuffix: true })}</span>
                        </div>
                        <span className={`badge badge-${cfg.color}`}><StatusIcon size={11} /> {cfg.label}</span>
                      </Link>
                    );
                  })}
                </div>
              ) : (
                <div className="dash-empty">
                  <AlertCircle size={28} style={{ opacity: .4 }} />
                  <p>No uploads yet. Share your first resource!</p>
                </div>
              )}
            </div>
          )}

          {/* Recent downloads */}
          <div className="card dash-panel">
            <div className="dash-panel-header">
              <h3>Recent Downloads</h3>
              <Link to="/dashboard/downloads" className="dash-panel-link">View all</Link>
            </div>
            {data?.recentDownloads?.length > 0 ? (
              <div className="dash-list">
                {data.recentDownloads.map((d, i) => (
                  <Link key={i} to={`/resources/${d.resource._id}`} className="dash-list-item">
                    <Download size={16} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                    <div className="dash-list-content">
                      <p className="dash-list-title">{d.resource.title}</p>
                      <span className="dash-list-meta">{formatDistanceToNow(new Date(d.createdAt), { addSuffix: true })}</span>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="dash-empty">
                <TrendingUp size={28} style={{ opacity: .4 }} />
                <p>You haven&apos;t downloaded anything yet.</p>
              </div>
            )}
          </div>
        </div>

        {/* Quick links */}
        <div className="dash-quick-links">
          <Link to="/bookmarks" className="dash-quick-link"><Bookmark size={16} /> My Bookmarks</Link>
          <Link to="/notifications" className="dash-quick-link"><Bell size={16} /> Notifications {stats.unreadNotifications > 0 && <span className="dash-quick-badge">{stats.unreadNotifications}</span>}</Link>
          <Link to="/profile" className="dash-quick-link">Edit Profile</Link>
          {isFaculty && <Link to="/reports" className="dash-quick-link">Review Reports</Link>}
        </div>
      </div>
    </div>
  );
}
