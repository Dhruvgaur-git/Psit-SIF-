// Reports Service — localStorage-based CRUD for IIC Reports

const STORAGE_KEY = 'psit_iic_reports';

const SEED_DATA = [
  {
    sno: 1,
    title: 'Workshop on AI',
    brief:
      'PSIT Startup and Incubation Foundation organized a comprehensive Workshop on Artificial Intelligence, bringing together students, faculty, and industry experts. The event focused on emerging trends in AI, machine learning fundamentals, and real-world applications. Participants engaged in hands-on sessions and interactive demonstrations, gaining valuable insights into the rapidly evolving field of AI technology.',
    image: '/fet1.png',
    reportLink:
      'https://miciicsta01.blob.core.windows.net/miciiccontainer1/uploads-2025-26/institutes/monthlyReport/report/6203-13122025111446-IC202014318.pdf',
    date: '2025-12-13',
    session: '2025-26',
  },
];

/**
 * Derive academic session from a date string.
 * If month >= April (index 3), session = year-(year+1 last 2 digits).
 * If month < April, session = (year-1)-year last 2 digits.
 * If no date, uses current date.
 */
export function deriveSession(dateStr) {
  const d = dateStr ? new Date(dateStr) : new Date();
  const month = d.getMonth(); // 0-indexed
  const year = d.getFullYear();
  if (month >= 3) {
    // April or later
    return `${year}-${String(year + 1).slice(-2)}`;
  }
  return `${year - 1}-${String(year).slice(-2)}`;
}

/**
 * Generate all available session labels from 2020-21 up to (currentYear+1)-(currentYear+2).
 * Returned newest-first.
 */
export function availableSessions() {
  const now = new Date();
  const endYear = now.getFullYear() + 1;
  const sessions = [];
  for (let y = 2020; y <= endYear; y++) {
    sessions.push(`${y}-${String(y + 1).slice(-2)}`);
  }
  return sessions.reverse();
}

function loadReports() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // corrupted — fall through to seed
  }
  return null;
}

function saveReports(reports) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(reports));
}

/**
 * Get all reports. Seeds localStorage on first use.
 * Back-fills missing `session` fields via deriveSession().
 */
export function getReports() {
  let reports = loadReports();
  if (!reports || !Array.isArray(reports) || reports.length === 0) {
    reports = SEED_DATA;
    saveReports(reports);
  }
  // Back-fill session
  let dirty = false;
  reports = reports.map((r) => {
    if (!r.session) {
      dirty = true;
      return { ...r, session: deriveSession(r.date) };
    }
    return r;
  });
  if (dirty) saveReports(reports);
  return reports;
}

/**
 * Get unique sessions from stored reports, sorted newest-first.
 */
export function getSessions() {
  const reports = getReports();
  const unique = [...new Set(reports.map((r) => r.session))];
  return unique.sort((a, b) => {
    const ya = parseInt(a.split('-')[0], 10);
    const yb = parseInt(b.split('-')[0], 10);
    return yb - ya;
  });
}

/**
 * Add a new report (auto-assigns sno).
 */
export function addReport(report) {
  const reports = getReports();
  const maxSno = reports.reduce((max, r) => Math.max(max, r.sno || 0), 0);
  const newReport = { ...report, sno: maxSno + 1 };
  reports.push(newReport);
  saveReports(reports);
  return newReport;
}

/**
 * Update an existing report by sno.
 */
export function updateReport(updated) {
  let reports = getReports();
  reports = reports.map((r) => (r.sno === updated.sno ? { ...r, ...updated } : r));
  saveReports(reports);
}

/**
 * Delete a report by sno, then re-index remaining sno values starting from 1.
 */
export function deleteReport(sno) {
  let reports = getReports().filter((r) => r.sno !== sno);
  reports = reports.map((r, i) => ({ ...r, sno: i + 1 }));
  saveReports(reports);
}
