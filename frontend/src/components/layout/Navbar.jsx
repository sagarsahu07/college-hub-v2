import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { BookOpen, Bell, Upload, LogOut, Menu, X, Moon, Sun, User, LayoutDashboard, ChevronDown, Bookmark } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import NotificationBell from './NotificationBell';
import './Navbar.css';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
    setMenuOpen(false);
  };

  const navLinks = [
    { to: '/notes',       label: 'Notes' },
    { to: '/pyqs',        label: 'PYQs' },
    { to: '/assignments', label: 'Assignments' },
    { to: '/notices',     label: 'Notices' },
  ];

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        {/* Logo */}
        <Link to="/" className="navbar-logo" onClick={() => setMenuOpen(false)}>
          <div className="logo-icon"><BookOpen size={20} /></div>
          <span>College<strong>Hub</strong></span>
        </Link>

        {/* Desktop nav links */}
        <ul className="navbar-links">
          {navLinks.map(({ to, label }) => (
            <li key={to}>
              <Link to={to} className={`nav-link ${pathname.startsWith(to) ? 'active' : ''}`}>
                {label}
              </Link>
            </li>
          ))}
        </ul>

        {/* Right actions */}
        <div className="navbar-actions">
          <button className="icon-btn" onClick={toggleTheme} title="Toggle theme">
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          {user ? (
            <>
              <NotificationBell />
              {(user.role === 'faculty' || user.role === 'admin') && (
                <Link to="/upload" className="btn btn-primary btn-sm">
                  <Upload size={14} /> Upload
                </Link>
              )}

              <div className="user-dropdown" onMouseLeave={() => setDropdownOpen(false)}>
                <button className="user-trigger" onClick={() => setDropdownOpen(o => !o)}>
                  <div className="user-avatar">
                    {user.avatar
                      ? <img src={user.avatar} alt={user.name} />
                      : user.name?.[0]?.toUpperCase()}
                  </div>
                  <span className="user-name">{user.name?.split(' ')[0]}</span>
                  <ChevronDown size={14} />
                </button>

                {dropdownOpen && (
                  <div className="dropdown-menu">
                    <div className="dropdown-header">
                      <p className="dh-name">{user.name}</p>
                      <p className="dh-role">{user.role} · {user.branch || 'No branch'}</p>
                    </div>
                    <Link to="/dashboard" className="dropdown-item" onClick={() => setDropdownOpen(false)}>
                      <LayoutDashboard size={15} /> Dashboard
                    </Link>
                    <Link to="/bookmarks" className="dropdown-item" onClick={() => setDropdownOpen(false)}>
                      <Bookmark size={15} /> Bookmarks
                    </Link>
                    <Link to="/profile" className="dropdown-item" onClick={() => setDropdownOpen(false)}>
                      <User size={15} /> My Profile
                    </Link>
                    {user.role === 'admin' && (
                      <Link to="/admin" className="dropdown-item" onClick={() => setDropdownOpen(false)}>
                        <Bell size={15} /> Admin Panel
                      </Link>
                    )}
                    <button className="dropdown-item danger" onClick={handleLogout}>
                      <LogOut size={15} /> Log Out
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="auth-buttons">
              <Link to="/login" className="btn btn-ghost btn-sm">Log in</Link>
              <Link to="/register" className="btn btn-primary btn-sm">Sign up</Link>
            </div>
          )}

          {/* Hamburger */}
          <button className="hamburger" onClick={() => setMenuOpen(o => !o)}>
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="mobile-menu">
          {navLinks.map(({ to, label }) => (
            <Link key={to} to={to} className="mobile-link" onClick={() => setMenuOpen(false)}>{label}</Link>
          ))}
          {user ? (
            <>
              <Link to="/dashboard" className="mobile-link" onClick={() => setMenuOpen(false)}>Dashboard</Link>
              <Link to="/bookmarks" className="mobile-link" onClick={() => setMenuOpen(false)}>Bookmarks</Link>
              <Link to="/notifications" className="mobile-link" onClick={() => setMenuOpen(false)}>Notifications</Link>
              <Link to="/profile" className="mobile-link" onClick={() => setMenuOpen(false)}>My Profile</Link>
              {user.role === 'admin' && (
                <Link to="/admin" className="mobile-link" onClick={() => setMenuOpen(false)}>Admin Panel</Link>
              )}
              {(user.role === 'faculty' || user.role === 'admin') && (
                <Link to="/upload" className="mobile-link" onClick={() => setMenuOpen(false)}>Upload Resource</Link>
              )}
              <button className="mobile-link danger" onClick={handleLogout}>Log Out</button>
            </>
          ) : (
            <>
              <Link to="/login" className="mobile-link" onClick={() => setMenuOpen(false)}>Log In</Link>
              <Link to="/register" className="mobile-link" onClick={() => setMenuOpen(false)}>Sign Up</Link>
            </>
          )}
        </div>
      )}
    </nav>
  );
}
