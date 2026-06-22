import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, FileText, Link as LinkIcon, X, CheckCircle, Loader } from 'lucide-react';
import { useDropzone } from 'react-dropzone';
import { resourcesAPI, subjectsAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import './UploadPage.css';

const TYPES = [
  { value: 'notes',      label: '📝 Notes' },
  { value: 'pyq',        label: '📋 Previous Year Question' },
  { value: 'assignment', label: '📌 Assignment' },
  { value: 'book',       label: '📚 Book / Reference' },
  { value: 'video_link', label: '🎥 Video Link' },
  { value: 'other',      label: '📎 Other' },
];

export default function UploadPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: '', description: '', type: 'notes', subject: '',
    branch: user?.branch || '', semester: user?.semester || '',
    videoUrl: '', tags: '', year: '', examType: '',
  });
  const [file, setFile] = useState(null);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  useEffect(() => {
    if (form.branch && form.semester) {
      subjectsAPI.getAll({ branch: form.branch, semester: form.semester })
        .then(r => setSubjects(r.data.data || []))
        .catch(() => {});
    }
  }, [form.branch, form.semester]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: {
      'application/pdf': ['.pdf'],
      'application/msword': ['.doc'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'application/vnd.ms-powerpoint': ['.ppt'],
      'application/vnd.openxmlformats-officedocument.presentationml.presentation': ['.pptx'],
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/png': ['.png'],
    },
    maxSize: 50 * 1024 * 1024,
    multiple: false,
    onDrop: ([f]) => { if (f) setFile(f); },
    onDropRejected: ([r]) => toast.error(r.errors[0]?.message || 'File not accepted.'),
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file && !form.videoUrl) {
      toast.error('Please upload a file or provide a video URL.');
      return;
    }
    if (!form.subject) { toast.error('Please select a subject.'); return; }

    setLoading(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => { if (v) fd.append(k, v); });
      if (file) fd.append('file', file);

      await resourcesAPI.create(fd);
      setSuccess(true);
      toast.success(user.role === 'student' ? 'Submitted for approval!' : 'Published successfully!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="upload-success">
        <div className="success-card card">
          <CheckCircle size={56} color="var(--secondary)" />
          <h2>Upload {user?.role === 'student' ? 'Submitted!' : 'Published!'}</h2>
          <p>
            {user?.role === 'student'
              ? 'Your resource has been submitted for faculty review. You\'ll see it live once approved.'
              : 'Your resource is now live and available to all students.'}
          </p>
          <div className="success-actions">
            <button className="btn btn-primary" onClick={() => navigate('/notes')}>Browse Resources</button>
            <button className="btn btn-outline" onClick={() => { setSuccess(false); setFile(null); setForm(f => ({ ...f, title: '', description: '', videoUrl: '', tags: '' })); }}>
              Upload Another
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="upload-page">
      <div className="container" style={{ maxWidth: 720 }}>
        <div className="page-header">
          <h1 className="page-title">Share a Resource</h1>
          <p className="page-subtitle">
            {user?.role === 'student'
              ? 'Upload notes, PYQs, or study material. Faculty review before publishing.'
              : 'Upload resources — they publish immediately.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="upload-form card">
          {/* Basic info */}
          <div className="form-group">
            <label className="form-label">Resource Type *</label>
            <div className="type-grid">
              {TYPES.map(t => (
                <button
                  key={t.value} type="button"
                  className={`type-btn ${form.type === t.value ? 'active' : ''}`}
                  onClick={() => setForm(f => ({ ...f, type: t.value }))}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Title *</label>
            <input type="text" className="form-input"
              placeholder="e.g. Data Structures Notes - Unit 1"
              value={form.title} onChange={set('title')} required />
          </div>

          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea className="form-textarea" rows={3}
              placeholder="Brief description of what's included…"
              value={form.description} onChange={set('description')} />
          </div>

          {/* Branch / Semester / Subject */}
          <div className="form-row-3">
            <div className="form-group">
              <label className="form-label">Branch *</label>
              <select className="form-select" value={form.branch} onChange={set('branch')} required>
                <option value="">Select</option>
                {['CSE','ECE','ME','Civil','EEE','IT','MBA','MCA','Other'].map(b => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Semester *</label>
              <select className="form-select" value={form.semester} onChange={set('semester')} required>
                <option value="">Select</option>
                {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Sem {s}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Subject *</label>
              <select className="form-select" value={form.subject} onChange={set('subject')} required>
                <option value="">Select</option>
                {subjects.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
              </select>
              {subjects.length === 0 && form.branch && form.semester && (
                <p className="form-error">Select branch & semester first</p>
              )}
            </div>
          </div>

          {/* PYQ fields */}
          {form.type === 'pyq' && (
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Exam Year</label>
                <input type="number" className="form-input" placeholder="2023"
                  value={form.year} onChange={set('year')} min="2000" max="2030" />
              </div>
              <div className="form-group">
                <label className="form-label">Exam Type</label>
                <select className="form-select" value={form.examType} onChange={set('examType')}>
                  <option value="">Select</option>
                  {['mid-term','end-term','quiz','practical','other'].map(e => (
                    <option key={e} value={e}>{e}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* File upload */}
          {form.type !== 'video_link' ? (
            <div className="form-group">
              <label className="form-label">Upload File (PDF / DOC / Image, max 50MB)</label>
              <div {...getRootProps()} className={`dropzone ${isDragActive ? 'active' : ''} ${file ? 'has-file' : ''}`}>
                <input {...getInputProps()} />
                {file ? (
                  <div className="file-preview">
                    <FileText size={24} color="var(--primary)" />
                    <span className="file-name">{file.name}</span>
                    <span className="file-size">({(file.size / 1024 / 1024).toFixed(1)} MB)</span>
                    <button type="button" className="file-remove" onClick={(e) => { e.stopPropagation(); setFile(null); }}>
                      <X size={16} />
                    </button>
                  </div>
                ) : (
                  <div className="dropzone-inner">
                    <Upload size={32} color="var(--text-light)" />
                    <p>{isDragActive ? 'Drop file here…' : 'Drag & drop or click to upload'}</p>
                    <span>PDF, DOC, DOCX, PPT, Images</span>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="form-group">
              <label className="form-label">Video URL (YouTube / Drive) *</label>
              <div className="input-with-icon">
                <LinkIcon size={16} />
                <input type="url" className="form-input" placeholder="https://youtube.com/watch?v=..."
                  value={form.videoUrl} onChange={set('videoUrl')} />
              </div>
            </div>
          )}

          {/* Tags */}
          <div className="form-group">
            <label className="form-label">Tags (comma-separated)</label>
            <input type="text" className="form-input" placeholder="e.g. algorithms, trees, sorting"
              value={form.tags} onChange={set('tags')} />
          </div>

          <button type="submit" className="btn btn-primary btn-lg upload-submit" disabled={loading}>
            {loading ? <><Loader size={16} className="spin" /> Uploading…</> : <><Upload size={16} /> Upload Resource</>}
          </button>
        </form>
      </div>
    </div>
  );
}
