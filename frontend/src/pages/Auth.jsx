import { useState } from 'react';
import { Link, useNavigate, useLocation, useParams } from 'react-router-dom';
import { BookOpen, Eye, EyeOff, Loader } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authAPI } from '../utils/api';
import toast from 'react-hot-toast';
import './Auth.css';

// ── Login ────────────────────────────────────────────────────────────────────
export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/dashboard';

  const [form, setForm] = useState({ email: '', password: '', rememberMe: false });
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(form);
      toast.success('Welcome back! 👋');
      navigate(from, { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Log in to access your resources">
      <form onSubmit={handleSubmit} className="auth-form">
        <div className="form-group">
          <label className="form-label">Email address</label>
          <input
            type="email" className="form-input" placeholder="you@college.edu"
            value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
            required autoComplete="email" autoFocus
          />
        </div>

        <div className="form-group">
          <label className="form-label">Password</label>
          <div className="pwd-wrap">
            <input
              type={showPwd ? 'text' : 'password'}
              className="form-input" placeholder="Your password"
              value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
              required autoComplete="current-password"
            />
            <button type="button" className="pwd-toggle" onClick={() => setShowPwd(s => !s)}>
              {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <div className="auth-row-between">
          <label className="remember-me-label">
            <input
              type="checkbox" checked={form.rememberMe}
              onChange={(e) => setForm(f => ({ ...f, rememberMe: e.target.checked }))}
            />
            Remember me
          </label>
          <Link to="/forgot-password" className="forgot-pwd-link">Forgot password?</Link>
        </div>

        <button type="submit" className="btn btn-primary btn-lg auth-submit" disabled={loading}>
          {loading ? <><Loader size={16} className="spin" /> Logging in…</> : 'Log In'}
        </button>

        <p className="auth-switch">
          Don&apos;t have an account? <Link to="/register">Sign up free</Link>
        </p>
      </form>
    </AuthLayout>
  );
}

// ── Register ─────────────────────────────────────────────────────────────────
export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '', email: '', password: '', role: 'student', branch: '', semester: '',
  });
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password.length < 6) { toast.error('Password must be at least 6 characters.'); return; }
    setLoading(true);
    try {
      await register(form);
      toast.success('Account created! Welcome to CollegeHub 🎉');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Create account" subtitle="Join thousands of students on CollegeHub">
      <form onSubmit={handleSubmit} className="auth-form">
        <div className="form-group">
          <label className="form-label">Full Name</label>
          <input type="text" className="form-input" placeholder="Aarav Sharma"
            value={form.name} onChange={set('name')} required autoFocus />
        </div>

        <div className="form-group">
          <label className="form-label">Email</label>
          <input type="email" className="form-input" placeholder="you@college.edu"
            value={form.email} onChange={set('email')} required />
        </div>

        <div className="form-group">
          <label className="form-label">Password</label>
          <div className="pwd-wrap">
            <input type={showPwd ? 'text' : 'password'} className="form-input"
              placeholder="Min 6 characters"
              value={form.password} onChange={set('password')} required />
            <button type="button" className="pwd-toggle" onClick={() => setShowPwd(s => !s)}>
              {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">I am a…</label>
            <select className="form-select" value={form.role} onChange={set('role')}>
              <option value="student">Student</option>
              <option value="faculty">Faculty</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Branch</label>
            <select className="form-select" value={form.branch} onChange={set('branch')}>
              <option value="">Select branch</option>
              {['CSE','ECE','ME','Civil','EEE','IT','MBA','MCA','Other'].map(b => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </div>
        </div>

        {form.role === 'student' && (
          <div className="form-group">
            <label className="form-label">Semester</label>
            <select className="form-select" value={form.semester} onChange={set('semester')}>
              <option value="">Select semester</option>
              {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Semester {s}</option>)}
            </select>
          </div>
        )}

        <button type="submit" className="btn btn-primary btn-lg auth-submit" disabled={loading}>
          {loading ? <><Loader size={16} className="spin" /> Creating account…</> : 'Create Account'}
        </button>

        <p className="auth-switch">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </form>
    </AuthLayout>
  );
}

// ── Forgot Password ──────────────────────────────────────────────────────────
export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await authAPI.forgotPassword(email);
      setSent(true);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <AuthLayout title="Check your email" subtitle="">
        <div style={{ textAlign: 'center' }}>
          <p style={{ color: 'var(--text-muted)', marginBottom: 20, lineHeight: 1.6 }}>
            If an account exists for <strong>{email}</strong>, we&apos;ve sent a password reset link.
            It expires in 1 hour.
          </p>
          <Link to="/login" className="btn btn-primary">Back to Login</Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Forgot password?" subtitle="Enter your email and we'll send you a reset link">
      <form onSubmit={handleSubmit} className="auth-form">
        <div className="form-group">
          <label className="form-label">Email address</label>
          <input
            type="email" className="form-input" placeholder="you@college.edu"
            value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus
          />
        </div>
        <button type="submit" className="btn btn-primary btn-lg auth-submit" disabled={loading}>
          {loading ? <><Loader size={16} className="spin" /> Sending…</> : 'Send Reset Link'}
        </button>
        <p className="auth-switch">
          Remembered your password? <Link to="/login">Log in</Link>
        </p>
      </form>
    </AuthLayout>
  );
}

// ── Reset Password ───────────────────────────────────────────────────────────
export function ResetPasswordPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const { updateUser } = useAuth();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password.length < 6) { toast.error('Password must be at least 6 characters.'); return; }
    if (password !== confirmPassword) { toast.error('Passwords do not match.'); return; }

    setLoading(true);
    try {
      const { data } = await authAPI.resetPassword(token, password);
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      updateUser(data.user);
      toast.success('Password reset! You are now logged in.');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Reset link is invalid or expired.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Set a new password" subtitle="Choose a strong password for your account">
      <form onSubmit={handleSubmit} className="auth-form">
        <div className="form-group">
          <label className="form-label">New Password</label>
          <div className="pwd-wrap">
            <input
              type={showPwd ? 'text' : 'password'} className="form-input"
              placeholder="Min 6 characters"
              value={password} onChange={(e) => setPassword(e.target.value)} required autoFocus
            />
            <button type="button" className="pwd-toggle" onClick={() => setShowPwd(s => !s)}>
              {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Confirm New Password</label>
          <input
            type={showPwd ? 'text' : 'password'} className="form-input"
            placeholder="Re-enter password"
            value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required
          />
        </div>
        <button type="submit" className="btn btn-primary btn-lg auth-submit" disabled={loading}>
          {loading ? <><Loader size={16} className="spin" /> Resetting…</> : 'Reset Password'}
        </button>
      </form>
    </AuthLayout>
  );
}

// ── Shared layout ─────────────────────────────────────────────────────────────
function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="auth-page">
      <div className="auth-card card">
        <div className="auth-header">
          <Link to="/" className="auth-logo">
            <div className="logo-icon"><BookOpen size={18} /></div>
            College<strong>Hub</strong>
          </Link>
          <h1 className="auth-title">{title}</h1>
          <p className="auth-subtitle">{subtitle}</p>
        </div>
        {children}
      </div>
    </div>
  );
}
