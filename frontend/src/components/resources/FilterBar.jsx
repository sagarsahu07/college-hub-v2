import { Search, SlidersHorizontal, X } from 'lucide-react';
import './FilterBar.css';

const BRANCHES = ['CSE', 'ECE', 'ME', 'Civil', 'EEE', 'IT', 'MBA', 'MCA', 'Other'];
const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];
const TYPES = [
  { value: '', label: 'All Types' },
  { value: 'notes', label: 'Notes' },
  { value: 'pyq', label: 'PYQs' },
  { value: 'assignment', label: 'Assignments' },
  { value: 'book', label: 'Books' },
  { value: 'video_link', label: 'Videos' },
];

export default function FilterBar({ filters, onChange, subjects = [], hideType = false }) {
  const hasActiveFilters = filters.branch || filters.semester || filters.type || filters.subject || filters.search;

  const reset = () => onChange({ branch: '', semester: '', type: '', subject: '', search: '' });

  return (
    <div className="filter-bar">
      {/* Search */}
      <div className="search-wrap">
        <Search size={16} className="search-icon" />
        <input
          type="text"
          className="search-input"
          placeholder="Search notes, PYQs, assignments…"
          value={filters.search || ''}
          onChange={(e) => onChange({ ...filters, search: e.target.value })}
        />
        {filters.search && (
          <button className="search-clear" onClick={() => onChange({ ...filters, search: '' })}>
            <X size={14} />
          </button>
        )}
      </div>

      {/* Filters row */}
      <div className="filters-row">
        <SlidersHorizontal size={16} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />

        <select
          className="filter-select"
          value={filters.branch || ''}
          onChange={(e) => onChange({ ...filters, branch: e.target.value })}
        >
          <option value="">All Branches</option>
          {BRANCHES.map(b => <option key={b} value={b}>{b}</option>)}
        </select>

        <select
          className="filter-select"
          value={filters.semester || ''}
          onChange={(e) => onChange({ ...filters, semester: e.target.value })}
        >
          <option value="">All Semesters</option>
          {SEMESTERS.map(s => <option key={s} value={s}>Semester {s}</option>)}
        </select>

        {!hideType && (
          <select
            className="filter-select"
            value={filters.type || ''}
            onChange={(e) => onChange({ ...filters, type: e.target.value })}
          >
            {TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        )}

        {subjects.length > 0 && (
          <select
            className="filter-select"
            value={filters.subject || ''}
            onChange={(e) => onChange({ ...filters, subject: e.target.value })}
          >
            <option value="">All Subjects</option>
            {subjects.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
          </select>
        )}

        {hasActiveFilters && (
          <button className="btn btn-ghost btn-sm filter-reset" onClick={reset}>
            <X size={14} /> Clear
          </button>
        )}
      </div>
    </div>
  );
}
