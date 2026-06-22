import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Check, Trash2 } from 'lucide-react';
import { notificationsAPI } from '../utils/api';
import EmptyState from '../components/common/EmptyState';
import toast from 'react-hot-toast';
import { formatDistanceToNow } from 'date-fns';
import './NotificationsPage.css';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [pagination, setPagination] = useState({ total: 0, pages: 1 });
  const [page, setPage] = useState(1);
  const navigate = useNavigate();

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await notificationsAPI.getAll({
        page, limit: 15, unreadOnly: filter === 'unread' ? 'true' : undefined,
      });
      setNotifications(data.data || []);
      setPagination(data.pagination || { total: 0, pages: 1 });
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [page, filter]);

  useEffect(() => { fetchNotifications(); }, [fetchNotifications]);

  const handleClick = async (n) => {
    if (!n.isRead) {
      try {
        await notificationsAPI.markRead(n._id);
        setNotifications(prev => prev.map(x => x._id === n._id ? { ...x, isRead: true } : x));
      } catch {
        // Non-critical — navigation still proceeds even if marking read fails
      }
    }
    if (n.link) navigate(n.link);
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationsAPI.markAllRead();
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      toast.success('All marked as read.');
    } catch {
      toast.error('Could not mark all as read.');
    }
  };

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    try {
      await notificationsAPI.delete(id);
      setNotifications(prev => prev.filter(n => n._id !== id));
    } catch {
      toast.error('Could not delete.');
    }
  };

  return (
    <div className="notifications-page">
      <div className="container" style={{ maxWidth: 700 }}>
        <div className="page-header">
          <div className="page-title-wrap">
            <div className="page-icon"><Bell size={22} /></div>
            <div>
              <h1 className="page-title">Notifications</h1>
              <p className="page-subtitle">Updates on your uploads, likes, and reports.</p>
            </div>
          </div>
          <button className="btn btn-outline btn-sm" onClick={handleMarkAllRead}>
            <Check size={14} /> Mark all read
          </button>
        </div>

        <div className="notif-filter-tabs">
          <button className={filter === 'all' ? 'active' : ''} onClick={() => { setFilter('all'); setPage(1); }}>All</button>
          <button className={filter === 'unread' ? 'active' : ''} onClick={() => { setFilter('unread'); setPage(1); }}>Unread</button>
        </div>

        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[...Array(5)].map((_, i) => <div key={i} className="skeleton" style={{ height: 70 }} />)}
          </div>
        ) : notifications.length > 0 ? (
          <>
            <div className="notif-page-list">
              {notifications.map(n => (
                <div key={n._id} className={`notif-page-item ${!n.isRead ? 'unread' : ''}`} onClick={() => handleClick(n)}>
                  {!n.isRead && <span className="notif-page-dot" />}
                  <div className="notif-page-content">
                    <p className="notif-page-title">{n.title}</p>
                    <p className="notif-page-msg">{n.message}</p>
                    <span className="notif-page-time">{formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}</span>
                  </div>
                  <button className="notif-page-delete" onClick={(e) => handleDelete(e, n._id)}>
                    <Trash2 size={15} />
                  </button>
                </div>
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
          <EmptyState icon={Bell} title="No notifications" description="You're all caught up — nothing new to see here." />
        )}
      </div>
    </div>
  );
}
