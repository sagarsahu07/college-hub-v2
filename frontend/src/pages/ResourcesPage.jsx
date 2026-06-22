import { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FileText, ChevronLeft, ChevronRight } from 'lucide-react';
import { resourcesAPI, subjectsAPI } from '../utils/api';
import FilterBar from '../components/resources/FilterBar';
import ResourceCard from '../components/resources/ResourceCard';
import './ResourcesPage.css';

export default function NotesPage() {
  return <ResourcesPage type="notes" title="Notes" subtitle="Browse lecture notes and study material from all branches." />;
}

export function PYQsPage() {
  return <ResourcesPage type="pyq" title="Previous Year Questions" subtitle="Download PYQs to practise and prepare for exams." />;
}

export function ResourcesPage({ type, title = 'All Resources', subtitle }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [resources, setResources] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ total: 0, pages: 1, page: 1 });

  const [filters, setFilters] = useState({
    branch:   searchParams.get('branch')   || '',
    semester: searchParams.get('semester') || '',
    type:     type || searchParams.get('type') || '',
    subject:  searchParams.get('subject')  || '',
    search:   searchParams.get('search')   || '',
  });
  const [page, setPage] = useState(1);
  const skipDebounceRef = useRef(false);

  // Fetch subjects for dropdown
  useEffect(() => {
    subjectsAPI.getAll({ branch: filters.branch, semester: filters.semester })
      .then(r => setSubjects(r.data.data || []))
      .catch(() => {});
  }, [filters.branch, filters.semester]);

  const fetchResources = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 12, ...filters };
      if (type) params.type = type;
      // remove empty
      Object.keys(params).forEach(k => !params[k] && delete params[k]);

      const { data } = await resourcesAPI.getAll(params);
      setResources(data.data || []);
      setPagination(data.pagination || { total: 0, pages: 1, page: 1 });
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [filters, page, type]);

  // Debounce free-text search specifically — every keystroke would otherwise
  // fire its own request with no cancellation, which is both wasteful and a
  // real race condition (a slow early-keystroke response can resolve after a
  // faster later one and overwrite it with stale results).
  //
  // The debounce must only apply when the user is actually typing — not
  // whenever a fetch happens to coincide with a non-empty search box (e.g.
  // clicking "Next" while a search term is active, or starting a fresh
  // search from page 2+ where `page` also resets to 1 as a side effect).
  // `skipDebounceRef` is set immediately before any direct, deliberate
  // pagination action so this effect can fetch right away for those, and
  // only debounces when search text itself is what changed.
  useEffect(() => {
    if (skipDebounceRef.current) {
      skipDebounceRef.current = false;
      fetchResources();
      return;
    }
    const t = setTimeout(fetchResources, filters.search ? 400 : 0);
    return () => clearTimeout(t);
  }, [fetchResources, filters.search, page]);

  // Sync filters to the URL bar (for shareable/bookmarkable filtered links and
  // browser back/forward support) — this no longer also resets `page`, since
  // doing so in a separate effect caused a duplicate fetch (once with the
  // stale page, once after the reset). The reset now happens synchronously
  // in handleFilterChange instead, so a filter change always produces exactly
  // one fetch with the correct page already applied.
  useEffect(() => {
    const params = {};
    Object.entries(filters).forEach(([k, v]) => { if (v) params[k] = v; });
    setSearchParams(params, { replace: true });
  }, [filters, setSearchParams]);

  const handleFilterChange = (newFilters) => {
    setFilters(newFilters);
    setPage(1);
  };

  // Pagination is always a deliberate, single click — never a rapid-fire
  // sequence like typing — so it should never be delayed by the search
  // debounce, even while a search term happens to be active.
  const goToPage = (updater) => {
    skipDebounceRef.current = true;
    setPage(updater);
  };

  return (
    <div className="resources-page">
      <div className="container">
        {/* Header */}
        <div className="page-header">
          <div className="page-title-wrap">
            <div className="page-icon"><FileText size={22} /></div>
            <div>
              <h1 className="page-title">{title}</h1>
              {subtitle && <p className="page-subtitle">{subtitle}</p>}
            </div>
          </div>
          {!loading && (
            <span className="result-count">{pagination.total} resources found</span>
          )}
        </div>

        {/* Filters */}
        <FilterBar
          filters={filters}
          onChange={handleFilterChange}
          subjects={subjects}
          hideType={!!type}
        />

        {/* Results */}
        {loading ? (
          <div className="grid-auto">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="skeleton" style={{ height: 280 }} />
            ))}
          </div>
        ) : resources.length > 0 ? (
          <>
            <div className="grid-auto fade-in">
              {resources.map(r => (
                <ResourceCard key={r._id} resource={r} onLike={fetchResources} />
              ))}
            </div>

            {/* Pagination */}
            {pagination.pages > 1 && (
              <div className="pagination">
                <button
                  className="btn btn-outline btn-sm"
                  disabled={page <= 1}
                  onClick={() => goToPage(p => p - 1)}
                >
                  <ChevronLeft size={16} /> Prev
                </button>

                <div className="page-numbers">
                  {[...Array(Math.min(pagination.pages, 7))].map((_, i) => {
                    const p = i + 1;
                    return (
                      <button
                        key={p}
                        className={`page-num ${p === page ? 'active' : ''}`}
                        onClick={() => goToPage(p)}
                      >
                        {p}
                      </button>
                    );
                  })}
                </div>

                <button
                  className="btn btn-outline btn-sm"
                  disabled={page >= pagination.pages}
                  onClick={() => goToPage(p => p + 1)}
                >
                  Next <ChevronRight size={16} />
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="empty-state">
            <FileText size={48} style={{ color: 'var(--text-light)' }} />
            <h3>No resources found</h3>
            <p>Try adjusting your filters or check back later.</p>
          </div>
        )}
      </div>
    </div>
  );
}
