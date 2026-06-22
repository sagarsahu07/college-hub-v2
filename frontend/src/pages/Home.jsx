import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, FileText, Bell, Upload, TrendingUp, Users, Download, ArrowRight, Zap, Shield, Star } from 'lucide-react';
import { resourcesAPI, noticesAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import ResourceCard from '../components/resources/ResourceCard';
import { formatDistanceToNow } from 'date-fns';
import './Home.css';

const CATEGORIES = [
  { icon: FileText,  label: 'Notes',       to: '/notes',       color: 'primary',   desc: 'Lecture notes & study material' },
  { icon: BookOpen,  label: 'PYQs',        to: '/pyqs',        color: 'accent',    desc: 'Previous year question papers' },
  { icon: FileText,  label: 'Assignments',  to: '/assignments', color: 'secondary', desc: 'Faculty-posted assignments' },
  { icon: Bell,      label: 'Notices',      to: '/notices',     color: 'danger',    desc: 'Important announcements' },
];

const BRANCHES = [
  { code: 'CSE', name: 'Computer Science', emoji: '💻' },
  { code: 'ECE', name: 'Electronics',      emoji: '📡' },
  { code: 'ME',  name: 'Mechanical',       emoji: '⚙️' },
  { code: 'Civil', name: 'Civil Engg',     emoji: '🏗️' },
  { code: 'EEE', name: 'Electrical',       emoji: '⚡' },
  { code: 'IT',  name: 'Info Technology',  emoji: '🖥️' },
];

export default function Home() {
  const { user } = useAuth();
  const [trending, setTrending] = useState([]);
  const [notices, setNotices] = useState([]);
  const [loadingTrending, setLoadingTrending] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [trendRes, noticeRes] = await Promise.all([
          resourcesAPI.getTrending(),
          noticesAPI.getAll({ limit: 4 }),
        ]);
        setTrending(trendRes.data.data || []);
        setNotices(noticeRes.data.data || []);
      } catch (e) {
        console.error(e);
      } finally {
        setLoadingTrending(false);
      }
    };
    fetchData();
  }, []);

  return (
    <div className="home">
      {/* ── Hero ─────────────────────────────────────────────────────────────── */}
      <section className="hero">
        <div className="hero-bg-grid" />
        <div className="hero-blob hero-blob-1" />
        <div className="hero-blob hero-blob-2" />

        <div className="container hero-inner">
          <div className="hero-badge">
            <Zap size={13} /> India&apos;s smartest college resource platform
          </div>

          <h1 className="hero-title">
            Everything your college<br />
            <span className="hero-gradient">needs, in one place.</span>
          </h1>

          <p className="hero-subtitle">
            Notes, PYQs, assignments and announcements — curated, searchable,<br className="desktop-only" />
            and always up to date. For students, by students.
          </p>

          <div className="hero-cta">
            {user ? (
              <>
                <Link to="/notes" className="btn btn-primary btn-lg">
                  Browse Resources <ArrowRight size={18} />
                </Link>
                {(user.role === 'faculty' || user.role === 'admin') && (
                  <Link to="/upload" className="btn btn-outline btn-lg">
                    <Upload size={18} /> Share a Resource
                  </Link>
                )}
              </>
            ) : (
              <>
                <Link to="/register" className="btn btn-primary btn-lg">
                  Get Started Free <ArrowRight size={18} />
                </Link>
                <Link to="/notes" className="btn btn-outline btn-lg">
                  Browse Resources
                </Link>
              </>
            )}
          </div>

          <div className="hero-stats">
            <div className="hero-stat"><strong>5,000+</strong><span>Resources</span></div>
            <div className="hero-stat-div" />
            <div className="hero-stat"><strong>2,000+</strong><span>Students</span></div>
            <div className="hero-stat-div" />
            <div className="hero-stat"><strong>50+</strong><span>Subjects</span></div>
            <div className="hero-stat-div" />
            <div className="hero-stat"><strong>8</strong><span>Branches</span></div>
          </div>
        </div>
      </section>

      {/* ── Categories ───────────────────────────────────────────────────────── */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <h2 className="section-title">Quick Access</h2>
            <p className="section-sub">Jump right into what you need</p>
          </div>
          <div className="categories-grid">
            {CATEGORIES.map(({ icon: Icon, label, to, color, desc }) => (
              <Link key={to} to={to} className={`category-card color-${color}`}>
                <div className={`cat-icon-wrap icon-${color}`}><Icon size={26} /></div>
                <div>
                  <h3 className="cat-label">{label}</h3>
                  <p className="cat-desc">{desc}</p>
                </div>
                <ArrowRight size={18} className="cat-arrow" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── Branches ─────────────────────────────────────────────────────────── */}
      <section className="section section-alt">
        <div className="container">
          <div className="section-header">
            <h2 className="section-title">Browse by Branch</h2>
          </div>
          <div className="branches-grid">
            {BRANCHES.map(({ code, name, emoji }) => (
              <Link key={code} to={`/notes?branch=${code}`} className="branch-card">
                <span className="branch-emoji">{emoji}</span>
                <strong className="branch-code">{code}</strong>
                <span className="branch-name">{name}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── Trending Resources ────────────────────────────────────────────────── */}
      <section className="section">
        <div className="container">
          <div className="section-header flex-between">
            <div>
              <h2 className="section-title"><TrendingUp size={22} style={{ display: 'inline', marginRight: 8, color: 'var(--accent)' }} />Trending Now</h2>
              <p className="section-sub">Most downloaded resources this week</p>
            </div>
            <Link to="/notes" className="btn btn-outline btn-sm">See all</Link>
          </div>

          {loadingTrending ? (
            <div className="grid-auto">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="skeleton" style={{ height: 240 }} />
              ))}
            </div>
          ) : trending.length > 0 ? (
            <div className="grid-auto">
              {trending.slice(0, 4).map(r => <ResourceCard key={r._id} resource={r} />)}
            </div>
          ) : (
            <div className="empty-state">
              <BookOpen size={40} />
              {(user?.role === 'faculty' || user?.role === 'admin') ? (
                <>
                  <p>No resources yet. Be the first to upload!</p>
                  <Link to="/upload" className="btn btn-primary btn-sm">Upload Now</Link>
                </>
              ) : (
                <p>No resources yet. Check back soon!</p>
              )}
            </div>
          )}
        </div>
      </section>

      {/* ── Latest Notices ────────────────────────────────────────────────────── */}
      {notices.length > 0 && (
        <section className="section section-alt">
          <div className="container">
            <div className="section-header flex-between">
              <h2 className="section-title"><Bell size={20} style={{ display: 'inline', marginRight: 8, color: 'var(--danger)' }} />Latest Notices</h2>
              <Link to="/notices" className="btn btn-outline btn-sm">View all</Link>
            </div>
            <div className="notices-list">
              {notices.map(n => (
                <div key={n._id} className={`notice-item priority-${n.priority}`}>
                  <div className={`notice-dot dot-${n.category}`} />
                  <div className="notice-content">
                    <h4 className="notice-title">{n.title}</h4>
                    <p className="notice-msg">{n.message.slice(0, 120)}{n.message.length > 120 ? '…' : ''}</p>
                    <span className="notice-time">{formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}</span>
                  </div>
                  <span className={`badge badge-${n.priority === 'high' ? 'danger' : n.priority === 'medium' ? 'warning' : 'muted'}`}>
                    {n.category}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── Features ─────────────────────────────────────────────────────────── */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <h2 className="section-title">Built for real students</h2>
          </div>
          <div className="features-grid">
            {[
              { icon: Shield, title: 'Faculty-Verified', desc: 'All resources are uploaded and verified by faculty.' },
              { icon: Download, title: 'Free Downloads', desc: 'Every resource is free to download — no paywalls ever.' },
              { icon: Users, title: 'Community Driven', desc: 'Students and faculty collaborate to keep content fresh.' },
              { icon: Star, title: 'Like & Upvote', desc: 'Surface the best notes through community ratings.' },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="feature-card card">
                <div className="feature-icon"><Icon size={22} /></div>
                <h3>{title}</h3>
                <p>{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ──────────────────────────────────────────────────────────────── */}
      {!user && (
        <section className="cta-section">
          <div className="container">
            <div className="cta-card">
              <h2>Ready to ace your semester?</h2>
              <p>Join thousands of students already using CollegeHub.</p>
              <Link to="/register" className="btn btn-primary btn-lg">
                Create Free Account <ArrowRight size={18} />
              </Link>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
