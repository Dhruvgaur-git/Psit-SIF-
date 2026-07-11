# Prompt: Recreate the IIC (Institutional Innovation Council) Section in an Angular Project

> Copy and paste this entire prompt into a new AI conversation (or your new repo's AI assistant) to recreate the IIC Reports section from scratch. **No files from the original repo are needed** — everything is specified below.

---

## Overview

Build a complete **IIC Reports** feature for an Angular website. This feature has **3 pages/components** and **2 services**:

1. **IIC Reports Page** (`/iic-reports`) — Public-facing page that displays all IIC event reports grouped by academic session, with a session filter dropdown.
2. **Admin Dashboard** (`/admin`) — Password-protected admin panel with a sidebar layout, where admins can add, edit, and delete IIC reports via modals.
3. **Reports Service** — Manages report CRUD operations using `localStorage` (no backend needed).
4. **Auth Service** — Handles admin login with SHA-256 hashed password comparison, lockout after 5 failed attempts, and in-memory session (clears on page refresh).

---

## 1. Data Model

```typescript
export interface Report {
    sno: number;           // serial number (auto-incremented)
    title: string;         // event title, e.g. "Workshop on AI"
    brief: string;         // detailed description of the event
    image: string;         // URL to event photo (or local asset path)
    reportLink: string;    // URL to the report PDF
    date?: string;         // ISO date string, e.g. "2025-12-13"
    session: string;       // academic session label, e.g. "2025-26"
}
```

**Seed data** (stored in `localStorage` under key `psit_iic_reports`):
```json
[
    {
        "sno": 1,
        "title": "Workshop on AI",
        "brief": "PSIT Startup and Incubation Foundation organized a comprehensive Workshop on Artificial Intelligence, bringing together students, faculty, and industry experts. The event focused on emerging trends in AI, machine learning fundamentals, and real-world applications. Participants engaged in hands-on sessions and interactive demonstrations, gaining valuable insights into the rapidly evolving field of AI technology.",
        "image": "assets/onepage/img/facts.jpg",
        "reportLink": "https://miciicsta01.blob.core.windows.net/miciiccontainer1/uploads-2025-26/institutes/monthlyReport/report/6203-13122025111446-IC202014318.pdf",
        "date": "2025-12-13",
        "session": "2025-26"
    }
]
```

---

## 2. Reports Service (`services/reports.service.ts`)

An `@Injectable({ providedIn: 'root' })` service with:

| Method | Behavior |
|--------|----------|
| `getReports(): Report[]` | Read from `localStorage` key `psit_iic_reports`. If nothing stored, save and return the seed data. Back-fill `session` for older entries that lack it using `deriveSession()`. |
| `getSessions(): string[]` | Returns unique sessions from existing reports, sorted newest-first by parsing the start year. |
| `static availableSessions(): string[]` | Generates session labels from `2020-21` up to `(currentYear+1)-(currentYear+2)`, returned newest-first. Used for the dropdown in the add/edit form. |
| `addReport(report: Omit<Report, 'sno'>): void` | Auto-assigns `sno = max(existing sno) + 1`, appends, saves to localStorage. |
| `updateReport(updated: Report): void` | Finds by `sno`, replaces, saves. |
| `deleteReport(sno: number): void` | Removes by `sno`, re-indexes remaining `sno` values starting from 1, saves. |
| `deriveSession(date?: string): string` | If `month >= April`, session = `year-(year+1 last 2 digits)`. If `month < April`, session = `(year-1)-year`. If no date provided, uses current date. |

---

## 3. Auth Service (`services/auth.service.ts`)

An `@Injectable({ providedIn: 'root' })` service with:

### Security Design
- Password is **never stored in plaintext**. The service stores only the SHA-256 hex digest of the password.
- **Default password**: `psitsif@admin`
- **SHA-256 hash**: `281b056ab12c7d096753111c2475c43d757d9796b2e4b25f9da74c4e30e062ef`
- Uses Web Crypto API (`crypto.subtle.digest`) for hashing.
- Uses **constant-time string comparison** to resist timing attacks.
- Authentication is **in-memory only** — the `_authenticated` flag resets on page refresh.

### Lockout Mechanism
- Lockout state is persisted in `localStorage` key `sif_admin_lock`.
- After **5 failed attempts**, account is locked for **15 minutes**.
- Structure: `{ attempts: number, lockedUntil: number | null }`

| Method | Behavior |
|--------|----------|
| `isAuthenticated(): boolean` | Returns in-memory flag. |
| `async login(password: string): Promise<string \| null>` | Check lockout → hash input → constant-time compare with stored hash → on failure: record attempt + return error string → on success: clear lockout + set flag + return null. |
| `logout(): void` | Clears flag, navigates to `/admin`. |
| `getLockoutMinutes(): number` | Returns remaining lockout minutes (0 if not locked). |
| `getRemainingAttempts(): number` | Returns attempts left before lockout. |
| `clearLockoutByAdmin(): void` | Emergency reset — clears `localStorage` lockout key. |
| `refreshSession(): void` | No-op (kept for interface compatibility). |

---

## 4. IIC Reports Component (Public Page)

**Route**: `/iic-reports`  
**Title**: `IIC Reports`

### Layout Structure
```
┌────────────────────────────────────────────────┐
│  FLOATING ADMIN BUTTON (bottom-right FAB)      │
├────────────────────────────────────────────────┤
│  BANNER (gradient: navy → dark red)            │
│   ○ Icon circle (file icon)                    │
│   ○ "IIC REPORTS" title (uppercase, tracked)   │
│   ○ Subtitle with org name                     │
├────────────────────────────────────────────────┤
│  FILTER BAR (white card, rounded)              │
│   ○ Filter icon + label + session dropdown     │
│   ○ Report count badge (right side)            │
├────────────────────────────────────────────────┤
│  EMPTY STATE (if no reports)                   │
│   ○ Folder icon + message                      │
├────────────────────────────────────────────────┤
│  SESSION GROUPS (for each unique session):     │
│   ┌─ Session Badge ─── Line ─── Count ──┐     │
│   │  TABLE with columns:                  │     │
│   │   S.No | Event Photo | Title |        │     │
│   │   Date | About the Event | Report     │     │
│   └───────────────────────────────────────┘     │
└────────────────────────────────────────────────┘
```

### Key Design Details

**Floating Admin Button (FAB)**:
- Fixed bottom-right (28px from edge), circular (42px), navy background `rgba(26,35,126,0.88)`
- Lock icon; on hover: expands to pill shape (112px wide, border-radius 22px), shows "Admin" text
- Links to `/admin`

**Banner**:
- `linear-gradient(135deg, #1a237e 0%, #283593 45%, #b71c1c 100%)`
- SVG cross-pattern overlay at 4% white opacity
- Centered icon circle (64px, glassmorphic `backdrop-filter: blur(4px)`) with file icon
- Title: `'PT Sans Narrow'` font, 42px, 700 weight, uppercase, 4px letter-spacing, text-shadow
- Subtitle: 80% white opacity, 14px

**Filter Bar**:
- White card, 12px border-radius, subtle shadow `0 2px 14px rgba(0,0,0,0.07)`
- Left: filter icon (navy) + label + custom-styled `<select>` (custom appearance, indigo background `#f0f2ff`, border `#c5cae9`, navy text, custom chevron arrow)
- Right: report count pill badge (navy text, indigo background `#e8eaf6`)

**Session Group Header**:
- Flex row: session badge pill (navy gradient, white text, uppercase, 1.5px letter-spacing) + fading gradient line + count badge
- Badge has calendar icon + `SESSION 2025-26`

**Report Table**:
- White card, 12px border-radius, shadow `0 4px 24px rgba(0,0,0,0.08)`
- Table head: navy gradient background `linear-gradient(90deg, #1a237e, #283593)`, white text, uppercase, 11px
- Row hover: `#f5f7ff`
- **S.No badge**: circular (32px), red gradient `linear-gradient(135deg, #b71c1c, #d32f2f)`, white text
- **Thumbnail**: 110×76px, cover fit, 7px border-radius, shadow
- **Title**: navy bold 14px
- **Date chip**: inline pill, indigo background, calendar icon, 12px
- **View button**: red background `#b71c1c`, white text, PDF icon, 8px border-radius, hover darkens + lifts

**Responsive** (`@media max-width: 768px`):
- Banner title shrinks to 28px
- Filter bar stacks vertically
- "About the Event" column is hidden
- Table cell padding reduces

### Component Logic (TypeScript)
```typescript
// Properties
allReports: Report[] = [];
filteredReports: Report[] = [];
sessions: string[] = [];
selectedSession: string = 'all';

// ngOnInit: load reports + sessions from service, apply filter
// applyFilter(): if 'all' → show all, else filter by session. Sort by date descending.
// onSessionChange(): calls applyFilter()
// getFilteredSessions(): unique sessions from filteredReports, sorted by start year descending
// getReportsForSession(session): filter + sort by date descending
```

---

## 5. Admin Dashboard Component

**Route**: `/admin`  
**Title**: `Admin Dashboard`

### Two States

**STATE 1: Login Screen** (when `!isLoggedIn`)
- Full-viewport gradient background (`linear-gradient(135deg, navy, red)`)
- Centered white card (400px max, 14px border-radius, heavy shadow)
- Logo image at top, "Admin Portal" heading (navy), subtitle
- **Security Notice** banner: amber/yellow background, shield icon, "Security Verification Required" message
- **Lockout alert** (orange background): shows minutes remaining + "Reset Lockout" button
- Password input field + Sign In button (red, full-width)
- Error messages (red background `#fdecea`)
- Attempts remaining warning (orange text)
- Footer notice: "Session ends on page refresh · 5 attempts max"

**STATE 2: Dashboard** (when `isLoggedIn`)
```
┌──────────┬──────────────────────────────────────────┐
│ SIDEBAR  │  TOPBAR (sticky below site navbar)       │
│ (fixed)  │   "IIC Reports" heading + Add Report btn │
│          ├──────────────────────────────────────────┤
│ • Logo   │  STATS + FILTER ROW                     │
│ • Nav    │   [Total Reports] [Sessions] [Filter ▼] │
│   items  ├──────────────────────────────────────────┤
│ • Logout │  SESSION GROUP CARDS                     │
│          │   Table: S.No | Thumb | Title | Date |   │
│          │   Brief | Actions (Edit|View|Delete)      │
└──────────┴──────────────────────────────────────────┘
```

**Sidebar** (fixed, 220px wide, navy background):
- Logo (white filter, brightness 10) + "Admin Panel" role text
- Nav items: "IIC Reports" (active, red left border), "Users" (disabled, "Soon" badge)
- Logout button at bottom (red-tinted transparent background)

**Topbar** (sticky, white, shadow):
- Page heading with icon, subtitle "Manage all published IIC reports"
- "Add Report" red button with plus icon

**Stats + Filter Row**:
- Stat cards (white, rounded, shadow): Total Reports (red icon), Sessions (navy icon)
- Session filter dropdown (right-aligned)

**Admin Table**:
- Session group header: navy gradient bar with session label + count
- Table: lighter header (`#f5f6fa`), columns for S.No (navy pill), Thumbnail (78×52), Title, Date, Brief (truncated to 80 chars), Actions
- Action buttons: Edit (blue), View PDF (green, external link), Delete (red) — all 30×30 icon buttons with hover color flip

### Modals

**Add/Edit Modal**:
- Overlay (52% black opacity), centered white card (510px max), pop-in animation (`scale 0.94→1`)
- Header with title ("➕ Add New Report" / "✏️ Edit Report") + close button
- Form fields (all using `.admin-input` styling):
  1. Academic Session dropdown (required) — uses `ReportsService.availableSessions()`
  2. Title text input (required, max 200 chars)
  3. Date input (optional)
  4. Brief textarea (required, max 1000 chars, 4 rows)
  5. Image URL (optional)
  6. Report PDF Link (required, validated as URL)
- Error display (red background)
- Footer: Cancel (secondary gray) + Save/Update (red primary)

**Delete Confirmation Modal**:
- Smaller (360px max), red-themed header
- Warning message: "Are you sure you want to permanently delete this report? This cannot be undone."
- Cancel + Delete buttons

### Component Logic
- `onUserActivity()`: refreshes session on click/keypress via `@HostListener`
- Login flow: validates password via AuthService, handles errors + lockout
- CRUD operations delegate to ReportsService, then reload table
- `truncate(text, len=80)`: truncates long brief text with "…"

---

## 6. Routing & Module Registration

### Routes to add:
```typescript
{ path: 'iic-reports', component: IicReportsComponent, title: 'IIC Reports' },
{ path: 'admin', component: AdminDashboardComponent, title: 'Admin Dashboard' },
```

### Module declarations:
- `IicReportsComponent`
- `AdminDashboardComponent`

### Module imports needed:
- `FormsModule` (for `[(ngModel)]`)

---

## 7. Navbar Integration

Add this link to the site's main navigation/header:
```html
<li><a routerLink="/iic-reports">IIC REPORTS</a></li>
```

---

## 8. Color Palette & Design Tokens

| Token | Value | Usage |
|-------|-------|-------|
| Navy | `#1a237e` | Primary brand, headings, sidebar, badges, table headers |
| Navy Light | `#283593` | Gradient endpoints, hover states |
| Red | `#b71c1c` | Accent, CTA buttons, S.No badges, danger states |
| Red Dark | `#7f0000` | Hover on red buttons |
| Red Gradient | `linear-gradient(135deg, #b71c1c, #d32f2f)` | S.No badge circles |
| Navy Gradient | `linear-gradient(135deg, #1a237e, #283593)` | Session badges |
| Indigo Light | `#f0f2ff` | Select backgrounds, date chips |
| Indigo Border | `#c5cae9` | Select borders |
| Page BG | `#f4f6fb` (public) / `#f5f6fa` (admin) | Page backgrounds |
| Card White | `#fff` | Cards, tables, modals |

### Fonts
- Body: `'Open Sans', Arial, sans-serif`
- Banner title: `'PT Sans Narrow', Arial, sans-serif`

### External Dependencies
- **Font Awesome 4.x** (for all icons: `fa fa-*` classes)
- Load via CDN: `<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/4.7.0/css/font-awesome.min.css">`

---

## 9. Important Implementation Notes

1. **No backend required** — everything uses `localStorage` for persistence.
2. **Session auto-derive**: When adding a report, if no session is selected, derive it from the date (April+ = current year session, before April = previous year session).
3. **The admin password hash is SHA-256 of `psitsif@admin`**. Change the hash constant if you want a different password.
4. **The site has a navbar that is ~90px tall** — both public page and admin dashboard use `padding-top: 90px` to clear it. Adjust if your navbar height differs.
5. **The floating admin FAB** on the public IIC page links to `/admin` and is visible to all users — security is at the login level.
6. **The admin sidebar starts at `top: 90px`** (below site navbar) and is fixed to the viewport.
7. **All table data** (titles, dates, briefs) come from localStorage, making the entire feature self-contained.
8. **Default fallback image**: `assets/onepage/img/facts.jpg` — replace this path with whatever default event image you have in your assets.

---

## 10. Quick File Checklist

After implementation, you should have these files:

```
src/app/
├── services/
│   ├── reports.service.ts      ← Report CRUD + localStorage
│   └── auth.service.ts         ← SHA-256 login + lockout
├── iic-reports/
│   ├── iic-reports.component.ts
│   ├── iic-reports.component.html
│   └── iic-reports.component.css
├── admin-dashboard/
│   ├── admin-dashboard.component.ts
│   ├── admin-dashboard.component.html
│   └── admin-dashboard.component.css
├── app-routing.module.ts       ← add 2 routes
└── app.module.ts               ← declare 2 components, import FormsModule
```

Plus navbar update to include the "IIC REPORTS" link.
