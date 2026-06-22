import { useState, useEffect, useCallback } from 'react';
import { Flag, CheckCircle, XCircle, AlertCircle, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { reportsAPI } from '../utils/api';
import EmptyState from '../components/common/EmptyState';
import toast from 'react-hot-toast';
import { formatDistanceToNow } from 'date-fns';
import './ReportsPage.css';

const REASON_LABELS = {
  copyright: 'Copyright violation', spam: 'Spam / misleading', inappropriate: 'Inappropriate content',
  wrong_category: 'Wrong category', broken_link: 'Broken file/link', duplicate: 'Duplicate', other: 'Other',
};

export default function ReportsPage() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [actioningId, setActioningId] = useState(null);

  const fetchReports = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await reportsAPI.getAll({ status: statusFilter, limit: 50 });
      setReports(data.data || []);
    } catch (e) {
      toast.error('Could not load reports.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => { fetchReports(); }, [fetchReports]);

  const handleResolve = async (id, status, removeResource = false) => {
    setActioningId(id);
    try {
      await reportsAPI.resolve(id, { status, removeResource });
      toast.success(`Report ${status}.`);
      setReports(prev => prev.filter(r => r._id !== id));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed.');
    } finally {
      setActioningId(null);
    }
  };

  return (
    <div className="reports-page">
      <div className="container">
        <div className="page-header">
          <div className="page-title-wrap">
            <div className="page-icon" style={{ background: 'linear-gradient(135deg, var(--danger), #f87171)' }}><Flag size={22} /></div>
            <div>
              <h1 className="page-title">Reported Resources</h1>
              <p className="page-subtitle">Review and act on resources flagged by students.</p>
            </div>
          </div>
        </div>

        <div className="notif-filter-tabs">
          {['pending', 'reviewed', 'actioned', 'dismissed', 'all'].map(s => (
            <button key={s} className={statusFilter === s ? 'active' : ''} onClick={() => setStatusFilter(s)}>
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>

        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[...Array(4)].map((_, i) => <div key={i} className="skeleton" style={{ height: 120 }} />)}
          </div>
        ) : reports.length > 0 ? (
          <div className="reports-list">
            {reports.map(r => (
              <div key={r._id} className="report-card card">
                <div className="report-header">
                  <span className="badge badge-warning">{REASON_LABELS[r.reason] || r.reason}</span>
                  <span className="report-time">{formatDistanceToNow(new Date(r.createdAt), { addSuffix: true })}</span>
                </div>

                <div className="report-body">
                  {r.resource ? (
                    <Link to={`/resources/${r.resource._id}`} className="report-resource-link">
                      {r.resource.title} <ExternalLink size={12} />
                    </Link>
                  ) : (
                    <span className="report-resource-deleted"><AlertCircle size={13} /> Resource no longer exists</span>
                  )}
                  {r.details && <p className="report-details">&quot;{r.details}&quot;</p>}
                  <p className="report-meta">Reported by {r.reportedBy?.name} ({r.reportedBy?.email})</p>
                </div>

                {statusFilter === 'pending' && (
                  <div className="report-actions">
                    <button className="btn btn-secondary btn-sm" disabled={actioningId === r._id} onClick={() => handleResolve(r._id, 'dismissed')}>
                      <CheckCircle size={14} /> Dismiss (no issue)
                    </button>
                    <button className="btn btn-danger btn-sm" disabled={actioningId === r._id} onClick={() => handleResolve(r._id, 'actioned', true)}>
                      <XCircle size={14} /> Remove Resource
                    </button>
                  </div>
                )}
                {statusFilter !== 'pending' && r.reviewedBy && (
                  <p className="report-resolved-note">
                    Resolved by {r.reviewedBy.name} · {r.status}
                  </p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <EmptyState icon={Flag} title="No reports here" description={`There are no ${statusFilter === 'all' ? '' : statusFilter} reports right now.`} />
        )}
      </div>
    </div>
  );
}
