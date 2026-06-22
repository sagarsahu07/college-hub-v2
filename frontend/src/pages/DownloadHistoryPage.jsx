import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Download, ArrowLeft } from 'lucide-react';
import { usersAPI } from '../utils/api';
import ResourceCard from '../components/resources/ResourceCard';
import EmptyState from '../components/common/EmptyState';
import './ResourcesPage.css';

export default function DownloadHistoryPage() {
  const [downloads, setDownloads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ total: 0, pages: 1 });
  const [page, setPage] = useState(1);

  const fetchDownloads = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await usersAPI.getDownloads({ page, limit: 12 });
      setDownloads(data.data || []);
      setPagination(data.pagination || { total: 0, pages: 1 });
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { fetchDownloads(); }, [fetchDownloads]);

  return (
    <div className="resources-page">
      <div className="container">
        <Link to="/dashboard" className="back-link" style={{ marginBottom: 12, display: 'inline-flex' }}>
          <ArrowLeft size={16} /> Back to dashboard
        </Link>

        <div className="page-header">
          <div className="page-title-wrap">
            <div className="page-icon"><Download size={22} /></div>
            <div>
              <h1 className="page-title">Download History</h1>
              <p className="page-subtitle">Everything you&apos;ve downloaded from CollegeHub.</p>
            </div>
          </div>
          {!loading && <span className="result-count">{pagination.total} downloads</span>}
        </div>

        {loading ? (
          <div className="grid-auto">
            {[...Array(6)].map((_, i) => <div key={i} className="skeleton" style={{ height: 280 }} />)}
          </div>
        ) : downloads.length > 0 ? (
          <>
            <div className="grid-auto fade-in">
              {downloads.map((r, i) => <ResourceCard key={`${r._id}-${i}`} resource={r} />)}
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
            icon={Download}
            title="No downloads yet"
            description="Resources you download will show up here for easy access later."
            action={<Link to="/notes" className="btn btn-primary btn-sm">Browse Resources</Link>}
          />
        )}
      </div>
    </div>
  );
}
