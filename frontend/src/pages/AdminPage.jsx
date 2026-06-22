import { useState, useEffect, useCallback } from 'react';
import { Link, NavLink, Routes, Route, Navigate } from 'react-router-dom';
import {
  LayoutDashboard, Users, FileText, Flag, TrendingUp,
  Clock, Download as DownloadIcon, Bell, BookOpen,
} from 'lucide-react';
import { adminAPI } from '../utils/api';
import PageLoader from '../components/common/PageLoader';
import AdminUsersTab from '../components/admin/AdminUsersTab';
import AdminResourcesTab from '../components/admin/AdminResourcesTab';
import AdminPendingTab from '../components/admin/AdminPendingTab';
import AdminSubjectsTab from '../components/admin/AdminSubjectsTab';
import './AdminPage.css';

const TABS = [
  { to: '', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: 'pending', label: 'Pending Approval', icon: Clock },
  { to: 'resources', label: 'Resources', icon: FileText },
  { to: 'subjects', label: 'Subjects', icon: BookOpen },
  { to: 'users', label: 'Users', icon: Users },
];

export default function AdminPage() {
  return (
    <div className="admin-page">
      <div className="container-wide">
        <div className="page-header">
          <div className="page-title-wrap">
            <div className="page-icon" style={{ background: 'linear-gradient(135deg, #1e293b, #475569)' }}>
              <LayoutDashboard size={22} />
            </div>
            <div>
              <h1 className="page-title">Admin Panel</h1>
              <p className="page-subtitle">Platform analytics, moderation, and user management.</p>
            </div>
          </div>
          <Link to="/reports" className="btn btn-outline btn-sm"><Flag size={14} /> View Reports</Link>
        </div>

        <div className="admin-tabs">
          {TABS.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `admin-tab ${isActive ? 'active' : ''}`}>
              <Icon size={15} /> {label}
            </NavLink>
          ))}
        </div>

        <Routes>
          <Route index element={<AdminOverview />} />
          <Route path="pending" element={<AdminPendingTab />} />
          <Route path="resources" element={<AdminResourcesTab />} />
          <Route path="subjects" element={<AdminSubjectsTab />} />
          <Route path="users" element={<AdminUsersTab />} />
          <Route path="*" element={<Navigate to="" replace />} />
        </Routes>
      </div>
    </div>
  );
}

function AdminOverview() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = useCallback(async () => {
    try {
      const { data } = await adminAPI.getStats();
      setStats(data.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchStats(); }, [fetchStats]);

  if (loading) return <PageLoader label="Loading analytics…" />;
  if (!stats) return null;

  const statCards = [
    { icon: Users, label: 'Total Users', value: stats.users, color: 'primary' },
    { icon: FileText, label: 'Approved Resources', value: stats.resources, color: 'secondary' },
    { icon: Clock, label: 'Pending Approval', value: stats.pendingResources, color: 'accent' },
    { icon: DownloadIcon, label: 'Total Downloads', value: stats.totalDownloads, color: 'primary' },
    { icon: Bell, label: 'Active Notices', value: stats.notices, color: 'secondary' },
    { icon: Flag, label: 'Pending Reports', value: stats.pendingReports, color: 'danger' },
  ];

  const maxUploadTrend = Math.max(1, ...stats.uploadsTrend.map(d => d.count));
  const maxUserTrend = Math.max(1, ...stats.usersTrend.map(d => d.count));
  const maxBranchCount = Math.max(1, ...stats.resourcesByBranch.map(b => b.count));

  return (
    <div className="admin-overview fade-in">
      <div className="admin-stats-grid">
        {statCards.map(({ icon: Icon, label, value, color }) => (
          <div key={label} className="card admin-stat-card">
            <div className={`dash-stat-icon icon-${color}`}><Icon size={20} /></div>
            <div>
              <p className="dash-stat-value">{value}</p>
              <p className="dash-stat-label">{label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="admin-grid-2">
        {/* Uploads trend chart */}
        <div className="card admin-chart-card">
          <h3 className="admin-panel-title"><TrendingUp size={16} /> Uploads — Last 30 Days</h3>
          {stats.uploadsTrend.length > 0 ? (
            <div className="bar-chart">
              {stats.uploadsTrend.map(d => (
                <div key={d._id} className="bar-col" title={`${d._id}: ${d.count}`}>
                  <div className="bar" style={{ height: `${(d.count / maxUploadTrend) * 100}%` }} />
                </div>
              ))}
            </div>
          ) : <p className="admin-empty-text">No uploads in this period yet.</p>}
        </div>

        {/* New users trend */}
        <div className="card admin-chart-card">
          <h3 className="admin-panel-title"><Users size={16} /> New Users — Last 30 Days</h3>
          {stats.usersTrend.length > 0 ? (
            <div className="bar-chart">
              {stats.usersTrend.map(d => (
                <div key={d._id} className="bar-col" title={`${d._id}: ${d.count}`}>
                  <div className="bar bar-secondary" style={{ height: `${(d.count / maxUserTrend) * 100}%` }} />
                </div>
              ))}
            </div>
          ) : <p className="admin-empty-text">No new users in this period yet.</p>}
        </div>
      </div>

      <div className="admin-grid-2">
        {/* Resources by branch */}
        <div className="card">
          <h3 className="admin-panel-title">Resources by Branch</h3>
          <div className="hbar-list">
            {stats.resourcesByBranch.map(b => (
              <div key={b._id} className="hbar-row">
                <span className="hbar-label">{b._id}</span>
                <div className="hbar-track">
                  <div className="hbar-fill" style={{ width: `${(b.count / maxBranchCount) * 100}%` }} />
                </div>
                <span className="hbar-value">{b.count}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Users by role */}
        <div className="card">
          <h3 className="admin-panel-title">Users by Role</h3>
          <div className="role-breakdown">
            {stats.usersByRole.map(r => (
              <div key={r._id} className="role-pill">
                <span className={`role-dot role-${r._id}`} />
                <span className="role-name">{r._id}</span>
                <span className="role-count">{r.count}</span>
              </div>
            ))}
          </div>

          <h3 className="admin-panel-title" style={{ marginTop: 20 }}>Most Downloaded</h3>
          <div className="dash-list">
            {stats.topResources.map(r => (
              <Link key={r._id} to={`/resources/${r._id}`} className="dash-list-item">
                <FileText size={15} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                <div className="dash-list-content">
                  <p className="dash-list-title">{r.title}</p>
                  <span className="dash-list-meta">{r.subject?.name}</span>
                </div>
                <span className="badge badge-primary"><DownloadIcon size={10} /> {r.downloadCount}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
