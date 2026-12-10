# Project Overview: iCode School Admin & Portal

This document provides a clean, comprehensive overview of the iCode School codebase. It outlines the technology stack, project architecture, file structure, global state management, routing, and key functions/services.

> [!NOTE]  
> If you make any modifications, refactoring, or add new components, folders, or functions to this project, you **must update this file** to keep it in sync with the repository.

---

## 🛠️ Technology Stack
- **Framework**: [React 19](https://react.dev/) + [Vite](https://vitejs.dev/)
- **State Management**: [Zustand](https://github.com/pmndrs/zustand)
- **Data Fetching**: [TanStack React Query v5](https://tanstack.com/query/latest)
- **Styling**: [TailwindCSS v4](https://tailwindcss.com/) + [PostCSS](https://postcss.org/)
- **Routing**: [React Router Dom v7](https://reactrouter.com/)
- **Form Handling**: [React Hook Form](https://react-hook-form.com/) + [Hook Form Resolvers](https://github.com/react-hook-form/resolvers)
- **Icons & Animations**: [Lucide React](https://lucide.dev/) + [Framer Motion](https://www.framer.com/motion/)
- **Deployment & Hosting**: [Firebase](https://firebase.google.com/) (Hosting & Cloud Services)

---

## 📁 Repository Structure & Directory Overview

```
├── .agents/                    # Workspace agent configurations & rules
├── backend/                    # Backend server / functions directory
├── dist/                       # Built production assets (generated)
├── public/                     # Static assets directory
└── src/                        # Main application source code
    ├── assets/                 # SVGs, images, and brand logos
    ├── components/             # Reusable global UI & layout components
    │   ├── common/             # Business-neutral UI helpers (Pagination, SearchBar, Loader)
    │   ├── layout/             # Framework shell layouts (Sidebar, Header, DashboardLayout)
    │   └── ui/                 # Atomic design system components (Button, Modal, Input, Badge)
    ├── hooks/                  # Global custom React hooks (useAuth, useDebounce, etc.)
    ├── lib/                    # Library initializations (Firebase client config)
    ├── pages/                  # Page-level directories (grouped by domain feature)
    ├── store/                  # Zustand global state definitions
    ├── types/                  # System-wide type definitions & constant models
    └── utils/                  # Pure utility modules (API client, date helper, etc.)
```

---

## 🔑 Global State Management (Zustand)

Global states are managed using lightweight Zustand stores under the `src/store/` directory:

### 📄 [useAuthStore.js](file:///Users/Jeevith/Hope3/Icode-School/icodeschool/src/store/useAuthStore.js)
Manages the authentication state, token storage, and user profile.
- **State**:
  - `user`: The currently logged-in user object (id, email, name, role, avatar).
  - `isAuthenticated`: Boolean status of user session.
  - `accessToken`: JWT authorization bearer token.
  - `tokenType`: Type of the token.
- **Key Functions**:
  - `login(email, password)`: Authenticates against the `/auth/login` endpoint, falling back to mock authentication if offline/unavailable.
  - `logout()`: Clears the state, active campus session data, and redirects to the login screen.
  - `refreshSession()`: Handles validation of existing session tokens.
  - `fetchUsers(role, force)`: Fetches system/admin users with a cache bypass parameter (`force`) to synchronize local store.
  - `register(userData)`: Registers new users and forces user list refresh.
  - `updateUser(id, userData)`: Updates existing users and forces user list refresh.
  - `deleteUser(id)`: Deletes users and forces user list refresh.

### 📄 [useDataStore.js](file:///Users/Jeevith/Hope3/Icode-School/icodeschool/src/store/useDataStore.js)
Manages global cached records, settings, or shared lists.

---

## 🔌 API Client & Network Utilities

### 📄 [api.js](file:///Users/Jeevith/Hope3/Icode-School/icodeschool/src/utils/api.js)
A custom Axios client preconfigured to communicate with `VITE_API_BASE_URL`.
- **Request Interceptor**: Automatically appends the JWT token (`Bearer <token>`) from `useAuthStore` to headers. Includes detailed logs indicating the request method, route, user role, active filters, and timestamps.
- **Response Interceptor**: Automatically logs response latency. Handles global `401 Unauthorized` conditions by logging out the user (excluding public screens and parent-portal bypasses).
- **Network Resiliency**: Integrated with `networkError.js` to trigger a global overlay modal when calls fail completely (offline or timeout).

### 📄 [networkError.js](file:///Users/Jeevith/Hope3/Icode-School/icodeschool/src/utils/networkError.js)
Utility functions to emit and listen to network loss events.
- **Key Functions**:
  - `triggerNetworkError()`: Dispatches a custom window event (`network-error`).
  - `clearNetworkError()`: Dispatches an event (`network-clear`) to hide notifications.

---

## 🧰 Custom Utilities & Hooks

### 📄 [date.js](file:///Users/Jeevith/Hope3/Icode-School/icodeschool/src/utils/date.js)
Pure functions for date formatting.
- `formatDateRange(startDateStr, endDateStr)`: Formats standard ISO dates to clean intervals (e.g., `Jan 10 - 15` or `Jan 10 - Feb 5`).
- `formatAmericanDate(dateStr)`: Converts `YYYY-MM-DD` string format to `MM-DD-YYYY`.
- `getLocalDateString()`: Returns local timezone-adjusted `YYYY-MM-DD` string.

### 📄 [cn.js](file:///Users/Jeevith/Hope3/Icode-School/icodeschool/src/utils/cn.js)
Helper utility using `clsx` and tailwind-merge equivalent rules to conditionally combine CSS classes.

---

## 🖥️ Feature Page Directories (`src/pages/`)

Each page folder typically follows a self-contained feature module architecture:
- `components/`: UI sub-elements scoped strictly to this feature.
- `hooks/`: Scoped React state controllers and handlers.
- `services/`: API client endpoints/requests abstraction.
- `index.jsx`: The main entry-point view registered in routing.

### 🏫 [campus/](file:///Users/Jeevith/Hope3/Icode-School/icodeschool/src/pages/campus/)
Directory for the main campus directories, folders view, and campus folder configuration.
- **Services (`campusApi.js`)**:
  - `getCampusesSummary(adminId)`: Fetches high-level metadata (camp count, admins) to render folders.
  - `createCampus(data)`, `updateCampus(id, data)`, `deleteCampus(id)`: CRUD operations.
- **Modals**:
  - `CampusModal`: Creation and configuration editing.
  - `ShareWeeklyReportModal` & `ShareActivityModal`: Links generation for parents.

### 🏕️ [camp/](file:///Users/Jeevith/Hope3/Icode-School/icodeschool/src/pages/camp/)
Manages camp sessions assigned to campuses.
- **Services (`campApi.js`)**:
  - `getAllCamps(params)`: Fetch camps.
  - `createCamp(payload)`, `updateCamp(id, payload)`, `deleteCamp(id)`: Camp lifecycle management.

### 🔍 [camp-detail/](file:///Users/Jeevith/Hope3/Icode-School/icodeschool/src/pages/camp-detail/)
Tab-based deep dive into individual camp files.
- **Components**:
  - `CampOverview`: High-level dates, location, and schedules.
  - `CampStudents`: Roster lists of active campers.
  - `CampTeachers`: Teacher assignments.
  - `CampAttendance`: Consolidated attendance lists.

### 👩‍🏫 [teachers/](file:///Users/Jeevith/Hope3/Icode-School/icodeschool/src/pages/teachers/)
Educator database management.
- **Services (`teachersApi.js`)**:
  - CRUD operations for teachers and their assignments.
- **Key Views**:
  - `Teachers`: Main listing of educators. Includes a refined custom table skeleton loader during fetch states.

### 👥 [students/](file:///Users/Jeevith/Hope3/Icode-School/icodeschool/src/pages/students/)
Student database management.
- **Services (`studentsApi.js`)**:
  - `getStudents()`, `addStudent(payload)`, `updateStudent(id, payload)`: Enrolls/modifies campers.
- **Key Views**:
  - `StudentGridView` & `StudentTableView`: Layout templates for standard viewing.
  - `StudentProfile`: Highlights academic progress, active camps, parent metadata, and check-in history. Features a tabbed "Assign Camps" modal that separates active camps from completed/past camps.

### 📅 [attendance/](file:///Users/Jeevith/Hope3/Icode-School/icodeschool/src/pages/attendance/)
Teacher attendance checking dashboard. Dynamically resolves current camp name contexts to populate header breadcrumbs.
- **Components**:
  - `AttendanceGrid`: Interactive attendance grid representing Present, Tardy, and Absent checks.
  - `AttendanceNotesModal`: Log micro-details per student.

### 📝 [camp-report/](file:///Users/Jeevith/Hope3/Icode-School/icodeschool/src/pages/camp-report/)
Report creation tools for teachers and admin audits.
- **Daily Reports**: Creating (`daily-create`) and reading (`daily-view`) day-to-day student highlights.
- **Weekly Reports**: Campus summaries (`weekly-create`, `weekly-view`) compiling progress logs.

### 📊 [feedback/](file:///Users/Jeevith/Hope3/Icode-School/icodeschool/src/pages/feedback/)
Aggregates parents' feedback scores, reviews, and statistics.

### 🎯 [engagement/](file:///Users/Jeevith/Hope3/Icode-School/icodeschool/src/pages/engagement/)
System stats illustrating parent engagement rate, email open metrics, and access metrics.

### 🪵 [access-logs/](file:///Users/Jeevith/Hope3/Icode-School/icodeschool/src/pages/access-logs/) & [audit-logs/](file:///Users/Jeevith/Hope3/Icode-School/icodeschool/src/pages/audit-logs/)
Admin audit trail representing login records, IP configurations, and parent portal access logs. Recognizes campus and camp route/query contexts to automatically pre-filter logs, display date-appended breadcrumbs, and hide redundant selection dropdowns.

### 📥 [data-consolidation/](file:///Users/Jeevith/Hope3/Icode-School/icodeschool/src/pages/data-consolidation/)
Wizard interface facilitating Excel uploads, header mapping, value parsing, and synchronization with the database.

---

## 🧪 Validation & Quality Assurance
- **Linter**: ESLint configuration mapping syntax safety rules (`eslint.config.js`).
- **Tests**: Vitest specs (e.g. `src/utils/date.test.js`, `src/store/useAuthStore.test.js`, and UI-level tests).
