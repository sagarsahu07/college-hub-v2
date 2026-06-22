import { Suspense, lazy } from 'react';
import { Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import ProtectedRoute from './components/common/ProtectedRoute';
import ErrorBoundary from './components/common/ErrorBoundary';
import PageLoader from './components/common/PageLoader';

// Home stays eager — it's the near-universal landing page, so lazy-loading it
// would only add an unnecessary loading flash for the most common entry point.
import Home from './pages/Home';

// Everything else is code-split per route. Most users only ever visit a
// handful of these pages per session, so there's no reason to ship the
// admin panel's chart code, the assignment form, etc. in the initial bundle.
const LoginPage = lazy(() => import('./pages/Auth').then(m => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('./pages/Auth').then(m => ({ default: m.RegisterPage })));
const ForgotPasswordPage = lazy(() => import('./pages/Auth').then(m => ({ default: m.ForgotPasswordPage })));
const ResetPasswordPage = lazy(() => import('./pages/Auth').then(m => ({ default: m.ResetPasswordPage })));

const NotesPage = lazy(() => import('./pages/ResourcesPage'));
const PYQsPage = lazy(() => import('./pages/ResourcesPage').then(m => ({ default: m.PYQsPage })));
const ResourceDetailsPage = lazy(() => import('./pages/ResourceDetailsPage'));
const UploadPage = lazy(() => import('./pages/UploadPage'));
const AssignmentsPage = lazy(() => import('./pages/AssignmentsPage'));
const NoticesPage = lazy(() => import('./pages/NoticesPage'));
const BookmarksPage = lazy(() => import('./pages/BookmarksPage'));
const NotificationsPage = lazy(() => import('./pages/NotificationsPage'));
const ReportsPage = lazy(() => import('./pages/ReportsPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const MyUploadsPage = lazy(() => import('./pages/MyUploadsPage'));
const DownloadHistoryPage = lazy(() => import('./pages/DownloadHistoryPage'));
const AdminPage = lazy(() => import('./pages/AdminPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

export default function App() {
  return (
    <div className="page-wrapper">
      <Toaster
        position="top-center"
        toastOptions={{
          duration: 3500,
          style: {
            background: 'var(--bg-card)',
            color: 'var(--text)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            fontSize: '14px',
            fontFamily: 'var(--font-body)',
            boxShadow: 'var(--shadow-lg)',
          },
          success: { iconTheme: { primary: 'var(--secondary)', secondary: 'white' } },
          error: { iconTheme: { primary: 'var(--danger)', secondary: 'white' } },
        }}
      />

      <Navbar />

      <main className="main-content">
        <ErrorBoundary>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              {/* Public */}
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password/:token" element={<ResetPasswordPage />} />

              <Route path="/notes" element={<NotesPage />} />
              <Route path="/pyqs" element={<PYQsPage />} />
              <Route path="/resources/:id" element={<ResourceDetailsPage />} />
              <Route path="/notices" element={<NoticesPage />} />

              {/* Authenticated — any role */}
              <Route path="/upload" element={<ProtectedRoute roles={['faculty', 'admin']}><UploadPage /></ProtectedRoute>} />
              <Route path="/assignments" element={<ProtectedRoute><AssignmentsPage /></ProtectedRoute>} />
              <Route path="/bookmarks" element={<ProtectedRoute><BookmarksPage /></ProtectedRoute>} />
              <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
              <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
              <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
              <Route path="/dashboard/uploads" element={<ProtectedRoute><MyUploadsPage /></ProtectedRoute>} />
              <Route path="/dashboard/downloads" element={<ProtectedRoute><DownloadHistoryPage /></ProtectedRoute>} />

              {/* Faculty + Admin only */}
              <Route path="/reports" element={<ProtectedRoute roles={['faculty', 'admin']}><ReportsPage /></ProtectedRoute>} />

              {/* Admin only */}
              <Route path="/admin/*" element={<ProtectedRoute roles={['admin']}><AdminPage /></ProtectedRoute>} />

              {/* 404 */}
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </main>

      <Footer />
    </div>
  );
}
