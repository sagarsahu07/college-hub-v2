import { useState } from 'react';
import { X, Flag } from 'lucide-react';
import { reportsAPI } from '../../utils/api';
import toast from 'react-hot-toast';
import './ReportModal.css';

const REASONS = [
  { value: 'copyright',      label: 'Copyright violation' },
  { value: 'spam',           label: 'Spam or misleading' },
  { value: 'inappropriate',  label: 'Inappropriate content' },
  { value: 'wrong_category', label: 'Wrong subject / branch / semester' },
  { value: 'broken_link',    label: 'Broken file or link' },
  { value: 'duplicate',      label: 'Duplicate resource' },
  { value: 'other',          label: 'Other' },
];

export default function ReportModal({ resourceId, resourceTitle, onClose }) {
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!reason) { toast.error('Please select a reason.'); return; }
    setSubmitting(true);
    try {
      await reportsAPI.create({ resource: resourceId, reason, details });
      toast.success('Report submitted. Thanks for helping keep things clean.');
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not submit report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">
            <Flag size={18} color="var(--danger)" />
            <h3>Report Resource</h3>
          </div>
          <button className="modal-close" onClick={onClose}><X size={18} /></button>
        </div>

        <p className="modal-subtitle">Reporting: <strong>{resourceTitle}</strong></p>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Reason *</label>
            <select className="form-select" value={reason} onChange={(e) => setReason(e.target.value)} required style={{ width: '100%' }}>
              <option value="">Select a reason</option>
              {REASONS.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Additional details (optional)</label>
            <textarea
              className="form-textarea" rows={3}
              placeholder="Anything else that would help us review this…"
              value={details} onChange={(e) => setDetails(e.target.value)}
              maxLength={1000}
            />
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-danger" disabled={submitting}>
              {submitting ? 'Submitting…' : 'Submit Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
