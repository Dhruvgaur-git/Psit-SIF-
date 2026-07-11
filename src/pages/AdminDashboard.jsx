import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  isAuthenticated,
  login,
  logout,
  getLockoutMinutes,
  getRemainingAttempts,
  clearLockoutByAdmin,
  refreshSession,
} from '../services/authService';
import {
  getReports,
  getSessions,
  availableSessions,
  addReport,
  updateReport,
  deleteReport,
  deriveSession,
} from '../services/reportsService';
import psitLogo from '../assets/psit_sif_logo.png';
import './AdminDashboard.css';

const AdminDashboard = () => {
  const navigate = useNavigate();

  // Auth state
  const [isLoggedIn, setIsLoggedIn] = useState(isAuthenticated());
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [lockoutMins, setLockoutMins] = useState(getLockoutMinutes());
  const [attemptsLeft, setAttemptsLeft] = useState(getRemainingAttempts());

  // Dashboard state
  const [reports, setReports] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [selectedSession, setSelectedSession] = useState('all');
  const [filteredReports, setFilteredReports] = useState([]);

  // Modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [editingReport, setEditingReport] = useState(null);
  const [deletingReport, setDeletingReport] = useState(null);
  const [formError, setFormError] = useState('');

  // Form fields
  const [formSession, setFormSession] = useState('');
  const [formTitle, setFormTitle] = useState('');
  const [formDate, setFormDate] = useState('');
  const [formBrief, setFormBrief] = useState('');
  const [formImage, setFormImage] = useState('');
  const [formReportLink, setFormReportLink] = useState('');

  // Refresh lockout display periodically
  useEffect(() => {
    const interval = setInterval(() => {
      setLockoutMins(getLockoutMinutes());
      setAttemptsLeft(getRemainingAttempts());
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  // Load data when logged in
  useEffect(() => {
    if (isLoggedIn) loadData();
  }, [isLoggedIn]);

  // Refresh session on user activity
  const onUserActivity = useCallback(() => {
    if (isLoggedIn) refreshSession();
  }, [isLoggedIn]);

  useEffect(() => {
    window.addEventListener('click', onUserActivity);
    window.addEventListener('keypress', onUserActivity);
    return () => {
      window.removeEventListener('click', onUserActivity);
      window.removeEventListener('keypress', onUserActivity);
    };
  }, [onUserActivity]);

  const loadData = () => {
    const reps = getReports();
    const sess = getSessions();
    setReports(reps);
    setSessions(sess);
    applyFilter(reps, selectedSession);
  };

  const applyFilter = (reps, session) => {
    let filtered;
    if (session === 'all') {
      filtered = [...reps];
    } else {
      filtered = reps.filter((r) => r.session === session);
    }
    filtered.sort((a, b) => {
      if (!a.date && !b.date) return 0;
      if (!a.date) return 1;
      if (!b.date) return -1;
      return new Date(b.date) - new Date(a.date);
    });
    setFilteredReports(filtered);
  };

  const onFilterChange = (e) => {
    const val = e.target.value;
    setSelectedSession(val);
    applyFilter(reports, val);
  };

  // === Login ===
  const handleLogin = async (e) => {
    e.preventDefault();
    if (!password.trim()) {
      setLoginError('Please enter a password.');
      return;
    }
    setLoginLoading(true);
    setLoginError('');
    const err = await login(password);
    setLoginLoading(false);
    if (err) {
      setLoginError(err);
      setAttemptsLeft(getRemainingAttempts());
      setLockoutMins(getLockoutMinutes());
    } else {
      setIsLoggedIn(true);
      setPassword('');
    }
  };

  const handleLogout = () => {
    logout();
    setIsLoggedIn(false);
    setPassword('');
    setLoginError('');
  };

  const handleResetLockout = () => {
    clearLockoutByAdmin();
    setLockoutMins(0);
    setAttemptsLeft(getRemainingAttempts());
  };

  // === CRUD ===
  const resetForm = () => {
    setFormSession('');
    setFormTitle('');
    setFormDate('');
    setFormBrief('');
    setFormImage('');
    setFormReportLink('');
    setFormError('');
  };

  const openAddModal = () => {
    resetForm();
    setShowAddModal(true);
  };

  const openEditModal = (report) => {
    setEditingReport(report);
    setFormSession(report.session || '');
    setFormTitle(report.title || '');
    setFormDate(report.date || '');
    setFormBrief(report.brief || '');
    setFormImage(report.image || '');
    setFormReportLink(report.reportLink || '');
    setFormError('');
    setShowEditModal(true);
  };

  const openDeleteModal = (report) => {
    setDeletingReport(report);
    setShowDeleteModal(true);
  };

  const validateForm = () => {
    if (!formTitle.trim()) return 'Title is required.';
    if (formTitle.length > 200) return 'Title must be under 200 characters.';
    if (!formBrief.trim()) return 'Brief description is required.';
    if (formBrief.length > 1000) return 'Brief must be under 1000 characters.';
    if (!formReportLink.trim()) return 'Report PDF link is required.';
    try {
      new URL(formReportLink);
    } catch {
      return 'Report PDF link must be a valid URL.';
    }
    return null;
  };

  const handleSaveAdd = () => {
    const err = validateForm();
    if (err) {
      setFormError(err);
      return;
    }
    const session = formSession || deriveSession(formDate || undefined);
    addReport({
      title: formTitle.trim(),
      brief: formBrief.trim(),
      image: formImage.trim() || '/fet1.png',
      reportLink: formReportLink.trim(),
      date: formDate || '',
      session,
    });
    setShowAddModal(false);
    resetForm();
    loadData();
  };

  const handleSaveEdit = () => {
    const err = validateForm();
    if (err) {
      setFormError(err);
      return;
    }
    const session = formSession || deriveSession(formDate || undefined);
    updateReport({
      ...editingReport,
      title: formTitle.trim(),
      brief: formBrief.trim(),
      image: formImage.trim() || '/fet1.png',
      reportLink: formReportLink.trim(),
      date: formDate || '',
      session,
    });
    setShowEditModal(false);
    resetForm();
    loadData();
  };

  const handleDelete = () => {
    if (deletingReport) {
      deleteReport(deletingReport.sno);
      setShowDeleteModal(false);
      setDeletingReport(null);
      loadData();
    }
  };

  const truncate = (text, len = 80) => {
    if (!text) return '';
    return text.length > len ? text.slice(0, len) + '…' : text;
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  // Filtered sessions for display
  const getDisplaySessions = () => {
    const unique = [...new Set(filteredReports.map((r) => r.session))];
    return unique.sort((a, b) => {
      const ya = parseInt(a.split('-')[0], 10);
      const yb = parseInt(b.split('-')[0], 10);
      return yb - ya;
    });
  };

  const getReportsForSession = (session) => {
    return filteredReports
      .filter((r) => r.session === session)
      .sort((a, b) => {
        if (!a.date && !b.date) return 0;
        if (!a.date) return 1;
        if (!b.date) return -1;
        return new Date(b.date) - new Date(a.date);
      });
  };

  // ==================== RENDER ====================

  // --- Login Screen ---
  if (!isLoggedIn) {
    return (
      <div className="admin-login-wrapper">
        <div className="admin-login-card">
          <img src={psitLogo} alt="PSIT SIF" className="admin-login-logo" />
          <h2>Admin Portal</h2>
          <p className="admin-subtitle">IIC Reports Management System</p>

          {/* Security notice */}
          <div className="admin-security-notice">
            <i className="fa fa-shield"></i>
            <span>Security Verification Required — Enter your admin credentials to proceed.</span>
          </div>

          {/* Lockout alert */}
          {lockoutMins > 0 && (
            <div className="admin-lockout-alert">
              <p>
                <i className="fa fa-clock-o"></i> Account locked for {lockoutMins} minute
                {lockoutMins !== 1 ? 's' : ''}.
              </p>
              <button className="admin-lockout-reset" onClick={handleResetLockout}>
                Reset Lockout
              </button>
            </div>
          )}

          <form className="admin-login-form" onSubmit={handleLogin}>
            <input
              type="password"
              className="admin-input"
              placeholder="Enter admin password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={lockoutMins > 0}
              autoFocus
            />
            <button
              type="submit"
              className="admin-login-btn"
              disabled={loginLoading || lockoutMins > 0}
            >
              {loginLoading ? 'Verifying…' : 'Sign In'}
            </button>
          </form>

          {loginError && <div className="admin-error" style={{ marginTop: 12 }}>{loginError}</div>}

          {attemptsLeft < 5 && attemptsLeft > 0 && (
            <p className="admin-attempts-warning" style={{ marginTop: 8 }}>
              {attemptsLeft} attempt{attemptsLeft !== 1 ? 's' : ''} remaining
            </p>
          )}

          <p className="admin-login-footer">
            Session ends on page refresh · 5 attempts max
          </p>
        </div>
      </div>
    );
  }

  // --- Dashboard ---
  const displaySessions = getDisplaySessions();

  return (
    <div className="admin-dashboard">
      {/* Sidebar */}
      <aside className="admin-sidebar">
        <div className="admin-sidebar-logo">
          <img src={psitLogo} alt="PSIT SIF" />
          <div className="admin-role">Admin Panel</div>
        </div>
        <nav className="admin-nav">
          <div className="admin-nav-item active">
            <i className="fa fa-file-text"></i>
            IIC Reports
          </div>
          <div className="admin-nav-item disabled">
            <i className="fa fa-users"></i>
            Users
            <span className="admin-nav-soon">Soon</span>
          </div>
        </nav>
        <div className="admin-sidebar-logout">
          <button className="admin-logout-btn" onClick={handleLogout}>
            <i className="fa fa-sign-out"></i>
            Logout
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="admin-main">
        {/* Topbar */}
        <div className="admin-topbar">
          <div className="admin-topbar-left">
            <h2>
              <i className="fa fa-file-text-o"></i>
              IIC Reports
            </h2>
            <p>Manage all published IIC reports</p>
          </div>
          <button className="admin-add-btn" onClick={openAddModal}>
            <i className="fa fa-plus"></i>
            Add Report
          </button>
        </div>

        {/* Stats + Filter */}
        <div className="admin-stats-row">
          <div className="admin-stat-card">
            <div className="admin-stat-icon red">
              <i className="fa fa-file-text"></i>
            </div>
            <div>
              <div className="admin-stat-value">{reports.length}</div>
              <div className="admin-stat-label">Total Reports</div>
            </div>
          </div>
          <div className="admin-stat-card">
            <div className="admin-stat-icon navy">
              <i className="fa fa-calendar"></i>
            </div>
            <div>
              <div className="admin-stat-value">{sessions.length}</div>
              <div className="admin-stat-label">Sessions</div>
            </div>
          </div>
          <div className="admin-stats-filter">
            <select
              className="admin-input"
              value={selectedSession}
              onChange={onFilterChange}
              style={{ minWidth: 160 }}
            >
              <option value="all">All Sessions</option>
              {sessions.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Content */}
        <div className="admin-content">
          {filteredReports.length === 0 ? (
            <div className="iic-empty" style={{ padding: '60px 20px' }}>
              <i className="fa fa-folder-open-o" style={{ fontSize: 48, color: '#bbb' }}></i>
              <p style={{ color: '#999', fontSize: 15 }}>No reports found.</p>
            </div>
          ) : (
            displaySessions.map((session) => {
              const sessionReports = getReportsForSession(session);
              if (sessionReports.length === 0) return null;
              return (
                <div key={session}>
                  <div className="admin-session-bar">
                    <span>
                      <i className="fa fa-calendar"></i> Session {session}
                    </span>
                    <span className="count">{sessionReports.length}</span>
                  </div>
                  <div className="admin-table-card">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>S.No</th>
                          <th>Photo</th>
                          <th>Title</th>
                          <th>Date</th>
                          <th>Brief</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {sessionReports.map((r) => (
                          <tr key={r.sno}>
                            <td>
                              <span className="admin-sno">{r.sno}</span>
                            </td>
                            <td>
                              <img
                                className="admin-thumb"
                                src={r.image || '/fet1.png'}
                                alt={r.title}
                                onError={(e) => {
                                  e.target.src = '/fet1.png';
                                }}
                              />
                            </td>
                            <td>
                              <strong style={{ color: '#1a237e', fontSize: 13 }}>{r.title}</strong>
                            </td>
                            <td style={{ whiteSpace: 'nowrap', fontSize: 12 }}>
                              {formatDate(r.date)}
                            </td>
                            <td>
                              <span className="admin-brief">{truncate(r.brief)}</span>
                            </td>
                            <td>
                              <div className="admin-actions">
                                <button
                                  className="admin-action-btn edit"
                                  title="Edit"
                                  onClick={() => openEditModal(r)}
                                >
                                  <i className="fa fa-pencil"></i>
                                </button>
                                <a
                                  className="admin-action-btn view"
                                  title="View PDF"
                                  href={r.reportLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
                                  <i className="fa fa-external-link"></i>
                                </a>
                                <button
                                  className="admin-action-btn delete"
                                  title="Delete"
                                  onClick={() => openDeleteModal(r)}
                                >
                                  <i className="fa fa-trash"></i>
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* ===== ADD MODAL ===== */}
      {showAddModal && (
        <div className="admin-modal-overlay" onClick={() => setShowAddModal(false)}>
          <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3>➕ Add New Report</h3>
              <button className="admin-modal-close" onClick={() => setShowAddModal(false)}>
                ✕
              </button>
            </div>
            <div className="admin-modal-body">
              {formError && <div className="admin-error" style={{ marginBottom: 12 }}>{formError}</div>}
              <div className="form-group">
                <label>Academic Session *</label>
                <select
                  className="admin-input"
                  value={formSession}
                  onChange={(e) => setFormSession(e.target.value)}
                >
                  <option value="">Auto-derive from date</option>
                  {availableSessions().map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Title *</label>
                <input
                  className="admin-input"
                  type="text"
                  maxLength={200}
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="Event title"
                />
              </div>
              <div className="form-group">
                <label>Date</label>
                <input
                  className="admin-input"
                  type="date"
                  value={formDate}
                  onChange={(e) => setFormDate(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>Brief Description *</label>
                <textarea
                  className="admin-input"
                  rows={4}
                  maxLength={1000}
                  value={formBrief}
                  onChange={(e) => setFormBrief(e.target.value)}
                  placeholder="Detailed description of the event"
                ></textarea>
              </div>
              <div className="form-group">
                <label>Image URL</label>
                <input
                  className="admin-input"
                  type="text"
                  value={formImage}
                  onChange={(e) => setFormImage(e.target.value)}
                  placeholder="https://... or leave blank for default"
                />
              </div>
              <div className="form-group">
                <label>Report PDF Link *</label>
                <input
                  className="admin-input"
                  type="text"
                  value={formReportLink}
                  onChange={(e) => setFormReportLink(e.target.value)}
                  placeholder="https://..."
                />
              </div>
            </div>
            <div className="admin-modal-footer">
              <button className="admin-btn-cancel" onClick={() => setShowAddModal(false)}>
                Cancel
              </button>
              <button className="admin-btn-save" onClick={handleSaveAdd}>
                Save Report
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===== EDIT MODAL ===== */}
      {showEditModal && editingReport && (
        <div className="admin-modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3>✏️ Edit Report</h3>
              <button className="admin-modal-close" onClick={() => setShowEditModal(false)}>
                ✕
              </button>
            </div>
            <div className="admin-modal-body">
              {formError && <div className="admin-error" style={{ marginBottom: 12 }}>{formError}</div>}
              <div className="form-group">
                <label>Academic Session *</label>
                <select
                  className="admin-input"
                  value={formSession}
                  onChange={(e) => setFormSession(e.target.value)}
                >
                  <option value="">Auto-derive from date</option>
                  {availableSessions().map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Title *</label>
                <input
                  className="admin-input"
                  type="text"
                  maxLength={200}
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>Date</label>
                <input
                  className="admin-input"
                  type="date"
                  value={formDate}
                  onChange={(e) => setFormDate(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>Brief Description *</label>
                <textarea
                  className="admin-input"
                  rows={4}
                  maxLength={1000}
                  value={formBrief}
                  onChange={(e) => setFormBrief(e.target.value)}
                ></textarea>
              </div>
              <div className="form-group">
                <label>Image URL</label>
                <input
                  className="admin-input"
                  type="text"
                  value={formImage}
                  onChange={(e) => setFormImage(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>Report PDF Link *</label>
                <input
                  className="admin-input"
                  type="text"
                  value={formReportLink}
                  onChange={(e) => setFormReportLink(e.target.value)}
                />
              </div>
            </div>
            <div className="admin-modal-footer">
              <button className="admin-btn-cancel" onClick={() => setShowEditModal(false)}>
                Cancel
              </button>
              <button className="admin-btn-save" onClick={handleSaveEdit}>
                Update Report
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===== DELETE MODAL ===== */}
      {showDeleteModal && deletingReport && (
        <div className="admin-modal-overlay" onClick={() => setShowDeleteModal(false)}>
          <div className="admin-modal delete-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3>
                <i className="fa fa-exclamation-triangle"></i> Delete Report
              </h3>
              <button className="admin-modal-close" onClick={() => setShowDeleteModal(false)}>
                ✕
              </button>
            </div>
            <div className="admin-delete-warning">
              <i className="fa fa-trash-o"></i>
              <p>
                Are you sure you want to permanently delete <strong>"{deletingReport.title}"</strong>?
                This cannot be undone.
              </p>
            </div>
            <div className="admin-modal-footer">
              <button className="admin-btn-cancel" onClick={() => setShowDeleteModal(false)}>
                Cancel
              </button>
              <button className="admin-btn-delete" onClick={handleDelete}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
