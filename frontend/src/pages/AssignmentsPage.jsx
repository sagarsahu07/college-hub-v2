import { useState, useEffect, useCallback } from 'react';
import { ClipboardList, Plus, X, Upload as UploadIcon, Clock, CheckCircle } from 'lucide-react';
import { assignmentsAPI, subjectsAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import EmptyState from '../components/common/EmptyState';
import toast from 'react-hot-toast';
import { format, isPast } from 'date-fns';
import './AssignmentsPage.css';

const BRANCHES = ['CSE', 'ECE', 'ME', 'Civil', 'EEE', 'IT', 'MBA', 'MCA', 'Other'];

export default function AssignmentsPage() {
  const { user, isFaculty, isAdmin } = useAuth();
  const canPost = isFaculty || isAdmin;

  const [assignments, setAssignments] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittingId, setSubmittingId] = useState(null);

  const [form, setForm] = useState({
    title: '', description: '', subject: '', branch: user?.branch || '',
    semester: user?.semester || '', dueDate: '', maxMarks: 10,
  });
  const [file, setFile] = useState(null);
  const [submissionFiles, setSubmissionFiles] = useState({});

  const fetchAssignments = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await assignmentsAPI.getAll({ limit: 30 });
      setAssignments(data.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAssignments(); }, [fetchAssignments]);

  useEffect(() => {
    if (form.branch && form.semester) {
      subjectsAPI.getAll({ branch: form.branch, semester: form.semester }).then(r => setSubjects(r.data.data || [])).catch(() => {});
    }
  }, [form.branch, form.semester]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => { if (v) fd.append(k, v); });
      if (file) fd.append('file', file);
      await assignmentsAPI.create(fd);
      toast.success('Assignment posted!');
      setShowForm(false);
      setFile(null);
      fetchAssignments();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not post assignment.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStudentSubmit = async (assignmentId) => {
    const submissionFile = submissionFiles[assignmentId];
    if (!submissionFile) { toast.error('Please choose a file first.'); return; }
    setSubmittingId(assignmentId);
    try {
      const fd = new FormData();
      fd.append('file', submissionFile);
      await assignmentsAPI.submit(assignmentId, fd);
      toast.success('Assignment submitted!');
      fetchAssignments();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Submission failed.');
    } finally {
      setSubmittingId(null);
    }
  };

  // Backend now always returns submissions[].student as a stringified id (see assignments.js),
  // so a direct equality check against the logged-in user's id is reliable here.
  const hasSubmitted = (assignment) => assignment.submissions?.some(s => s.student === user?.id);

  return (
    <div className="assignments-page">
      <div className="container" style={{ maxWidth: 800 }}>
        <div className="page-header">
          <div className="page-title-wrap">
            <div className="page-icon" style={{ background: 'linear-gradient(135deg, var(--secondary), #4ade80)' }}><ClipboardList size={22} /></div>
            <div>
              <h1 className="page-title">Assignments</h1>
              <p className="page-subtitle">{canPost ? 'Post and manage assignments for your students.' : 'View and submit your pending assignments.'}</p>
            </div>
          </div>
          {canPost && (
            <button className="btn btn-primary btn-sm" onClick={() => setShowForm(s => !s)}>
              {showForm ? <X size={14} /> : <Plus size={14} />} {showForm ? 'Cancel' : 'New Assignment'}
            </button>
          )}
        </div>

        {showForm && (
          <form onSubmit={handleSubmit} className="card assignment-form fade-in">
            <div className="form-group">
              <label className="form-label">Title *</label>
              <input type="text" className="form-input" value={form.title}
                onChange={(e) => setForm(f => ({ ...f, title: e.target.value }))} required />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" rows={3} value={form.description}
                onChange={(e) => setForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="form-row-3">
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
              <div className="form-group">
                <label className="form-label">Subject *</label>
                <select className="form-select" value={form.subject} onChange={(e) => setForm(f => ({ ...f, subject: e.target.value }))} required>
                  <option value="">Select</option>
                  {subjects.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
                </select>
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Due Date *</label>
                <input type="datetime-local" className="form-input" value={form.dueDate}
                  onChange={(e) => setForm(f => ({ ...f, dueDate: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label className="form-label">Max Marks</label>
                <input type="number" className="form-input" value={form.maxMarks} min={1}
                  onChange={(e) => setForm(f => ({ ...f, maxMarks: e.target.value }))} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Attachment (optional)</label>
              <input type="file" accept=".pdf,.doc,.docx" onChange={(e) => setFile(e.target.files[0])} />
            </div>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Posting…' : 'Post Assignment'}
            </button>
          </form>
        )}

        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[...Array(4)].map((_, i) => <div key={i} className="skeleton" style={{ height: 110 }} />)}
          </div>
        ) : assignments.length > 0 ? (
          <div className="assignments-list">
            {assignments.map(a => {
              const overdue = isPast(new Date(a.dueDate));
              const submitted = hasSubmitted(a);
              return (
                <div key={a._id} className="card assignment-card">
                  <div className="flex-between" style={{ marginBottom: 8 }}>
                    <h3 className="assignment-title">{a.title}</h3>
                    <span className={`badge ${overdue ? 'badge-danger' : 'badge-success'}`}>
                      <Clock size={11} /> Due {format(new Date(a.dueDate), 'MMM d, h:mm a')}
                    </span>
                  </div>
                  {a.description && <p className="assignment-desc">{a.description}</p>}
                  <div className="assignment-meta">
                    <span>{a.subject?.name}</span> · <span>{a.branch} Sem {a.semester}</span> · <span>{a.maxMarks} marks</span>
                    {canPost && <span> · {a.submissions?.length || 0} submission(s)</span>}
                  </div>

                  {a.fileUrl && (
                    <a href={a.fileUrl} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm" style={{ marginTop: 10 }}>
                      View Attachment
                    </a>
                  )}

                  {!canPost && (
                    <div className="assignment-submit-row">
                      {submitted ? (
                        <span className="badge badge-success"><CheckCircle size={12} /> Submitted</span>
                      ) : overdue ? (
                        <span className="badge badge-danger">Deadline passed</span>
                      ) : (
                        <>
                          <input
                            type="file" accept=".pdf,.doc,.docx"
                            onChange={(e) => setSubmissionFiles(f => ({ ...f, [a._id]: e.target.files[0] }))}
                          />
                          <button
                            className="btn btn-secondary btn-sm"
                            disabled={submittingId === a._id}
                            onClick={() => handleStudentSubmit(a._id)}
                          >
                            <UploadIcon size={13} /> {submittingId === a._id ? 'Submitting…' : 'Submit'}
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <EmptyState icon={ClipboardList} title="No assignments" description="There are no assignments for your branch/semester right now." />
        )}
      </div>
    </div>
  );
}
