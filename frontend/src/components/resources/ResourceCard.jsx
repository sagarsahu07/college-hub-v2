import { useState, memo } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Download, Eye, Heart, Clock, BookOpen, Video, Bookmark, Flag } from 'lucide-react';
import { resourcesAPI, bookmarksAPI } from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import { formatDistanceToNow } from 'date-fns';
import ReportModal from './ReportModal';
import './ResourceCard.css';

const TYPE_CONFIG = {
  notes:       { icon: FileText,  color: 'primary',   label: 'Notes' },
  pyq:         { icon: BookOpen,  color: 'accent',    label: 'PYQ' },
  assignment:  { icon: FileText,  color: 'secondary', label: 'Assignment' },
  book:        { icon: BookOpen,  color: 'primary',   label: 'Book' },
  video_link:  { icon: Video,     color: 'danger',    label: 'Video' },
  other:       { icon: FileText,  color: 'muted',     label: 'Other' },
};

function ResourceCard({ resource, onLike, onBookmarkChange, initialBookmarked = false, showBookmarkedAt = false }) {
  const { user } = useAuth();
  const [likes, setLikes] = useState(resource.likes?.length || 0);
  const [liked, setLiked] = useState(resource.likes?.includes(user?.id));
  const [bookmarked, setBookmarked] = useState(initialBookmarked);
  const [downloading, setDownloading] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  const cfg = TYPE_CONFIG[resource.type] || TYPE_CONFIG.other;
  const Icon = cfg.icon;

  const handleDownload = async (e) => {
    e.preventDefault();
    if (!user) { toast.error('Please log in to download.'); return; }
    setDownloading(true);
    try {
      const { data } = await resourcesAPI.trackDownload(resource._id);
      window.open(data.fileUrl || resource.fileUrl, '_blank');
    } catch {
      toast.error('Download failed. Try again.');
    } finally {
      setDownloading(false);
    }
  };

  const handleLike = async (e) => {
    e.preventDefault();
    if (!user) { toast.error('Please log in to like.'); return; }
    try {
      const { data } = await resourcesAPI.toggleLike(resource._id);
      setLiked(data.liked);
      setLikes(data.likeCount);
      onLike?.();
    } catch {
      toast.error('Could not update like.');
    }
  };

  const handleBookmark = async (e) => {
    e.preventDefault();
    if (!user) { toast.error('Please log in to bookmark.'); return; }
    try {
      const { data } = await bookmarksAPI.toggle(resource._id);
      setBookmarked(data.bookmarked);
      toast.success(data.bookmarked ? 'Bookmarked!' : 'Bookmark removed.');
      onBookmarkChange?.(resource._id, data.bookmarked);
    } catch {
      toast.error('Could not update bookmark.');
    }
  };

  const handleReport = (e) => {
    e.preventDefault();
    if (!user) { toast.error('Please log in to report.'); return; }
    setReportOpen(true);
  };

  return (
    <>
      <Link to={`/resources/${resource._id}`} className={`resource-card fade-in`}>
        {/* Type badge */}
        <div className={`rc-type-badge badge-${cfg.color}`}>
          <Icon size={11} />
          {cfg.label}
        </div>

        {/* Header */}
        <div className="rc-header">
          <div className={`rc-icon-wrap icon-${cfg.color}`}>
            <Icon size={22} />
          </div>
          <div className="rc-meta">
            <span className="rc-branch">{resource.branch}</span>
            <span className="rc-dot">·</span>
            <span className="rc-sem">Sem {resource.semester}</span>
          </div>
        </div>

        {/* Title + subject */}
        <h3 className="rc-title">{resource.title}</h3>
        {resource.subject && (
          <p className="rc-subject">{resource.subject.name}</p>
        )}
        {resource.description && (
          <p className="rc-desc">{resource.description.slice(0, 90)}{resource.description.length > 90 ? '…' : ''}</p>
        )}

        {/* Tags */}
        {resource.tags?.length > 0 && (
          <div className="rc-tags">
            {resource.tags.slice(0, 3).map(t => (
              <span key={t} className="rc-tag">#{t}</span>
            ))}
          </div>
        )}

        {/* Footer */}
        <div className="rc-footer">
          <div className="rc-stats">
            <span className="rc-stat"><Eye size={13} /> {resource.viewCount || 0}</span>
            <span className="rc-stat"><Download size={13} /> {resource.downloadCount || 0}</span>
          </div>
          <div className="rc-time">
            <Clock size={12} />
            {showBookmarkedAt && resource.bookmarkedAt
              ? `saved ${formatDistanceToNow(new Date(resource.bookmarkedAt), { addSuffix: true })}`
              : formatDistanceToNow(new Date(resource.createdAt), { addSuffix: true })}
          </div>
        </div>

        {/* Uploaded by */}
        <p className="rc-uploader">by {resource.uploadedBy?.name || 'Anonymous'}</p>

        {/* Actions */}
        <div className="rc-actions">
          <button
            className={`btn btn-sm rc-like ${liked ? 'liked' : ''}`}
            onClick={handleLike}
            title="Like"
          >
            <Heart size={14} fill={liked ? 'currentColor' : 'none'} />
            {likes}
          </button>

          <button
            className={`btn btn-sm rc-icon-action ${bookmarked ? 'active' : ''}`}
            onClick={handleBookmark}
            title="Bookmark"
          >
            <Bookmark size={14} fill={bookmarked ? 'currentColor' : 'none'} />
          </button>

          <button
            className="btn btn-sm rc-icon-action"
            onClick={handleReport}
            title="Report"
          >
            <Flag size={14} />
          </button>

          {resource.fileUrl ? (
            <button
              className="btn btn-primary btn-sm"
              onClick={handleDownload}
              disabled={downloading}
            >
              <Download size={14} />
              {downloading ? 'Opening…' : 'Download'}
            </button>
          ) : resource.videoUrl ? (
            <a
              href={resource.videoUrl}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="btn btn-primary btn-sm"
            >
              <Video size={14} /> Watch
            </a>
          ) : null}
        </div>
      </Link>

      {reportOpen && (
        <ReportModal
          resourceId={resource._id}
          resourceTitle={resource.title}
          onClose={() => setReportOpen(false)}
        />
      )}
    </>
  );
}

export default memo(ResourceCard);
