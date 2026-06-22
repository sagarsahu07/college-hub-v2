import { useState, useEffect, useCallback } from 'react';
import { Plus, X, Trash2, BookOpen } from 'lucide-react';
import { subjectsAPI } from '../../utils/api';
import EmptyState from '../common/EmptyState';
import toast from 'react-hot-toast';

const BRANCHES = ['CSE', 'ECE', 'ME', 'Civil', 'EEE', 'IT', 'MBA', 'MCA', 'Other'];

export default function AdminSubjectsTab() {
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [branch, setBranch] = useState('');
  const [semester, setSemester] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ name: '', code: '', branch: '', semester: '', description: '' });

  const fetchSubjects = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await subjectsAPI.getAll({ branch: branch || undefined, semester: semester || undefined });
      setSubjects(data.data || []);
    } catch {
      toast.error('Could not load subjects.');
    } finally {
      setLoading(false);
    }
  }, [branch, semester]);

  useEffect(() => { fetchSubjects(); }, [fetchSubjects]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await subjectsAPI.create(form);
      toast.success('Subject added!');
      setForm({ name: '', code: '', branch: '', semester: '', description: '' });
      setShowForm(false);
      fetchSubjects();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not add subject.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Remove "${name}"? It will be hidden from upload/assignment dropdowns.`)) return;
    try {
      await subjectsAPI.delete(id);
      toast.success('Subject removed.');
      setSubjects(prev => prev.filter(s => s._id !== id));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not remove subject.');
    }
  };

  return (
    <div className="fade-in">
      <div className="admin-toolbar" style={{ justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: 10 }}>
          <select className="table-filter-select" value={branch} onChange={(e) => setBranch(e.target.value)}>
            <option value="">All Branches</option>
            {BRANCHES.map(b => <option key={b} value={b}>{b}</option>)}
          </select>
          <select className="table-filter-select" value={semester} onChange={(e) => setSemester(e.target.value)}>
            <option value="">All Semesters</option>
            {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Sem {s}</option>)}
          </select>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => setShowForm(s => !s)}>
          {showForm ? <X size={14} /> : <Plus size={14} />} {showForm ? 'Cancel' : 'Add Subject'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="card" style={{ padding: 20, marginBottom: 16, display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Subject Name *</label>
              <input type="text" className="form-input" value={form.name}
                onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} required placeholder="e.g. Data Structures" />
            </div>
            <div className="form-group">
              <label className="form-label">Code</label>
              <input type="text" className="form-input" value={form.code}
                onChange={(e) => setForm(f => ({ ...f, code: e.target.value }))} placeholder="e.g. CS201" />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Branch *</label>
              <select className="form-select" value={form.branch} onChange={(e) => setForm(f => ({ ...f, branch: e.target.value }))} required>
                <option value="">Select</option>
                {BRANCHES.map(b => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Semester *</label>
              <select className="form-select" value={form.semester} onChange={(e) => setForm(f => ({ ...f, semester: e.target.value }))} required>
                <option value="">Select</option>
                {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Sem {s}</option>)}
              </select>
            </div>
          </div>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Adding…' : 'Add Subject'}
          </button>
        </form>
      )}

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {[...Array(5)].map((_, i) => <div key={i} className="skeleton" style={{ height: 56 }} />)}
        </div>
      ) : subjects.length > 0 ? (
        <div className="admin-table-wrap card" style={{ padding: 0 }}>
          <table className="admin-table">
            <thead>
              <tr><th>Name</th><th>Code</th><th>Branch</th><th>Semester</th><th></th></tr>
            </thead>
            <tbody>
              {subjects.map(s => (
                <tr key={s._id}>
                  <td>{s.name}</td>
                  <td>{s.code || '—'}</td>
                  <td>{s.branch}</td>
                  <td>Sem {s.semester}</td>
                  <td>
                    <button className="admin-row-delete" onClick={() => handleDelete(s._id, s.name)}>
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState
          icon={BookOpen}
          title="No subjects found"
          description="Add subjects so students and faculty can select them when uploading resources or posting assignments."
        />
      )}
    </div>
  );
}
