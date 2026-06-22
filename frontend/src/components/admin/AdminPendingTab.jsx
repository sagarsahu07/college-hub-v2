import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle, XCircle, Clock } from 'lucide-react';
import { adminAPI, resourcesAPI } from '../../utils/api';
import EmptyState from '../common/EmptyState';
import toast from 'react-hot-toast';
import { formatDistanceToNow } from 'date-fns';

export default function AdminPendingTab() {
  const [pending, setPending] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actioningId, setActioningId] = useState(null);

  const fetchPending = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await adminAPI.getPending();
      setPending(data.data || []);
    } catch (e) {
      toast.error('Could not load pending resources.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchPending(); }, [fetchPending]);

  const handleAction = async (id, status) => {
    setActioningId(id);
    try {
      await resourcesAPI.updateStatus(id, { status });
      toast.success(`Resource ${status}!`);
      setPending(prev => prev.filter(r => r._id !== id));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed.');
    } finally {
      setActioningId(null);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {[...Array(4)].map((_, i) => <div key={i} className="skeleton" style={{ height: 90 }} />)}
      </div>
    );
  }

  if (pending.length === 0) {
    return <EmptyState icon={CheckCircle} title="All caught up!" description="There are no resources waiting for approval." />;
  }

  return (
    <div className="reports-list fade-in">
      {pending.map(r => (
        <div key={r._id} className="report-card card">
          <div className="report-header">
            <span className="badge badge-warning"><Clock size={11} /> Pending</span>
            <span className="report-time">{formatDistanceToNow(new Date(r.createdAt), { addSuffix: true })}</span>
          </div>
          <Link to={`/resources/${r._id}`} className="report-resource-link">{r.title}</Link>
          <p className="report-meta">
            {r.subject?.name} · {r.branch} Sem {r.semester} · by {r.uploadedBy?.name} ({r.uploadedBy?.email})
          </p>
          <div className="report-actions">
            <button className="btn btn-secondary btn-sm" disabled={actioningId === r._id} onClick={() => handleAction(r._id, 'approved')}>
              <CheckCircle size={14} /> Approve
            </button>
            <button className="btn btn-danger btn-sm" disabled={actioningId === r._id} onClick={() => handleAction(r._id, 'rejected')}>
              <XCircle size={14} /> Reject
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
