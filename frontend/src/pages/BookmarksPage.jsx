import { useState, useEffect, useCallback } from 'react';
import { Bookmark } from 'lucide-react';
import { bookmarksAPI } from '../utils/api';
import ResourceCard from '../components/resources/ResourceCard';
import EmptyState from '../components/common/EmptyState';
import { Link } from 'react-router-dom';
import './ResourcesPage.css';

export default function BookmarksPage() {
  const [bookmarks, setBookmarks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ total: 0, pages: 1 });
  const [page, setPage] = useState(1);

  const fetchBookmarks = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await bookmarksAPI.getAll({ page, limit: 12 });
      setBookmarks(data.data || []);
      setPagination(data.pagination || { total: 0, pages: 1 });
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { fetchBookmarks(); }, [fetchBookmarks]);

  const handleBookmarkChange = useCallback((resourceId, isBookmarked) => {
    if (!isBookmarked) {
      setBookmarks(prev => prev.filter(r => r._id !== resourceId));
    }
  }, []);

  return (
    <div className="resources-page">
      <div className="container">
        <div className="page-header">
          <div className="page-title-wrap">
            <div className="page-icon"><Bookmark size={22} /></div>
            <div>
              <h1 className="page-title">My Bookmarks</h1>
              <p className="page-subtitle">Resources you&apos;ve saved for later.</p>
            </div>
          </div>
          {!loading && <span className="result-count">{pagination.total} saved</span>}
        </div>

        {loading ? (
          <div className="grid-auto">
            {[...Array(6)].map((_, i) => <div key={i} className="skeleton" style={{ height: 280 }} />)}
          </div>
        ) : bookmarks.length > 0 ? (
          <>
            <div className="grid-auto fade-in">
              {bookmarks.map(r => (
                <ResourceCard
                  key={r._id}
                  resource={r}
                  initialBookmarked
                  showBookmarkedAt
                  onBookmarkChange={handleBookmarkChange}
                />
              ))}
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
            icon={Bookmark}
            title="No bookmarks yet"
            description="Save resources you want to come back to later by tapping the bookmark icon."
            action={<Link to="/notes" className="btn btn-primary btn-sm">Browse Resources</Link>}
          />
        )}
      </div>
    </div>
  );
}
