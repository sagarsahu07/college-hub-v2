import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { FileText, CheckCircle, Clock, XCircle, ArrowLeft } from 'lucide-react';
import { usersAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import EmptyState from '../components/common/EmptyState';
import { formatDistanceToNow } from 'date-fns';
import './MyUploadsPage.css';

const STATUS_CONFIG = {
  approved: { icon: CheckCircle, color: 'success', label: 'Approved' },
  pending:  { icon: Clock,       color: 'warning', label: 'Pending' },
  rejected: { icon: XCircle,     color: 'danger',  label: 'Rejected' },
};

export default function MyUploadsPage() {
  const { isStudent } = useAuth();
  const [uploads, setUploads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');
  const [pagination, setPagination] = useState({ total: 0, pages: 1 });
  const [page, setPage] = useState(1);

  const fetchUploads = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await usersAPI.getMyUploads({ page, limit: 15, status: status || undefined });
      setUploads(data.data || []);
      setPagination(data.pagination || { total: 0, pages: 1 });
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [page, status]);

  useEffect(() => { fetchUploads(); }, [fetchUploads]);

  return (
    <div className="my-uploads-page">
      <div className="container" style={{ maxWidth: 800 }}>
        <Link to="/dashboard" className="back-link"><ArrowLeft size={16} /> Back to dashboard</Link>

        <div className="page-header">
          <div className="page-title-wrap">
            <div className="page-icon"><FileText size={22} /></div>
            <div>
              <h1 className="page-title">My Uploads</h1>
              <p className="page-subtitle">All resources you&apos;ve shared, with their review status.</p>
            </div>
          </div>
        </div>

        <div className="notif-filter-tabs">
          {[
            { key: '', label: 'All' },
            { key: 'approved', label: 'Approved' },
            { key: 'pending', label: 'Pending' },
            { key: 'rejected', label: 'Rejected' },
          ].map(t => (
            <button key={t.key} className={status === t.key ? 'active' : ''} onClick={() => { setStatus(t.key); setPage(1); }}>
              {t.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[...Array(5)].map((_, i) => <div key={i} className="skeleton" style={{ height: 70 }} />)}
          </div>
        ) : uploads.length > 0 ? (
          <>
            <div className="upload-list">
              {uploads.map(r => {
                const cfg = STATUS_CONFIG[r.status] || STATUS_CONFIG.pending;
                const StatusIcon = cfg.icon;
                return (
                  <Link key={r._id} to={`/resources/${r._id}`} className="upload-list-item">
                    <div className="upload-list-icon"><FileText size={18} /></div>
                    <div className="upload-list-content">
                      <p className="upload-list-title">{r.title}</p>
                      <span className="upload-list-meta">
                        {r.subject?.name || r.branch} · Sem {r.semester} · {formatDistanceToNow(new Date(r.createdAt), { addSuffix: true })}
                      </span>
                      {r.status === 'rejected' && r.rejectionReason && (
                        <p className="upload-rejection-reason">Reason: {r.rejectionReason}</p>
                      )}
                    </div>
                    <span className={`badge badge-${cfg.color}`}><StatusIcon size={11} /> {cfg.label}</span>
                  </Link>
                );
              })}
            </div>

            {pagination.pages > 1 && (
              <div className="pagination">
                <button className="btn btn-outline btn-sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Prev</button>
                <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Page {page} of {pagination.pages}</span>
                <button className="btn btn-outline btn-sm" disabled={page >= pagination.pages} onClick={() => setPage(p => p + 1)}>Next</button>
              </div>
            )}
          </>
        ) : (
          <EmptyState
            icon={FileText}
            title="No uploads found"
            description={status ? `You don't have any ${status} uploads.` : "You haven't uploaded anything yet."}
            action={!isStudent && <Link to="/upload" className="btn btn-primary btn-sm">Upload a Resource</Link>}
          />
        )}
      </div>
    </div>
  );
}
