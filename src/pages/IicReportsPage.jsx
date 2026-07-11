import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../Components/Navbar';
import Footer from '../Components/Footer';
import { getReports, getSessions } from '../services/reportsService';
import './IicReportsPage.css';

const IicReportsPage = () => {
  const [allReports, setAllReports] = useState([]);
  const [filteredReports, setFilteredReports] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [selectedSession, setSelectedSession] = useState('all');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    const reports = getReports();
    const sess = getSessions();
    setAllReports(reports);
    setSessions(sess);
    applyFilter(reports, 'all');
  };

  const applyFilter = (reports, session) => {
    let filtered;
    if (session === 'all') {
      filtered = [...reports];
    } else {
      filtered = reports.filter((r) => r.session === session);
    }
    // Sort by date descending
    filtered.sort((a, b) => {
      if (!a.date && !b.date) return 0;
      if (!a.date) return 1;
      if (!b.date) return -1;
      return new Date(b.date) - new Date(a.date);
    });
    setFilteredReports(filtered);
  };

  const onSessionChange = (e) => {
    const value = e.target.value;
    setSelectedSession(value);
    applyFilter(allReports, value);
  };

  // Get unique sessions from filtered reports, sorted newest-first
  const getFilteredSessions = () => {
    const unique = [...new Set(filteredReports.map((r) => r.session))];
    return unique.sort((a, b) => {
      const ya = parseInt(a.split('-')[0], 10);
      const yb = parseInt(b.split('-')[0], 10);
      return yb - ya;
    });
  };

  // Get reports for a specific session, sorted by date descending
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

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const filteredSessionList = getFilteredSessions();

  return (
    <div>
      <Navbar />
      <div className="iic-reports-page">
        {/* Floating Admin FAB */}
        <Link to="/admin" className="iic-fab" title="Admin Dashboard">
          <i className="fa fa-lock"></i>
          <span className="iic-fab-text">Admin</span>
        </Link>

        {/* Banner */}
        <div className="iic-banner">
          <div className="iic-banner-icon">
            <i className="fa fa-file-text-o"></i>
          </div>
          <h1>IIC Reports</h1>
          <p>PSIT Startup and Incubation Foundation — Institutional Innovation Council</p>
        </div>

        {/* Filter Bar */}
        <div className="iic-filter-bar">
          <div className="iic-filter-left">
            <i className="fa fa-filter"></i>
            <label>Session:</label>
            <select
              className="iic-filter-select"
              value={selectedSession}
              onChange={onSessionChange}
            >
              <option value="all">All Sessions</option>
              {sessions.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <span className="iic-filter-count">
            {filteredReports.length} Report{filteredReports.length !== 1 ? 's' : ''}
          </span>
        </div>

        {/* Content */}
        {filteredReports.length === 0 ? (
          <div className="iic-empty">
            <i className="fa fa-folder-open-o"></i>
            <p>No reports found for the selected session.</p>
          </div>
        ) : (
          filteredSessionList.map((session) => {
            const sessionReports = getReportsForSession(session);
            if (sessionReports.length === 0) return null;
            return (
              <div key={session} className="iic-session-group">
                {/* Session header */}
                <div className="iic-session-header">
                  <span className="iic-session-badge">
                    <i className="fa fa-calendar"></i>
                    SESSION {session}
                  </span>
                  <div className="iic-session-line"></div>
                  <span className="iic-session-count">
                    {sessionReports.length} Report{sessionReports.length !== 1 ? 's' : ''}
                  </span>
                </div>

                {/* Table */}
                <div className="iic-table-card">
                  <table className="iic-table">
                    <thead>
                      <tr>
                        <th>S.No</th>
                        <th>Event Photo</th>
                        <th>Title</th>
                        <th>Date</th>
                        <th className="iic-col-brief">About the Event</th>
                        <th>Report</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sessionReports.map((report) => (
                        <tr key={report.sno}>
                          <td>
                            <div className="iic-sno">{report.sno}</div>
                          </td>
                          <td>
                            <img
                              className="iic-thumb"
                              src={report.image || '/fet1.png'}
                              alt={report.title}
                              onError={(e) => {
                                e.target.src = '/fet1.png';
                              }}
                            />
                          </td>
                          <td>
                            <span className="iic-title">{report.title}</span>
                          </td>
                          <td>
                            <span className="iic-date-chip">
                              <i className="fa fa-calendar-o"></i>
                              {formatDate(report.date)}
                            </span>
                          </td>
                          <td className="iic-col-brief">
                            <span className="iic-brief">{report.brief}</span>
                          </td>
                          <td>
                            <a
                              href={report.reportLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="iic-view-btn"
                            >
                              <i className="fa fa-file-pdf-o"></i>
                              View
                            </a>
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
      <Footer />
    </div>
  );
};

export default IicReportsPage;
