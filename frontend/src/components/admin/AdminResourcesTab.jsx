import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Trash2, Search } from 'lucide-react';
import { adminAPI } from '../../utils/api';
import EmptyState from '../common/EmptyState';
import { FileText } from 'lucide-react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const STATUS_COLORS = { approved: 'success', pending: 'warning', rejected: 'danger' };

export default function AdminResourcesTab() {
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [pagination, setPagination] = useState({ total: 0, pages: 1 });
  const [page, setPage] = useState(1);

  const fetchResources = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await adminAPI.getResources({ search: search || undefined, status: status || undefined, page, limit: 15 });
      setResources(data.data || []);
      setPagination(data.pagination || { total: 0, pages: 1 });
    } catch (e) {
      toast.error('Could not load resources.');
    } finally {
      setLoading(false);
    }
  }, [search, status, page]);

  useEffect(() => {
    const t = setTimeout(fetchResources, search ? 400 : 0); // debounce search typing
    return () => clearTimeout(t);
  }, [fetchResources, search]);

  const handleDelete = async (id, title) => {
    if (!window.confirm(`Permanently delete "${title}"? This cannot be undone.`)) return;
    try {
      await adminAPI.deleteResource(id);
      toast.success('Resource deleted.');
      setResources(prev => prev.filter(r => r._id !== id));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not delete.');
    }
  };

  return (
    <div className="fade-in">
      <div className="admin-toolbar">
        <div className="table-search-wrap" style={{ maxWidth: 320 }}>
          <Search size={15} className="table-search-icon" />
          <input
            type="text" className="table-search-input" placeholder="Search by title…"
            value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
        <select className="table-filter-select" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All Status</option>
          <option value="approved">Approved</option>
          <option value="pending">Pending</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {[...Array(6)].map((_, i) => <div key={i} className="skeleton" style={{ height: 56 }} />)}
        </div>
      ) : resources.length > 0 ? (
        <>
          <div className="admin-table-wrap card" style={{ padding: 0 }}>
            <table className="admin-table">
              <thead>
                <tr><th>Title</th><th>Branch/Sem</th><th>Uploader</th><th>Status</th><th>Date</th><th></th></tr>
              </thead>
              <tbody>
                {resources.map(r => (
                  <tr key={r._id}>
                    <td><Link to={`/resources/${r._id}`} className="admin-table-link">{r.title}</Link></td>
                    <td>{r.branch} / S{r.semester}</td>
                    <td>{r.uploadedBy?.name}</td>
                    <td><span className={`badge badge-${STATUS_COLORS[r.status]}`}>{r.status}</span></td>
                    <td>{format(new Date(r.createdAt), 'MMM d, yyyy')}</td>
                    <td>
                      <button className="admin-row-delete" onClick={() => handleDelete(r._id, r.title)}>
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pagination.pages > 1 && (
            <div className="pagination">
              <button className="btn btn-outline btn-sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Prev</button>
              <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Page {page} of {pagination.pages} ({pagination.total} total)</span>
              <button className="btn btn-outline btn-sm" disabled={page >= pagination.pages} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          )}
        </>
      ) : (
        <EmptyState icon={FileText} title="No resources found" description="Try adjusting your search or filters." />
      )}
    </div>
  );
}
