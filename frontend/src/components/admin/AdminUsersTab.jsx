import { useState, useEffect, useCallback } from 'react';
import { Search, UserCheck, UserX, Users } from 'lucide-react';
import { adminAPI } from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import EmptyState from '../common/EmptyState';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

export default function AdminUsersTab() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [pagination, setPagination] = useState({ total: 0, pages: 1 });
  const [page, setPage] = useState(1);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await adminAPI.getUsers({ search: search || undefined, role: role || undefined, page, limit: 15 });
      setUsers(data.data || []);
      setPagination(data.pagination || { total: 0, pages: 1 });
    } catch (e) {
      toast.error('Could not load users.');
    } finally {
      setLoading(false);
    }
  }, [search, role, page]);

  useEffect(() => {
    const t = setTimeout(fetchUsers, search ? 400 : 0);
    return () => clearTimeout(t);
  }, [fetchUsers, search]);

  const handleToggle = async (id) => {
    try {
      const { data } = await adminAPI.toggleUser(id);
      setUsers(prev => prev.map(u => u._id === id ? { ...u, isActive: data.isActive } : u));
      toast.success(data.message);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed.');
    }
  };

  const handleRoleChange = async (id, newRole) => {
    if (id === currentUser.id) { toast.error("You can't change your own role."); return; }
    try {
      await adminAPI.updateUserRole(id, newRole);
      setUsers(prev => prev.map(u => u._id === id ? { ...u, role: newRole } : u));
      toast.success('Role updated.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update role.');
    }
  };

  return (
    <div className="fade-in">
      <div className="admin-toolbar">
        <div className="table-search-wrap" style={{ maxWidth: 320 }}>
          <Search size={15} className="table-search-icon" />
          <input
            type="text" className="table-search-input" placeholder="Search by name or email…"
            value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
        <select className="table-filter-select" value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }}>
          <option value="">All Roles</option>
          <option value="student">Student</option>
          <option value="faculty">Faculty</option>
          <option value="admin">Admin</option>
        </select>
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {[...Array(6)].map((_, i) => <div key={i} className="skeleton" style={{ height: 56 }} />)}
        </div>
      ) : users.length > 0 ? (
        <>
          <div className="admin-table-wrap card" style={{ padding: 0 }}>
            <table className="admin-table">
              <thead>
                <tr><th>Name</th><th>Email</th><th>Role</th><th>Branch</th><th>Joined</th><th>Status</th><th></th></tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u._id}>
                    <td>{u.name}</td>
                    <td>{u.email}</td>
                    <td>
                      <select
                        className="table-filter-select" style={{ padding: '4px 8px', fontSize: 12 }}
                        value={u.role}
                        onChange={(e) => handleRoleChange(u._id, e.target.value)}
                        disabled={u._id === currentUser.id}
                      >
                        <option value="student">Student</option>
                        <option value="faculty">Faculty</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                    <td>{u.branch || '—'}</td>
                    <td>{format(new Date(u.createdAt), 'MMM d, yyyy')}</td>
                    <td>
                      <span className={`badge badge-${u.isActive ? 'success' : 'danger'}`}>
                        {u.isActive ? 'Active' : 'Disabled'}
                      </span>
                    </td>
                    <td>
                      {u._id !== currentUser.id && (
                        <button
                          className="admin-row-action"
                          title={u.isActive ? 'Deactivate user' : 'Activate user'}
                          onClick={() => handleToggle(u._id)}
                        >
                          {u.isActive ? <UserX size={14} /> : <UserCheck size={14} />}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pagination.pages > 1 && (
            <div className="pagination">
              <button className="btn btn-outline btn-sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Prev</button>
              <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Page {page} of {pagination.pages} ({pagination.total} total)</span>
              <button className="btn btn-outline btn-sm" disabled={page >= pagination.pages} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          )}
        </>
      ) : (
        <EmptyState icon={Users} title="No users found" description="Try adjusting your search or filters." />
      )}
    </div>
  );
}
