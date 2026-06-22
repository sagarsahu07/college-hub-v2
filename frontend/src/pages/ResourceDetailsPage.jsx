import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  FileText, BookOpen, Video, Download, Eye, Heart, Bookmark, Flag,
  Clock, User as UserIcon, ArrowLeft, CheckCircle, XCircle, Trash2, AlertTriangle,
} from 'lucide-react';
import { resourcesAPI, bookmarksAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import ReportModal from '../components/resources/ReportModal';
import PageLoader from '../components/common/PageLoader';
import EmptyState from '../components/common/EmptyState';
import toast from 'react-hot-toast';
import { format, formatDistanceToNow } from 'date-fns';
import './ResourceDetailsPage.css';

const TYPE_ICONS = { notes: FileText, pyq: BookOpen, assignment: FileText, book: BookOpen, video_link: Video, other: FileText };

export default function ResourceDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, canApprove } = useAuth();

  const [resource, setResource] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [bookmarked, setBookmarked] = useState(false);
  const [liked, setLiked] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [moderating, setModerating] = useState(false);

  const fetchResource = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await resourcesAPI.getById(id);
      setResource(data.data);
      setBookmarked(data.bookmarked || false);
      setLiked(data.data.likes?.includes(user?.id) || false);
    } catch (err) {
      setError(err.response?.data?.message || 'Resource not found.');
    } finally {
      setLoading(false);
    }
  }, [id, user?.id]);

  useEffect(() => { fetchResource(); }, [fetchResource]);

  const handleDownload = async () => {
    if (!user) { toast.error('Please log in to download.'); return; }
    setDownloading(true);
    try {
      const { data } = await resourcesAPI.trackDownload(resource._id);
      window.open(data.fileUrl || resource.fileUrl, '_blank');
      setResource(r => ({ ...r, downloadCount: (r.downloadCount || 0) + 1 }));
    } catch {
      toast.error('Download failed.');
    } finally {
      setDownloading(false);
    }
  };

  const handleLike = async () => {
    if (!user) { toast.error('Please log in to like.'); return; }
    try {
      const { data } = await resourcesAPI.toggleLike(resource._id);
      setLiked(data.liked);
      setResource(r => ({ ...r, likes: data.liked ? [...(r.likes || []), user.id] : (r.likes || []).filter(l => l !== user.id) }));
    } catch {
      toast.error('Could not update like.');
    }
  };

  const handleBookmark = async () => {
    if (!user) { toast.error('Please log in to bookmark.'); return; }
    try {
      const { data } = await bookmarksAPI.toggle(resource._id);
      setBookmarked(data.bookmarked);
      toast.success(data.bookmarked ? 'Bookmarked!' : 'Bookmark removed.');
    } catch {
      toast.error('Could not update bookmark.');
    }
  };

  const handleModeration = async (status) => {
    setModerating(true);
    try {
      await resourcesAPI.updateStatus(resource._id, { status });
      toast.success(`Resource ${status}!`);
      fetchResource();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed.');
    } finally {
      setModerating(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this resource permanently? This cannot be undone.')) return;
    try {
      await resourcesAPI.delete(resource._id);
      toast.success('Resource deleted.');
      navigate(-1);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not delete.');
    }
  };

  if (loading) return <PageLoader label="Loading resource…" />;

  if (error || !resource) {
    return (
      <div className="container" style={{ padding: '60px 24px' }}>
        <EmptyState
          icon={AlertTriangle}
          title="Resource not found"
          description={error || "This resource doesn't exist or may have been removed."}
          action={<button className="btn btn-primary" onClick={() => navigate('/notes')}>Browse Resources</button>}
        />
      </div>
    );
  }

  const Icon = TYPE_ICONS[resource.type] || FileText;
  const isOwner = user && resource.uploadedBy?._id === user.id;
  const canModerate = canApprove && resource.status === 'pending';
  const canDelete = isOwner || canApprove;

  return (
    <div className="resource-details-page">
      <div className="container" style={{ maxWidth: 760 }}>
        <button className="back-link" onClick={() => navigate(-1)}>
          <ArrowLeft size={16} /> Back
        </button>

        <div className="rd-card card">
          {/* Status banner for pending/rejected, visible to owner/moderators */}
          {resource.status === 'pending' && (
            <div className="rd-banner banner-warning">
              <Clock size={15} /> This resource is pending faculty approval and is only visible to you and moderators.
            </div>
          )}
          {resource.status === 'rejected' && (
            <div className="rd-banner banner-danger">
              <XCircle size={15} /> This resource was rejected. {resource.rejectionReason}
            </div>
          )}

          <div className="rd-header">
            <div className="rd-icon-wrap"><Icon size={28} /></div>
            <div className="rd-header-text">
              <div className="rd-badges">
                <span className="badge badge-primary">{resource.branch}</span>
                <span className="badge badge-muted">Sem {resource.semester}</span>
                {resource.subject && <span className="badge badge-muted">{resource.subject.name}</span>}
                {resource.type === 'pyq' && resource.year && <span className="badge badge-warning">{resource.year} · {resource.examType}</span>}
              </div>
              <h1 className="rd-title">{resource.title}</h1>
            </div>
          </div>

          {resource.description && <p className="rd-description">{resource.description}</p>}

          {resource.tags?.length > 0 && (
            <div className="rc-tags" style={{ marginBottom: 8 }}>
              {resource.tags.map(t => <span key={t} className="rc-tag">#{t}</span>)}
            </div>
          )}

          <div className="rd-meta-row">
            <div className="rd-meta-item">
              <UserIcon size={14} />
              <span>{resource.uploadedBy?.name || 'Anonymous'} <em>({resource.uploadedBy?.role})</em></span>
            </div>
            <div className="rd-meta-item">
              <Clock size={14} />
              <span>{format(new Date(resource.createdAt), 'MMM d, yyyy')} ({formatDistanceToNow(new Date(resource.createdAt), { addSuffix: true })})</span>
            </div>
          </div>

          <div className="rd-stats-row">
            <span><Eye size={14} /> {resource.viewCount || 0} views</span>
            <span><Download size={14} /> {resource.downloadCount || 0} downloads</span>
            <span><Heart size={14} /> {resource.likes?.length || 0} likes</span>
          </div>

          <div className="rd-actions">
            {resource.fileUrl ? (
              <button className="btn btn-primary btn-lg" onClick={handleDownload} disabled={downloading}>
                <Download size={16} /> {downloading ? 'Opening…' : 'Download Resource'}
              </button>
            ) : resource.videoUrl ? (
              <a href={resource.videoUrl} target="_blank" rel="noreferrer" className="btn btn-primary btn-lg">
                <Video size={16} /> Watch Video
              </a>
            ) : null}

            <button className={`btn btn-outline ${liked ? 'rd-active-like' : ''}`} onClick={handleLike}>
              <Heart size={16} fill={liked ? 'currentColor' : 'none'} /> {liked ? 'Liked' : 'Like'}
            </button>

            <button className={`btn btn-outline ${bookmarked ? 'rd-active-bookmark' : ''}`} onClick={handleBookmark}>
              <Bookmark size={16} fill={bookmarked ? 'currentColor' : 'none'} /> {bookmarked ? 'Saved' : 'Save'}
            </button>

            <button className="btn btn-ghost" onClick={() => user ? setReportOpen(true) : toast.error('Please log in to report.')}>
              <Flag size={16} /> Report
            </button>
          </div>

          {/* Moderation controls */}
          {canModerate && (
            <div className="rd-moderation">
              <h4>Moderator Actions</h4>
              <div className="rd-mod-actions">
                <button className="btn btn-secondary" disabled={moderating} onClick={() => handleModeration('approved')}>
                  <CheckCircle size={15} /> Approve
                </button>
                <button className="btn btn-danger" disabled={moderating} onClick={() => handleModeration('rejected')}>
                  <XCircle size={15} /> Reject
                </button>
              </div>
            </div>
          )}

          {canDelete && (
            <button className="rd-delete-link" onClick={handleDelete}>
              <Trash2 size={14} /> Delete this resource
            </button>
          )}
        </div>
      </div>

      {reportOpen && (
        <ReportModal resourceId={resource._id} resourceTitle={resource.title} onClose={() => setReportOpen(false)} />
      )}
    </div>
  );
}
