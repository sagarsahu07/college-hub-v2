import { Link } from 'react-router-dom';
import { BookOpen, Github, Mail } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import './Footer.css';

export default function Footer() {
  const { isStudent } = useAuth();

  return (
    <footer className="footer">
      <div className="container footer-inner">
        <div className="footer-brand">
          <div className="footer-logo">
            <div className="logo-icon"><BookOpen size={16} /></div>
            <span>College<strong>Hub</strong></span>
          </div>
          <p className="footer-tagline">Notes, PYQs and assignments — all in one place.</p>
        </div>

        <div className="footer-links">
          <div className="footer-col">
            <h4>Resources</h4>
            <Link to="/notes">Notes</Link>
            <Link to="/pyqs">PYQs</Link>
            <Link to="/assignments">Assignments</Link>
          </div>
          <div className="footer-col">
            <h4>Account</h4>
            <Link to="/dashboard">Dashboard</Link>
            {!isStudent && <Link to="/upload">Upload</Link>}
            <Link to="/notices">Notices</Link>
          </div>
          <div className="footer-col">
            <h4>Connect</h4>
            <a href="mailto:support@collegehub.app"><Mail size={13} /> Support</a>
            <a href="https://github.com" target="_blank" rel="noreferrer"><Github size={13} /> GitHub</a>
          </div>
        </div>
      </div>
      <div className="footer-bottom">
        <p>© {new Date().getFullYear()} CollegeHub. Built for students, by students.</p>
      </div>
    </footer>
  );
}
