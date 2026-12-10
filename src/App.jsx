import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useParams, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuthStore } from './store/useAuthStore';
import { useDataStore } from './store/useDataStore';
import { ROLES } from './types';
import NotFound from './pages/NotFound';
import DataConsolidation from './pages/data-consolidation/DataConsolidation';
import LoginLogs from './pages/audit-logs/index';
import NetworkErrorPopup from './components/ui/NetworkErrorPopup';
import VersionChecker from './components/VersionChecker';

function RouteTracker() {
  return null;
}

function ParentPortalWeeklyReportRedirect() {
  const { campId } = useParams();
  return <Navigate to={`/teacher/weekly-report/${campId}`} replace />;
}

function SearchPreservingNavigate({ to }) {
  const { pathname, search } = useLocation();
  const cleanPath = pathname.replace(/\/+$/, '');
  const target = to.startsWith('/') ? to : `${cleanPath}/${to}`;
  return <Navigate to={`${target}${search}`} replace />;
}

function CampusLeadSubViewRedirect({ view }) {
  const { campusName, campusId } = useParams();
  return <Navigate to={`/${campusName}/${campusId}/leads?view=${view}`} replace />;
}

function WildcardRoute() {
  const { isAuthenticated } = useAuthStore();
  const { pathname, search } = useLocation();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  const dupMatch = pathname.match(/^\/([^/]+\/[^/]+)\/\1(\/.*)?$/);
  if (dupMatch) {
    return <Navigate to={`/${dupMatch[1]}${dupMatch[2] || ''}${search}`} replace />;
  }
  return <NotFound />;
}

const slugify = (text) => {
  return text
    ? text.toString().toLowerCase()
        .replace(/\s+/g, '-')           // Replace spaces with -
        .replace(/[^\w-]+/g, '')       // Remove all non-word chars
        .replace(/--+/g, '-')         // Replace multiple - with single -
        .replace(/^-+/, '')             // Trim - from start
        .replace(/-+$/, '')             // Trim - from end
    : 'campus';
};

function DashboardRedirect() {
  const { user, isAuthenticated } = useAuthStore();

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  const userCampIds = [
    ...(user?.campusIds || []),
    ...(user?.campus_ids || []),
    ...(user?.campusId ? [user.campusId] : []),
    ...(user?.campus_id ? [user.campus_id] : []),
  ].map(String).filter(Boolean);
  const uniqueCampIds = [...new Set(userCampIds)];
  const isOwnerOrGroupAdmin = user.role === ROLES.GROUP_ADMIN || user.role === ROLES.DIRECTOR || user.role === 'director' || user.role === ROLES.OWNER || user.role === 'owner';
  const isSubDirector = user.role === ROLES.SUB_DIRECTOR || user.role === 'sub_director';
  const isTeacher = user.role === ROLES.TEACHER || user.role === 'teacher';

  let activeCampusId = sessionStorage.getItem("activeCampusId");
  let activeCampusName = sessionStorage.getItem("activeCampusName");

  // If owner/group_admin has an activeCampusId in session that is NOT in their assigned campuses, clear stale session
  if (isOwnerOrGroupAdmin && activeCampusId && uniqueCampIds.length > 0 && !uniqueCampIds.includes('all') && !uniqueCampIds.includes(String(activeCampusId))) {
    sessionStorage.removeItem("activeCampusId");
    sessionStorage.removeItem("activeCampusName");
    sessionStorage.removeItem("activeCampusNameSlug");
    activeCampusId = null;
    activeCampusName = null;
  }

  // If teacher has only 1 assigned campus, automatically redirect them into that 1 campus!
  if (isTeacher && !uniqueCampIds.includes('all') && (uniqueCampIds.length === 1 || (uniqueCampIds.length === 0 && (useDataStore.getState().campuses || []).length === 1))) {
    const singleCampusId = uniqueCampIds[0] || (useDataStore.getState().campuses[0]?.campus_id || useDataStore.getState().campuses[0]?.id);
    if (singleCampusId) {
      sessionStorage.setItem("activeCampusId", String(singleCampusId));
      const storedCampuses = useDataStore.getState().campuses || [];
      const matched = storedCampuses.find(c => String(c.id || c.campus_id) === String(singleCampusId));
      const name = matched ? (matched.campus_name || matched.name || "") : (sessionStorage.getItem("activeCampusName") || "campus");
      const slug = slugify(name);
      return <Navigate to={`/${slug}/${singleCampusId}/dashboard`} replace />;
    }
  }

  if (activeCampusId) {
    const slug = activeCampusName ? slugify(activeCampusName) : "campus";
    return <Navigate to={`/${slug}/${activeCampusId}/dashboard`} replace />;
  }

  if (user.role === ROLES.SUPER_ADMIN || user.role === 'super_admin' || user.role === ROLES.SPECIAL_ADMIN || user.role === 'special_admin') {
    return <Navigate to="/campus" replace />;
  } else if (user.role === ROLES.TEACHER) {
    return <Navigate to="/campus" replace />;
  } else if (isSubDirector) {
    const storedCampuses = useDataStore.getState().campuses || [];
    const targetId = uniqueCampIds.find((id) => id && id !== 'all') || (storedCampuses[0]?.campus_id || storedCampuses[0]?.id);
    if (targetId) {
      sessionStorage.setItem("activeCampusId", String(targetId));
      const matched = storedCampuses.find((c) => String(c.id || c.campus_id) === String(targetId));
      const name = matched ? (matched.campus_name || matched.name || "") : (sessionStorage.getItem("activeCampusName") || "campus");
      if (matched && name) {
        sessionStorage.setItem("activeCampusName", name);
      } else {
        sessionStorage.removeItem("activeCampusName");
      }
      sessionStorage.removeItem("activeCampusNameSlug");
      const slug = slugify(name || "campus");
      return <Navigate to={`/${slug}/${targetId}/dashboard`} replace />;
    }
    return <Navigate to="/campus" replace />;
  } else if (isOwnerOrGroupAdmin || user.role === ROLES.ADMIN) {
    if (!uniqueCampIds.includes('all') && uniqueCampIds.length === 1) {
      const targetId = uniqueCampIds[0];
      sessionStorage.setItem("activeCampusId", targetId);
      sessionStorage.removeItem("activeCampusName");
      sessionStorage.removeItem("activeCampusNameSlug");
      return <Navigate to={`/campus/${targetId}/active`} replace />;
    }
    return <Navigate to="/campus" replace />;
  }

  return <Navigate to="/login" replace />;
}

function CampusRedirect() {
  const { campusId } = useParams();
  return <Navigate to={`/campus/${campusId}/active`} replace />;
}

function CompusRedirect() {
  const { campusId } = useParams();
  return <Navigate to={`/compus/${campusId}/active`} replace />;
}


function RootRouteRedirect() {
  const hostname = window.location.hostname;
  const checkinHost = import.meta.env.VITE_CHECKIN_PORTAL_HOST || 'checkin-portal.web.app';
  if (hostname.includes(checkinHost) || hostname.includes('checkin') || hostname.includes('kiosk')) {
    return <Navigate to="/parent-check-in" replace />;
  }
  return <Login />;
}

function CheckInRouteWrapper() {
  const hostname = window.location.hostname;
  const checkinHost = import.meta.env.VITE_CHECKIN_PORTAL_HOST || 'checkin-portal.web.app';
  const isCheckinHost = hostname.includes(checkinHost) || hostname.includes('checkin') || hostname.includes('kiosk') || hostname === 'localhost' || hostname === '127.0.0.1';
  
  if (!isCheckinHost) {
    return <NotFound />;
  }
  return <SelfCheckIn />;
}

import Login from './pages/Login';
import DashboardLayout from './components/layout/DashboardLayout';

import Dashboard from './pages/dashboard/index.jsx';

// Import admin pages
import Students from './pages/students/index.jsx';
import StudentProfile from './pages/students/StudentProfile.jsx';
import CampDetail from './features/camp-detail/index.jsx';
import Teachers from './pages/teachers/index.jsx';
import Schedule from './pages/schedule/index.jsx';
import Campus from './features/campus/index.jsx';
import Feedback from './pages/feedback/index.jsx';
import SuperAdmin from './pages/super-admin/index.jsx';
import AccessLogs from './pages/access-logs/index.jsx';
import BouncedEmails from './pages/bounced-emails/index.jsx';
import Marketing from './features/marketing/index.jsx';
import Tasks from './features/tasks/index.jsx';
import Leads from './pages/leads/index.jsx';
import LeadCompare from './pages/leads/LeadCompare.jsx';
import Docs from './pages/docs/index.jsx';
// Import teacher pages
import DailyCampReport from './features/camp-report/DailyCampReport';
import WeeklyCampReport from './features/camp-report/WeeklyCampReport';
import Attendance from './pages/attendance/index.jsx';

// Import parent pages
import { SharedActivityReport, SelfCheckIn, VideoTest } from './pages/public/index.jsx';

import BeltList from './features/belts/views/BeltList';
import BeltAnalytics from './features/belts/views/BeltAnalytics';
import BeltStudents from './features/belts/views/BeltStudents';
import BeltClassCurriculum from './features/belts/views/BeltClassCurriculum';
import BeltAttendance from './features/belts/views/BeltAttendance';
import BeltEngagement from './features/belts/views/BeltEngagement';
import BeltAccessLogs from './features/belts/views/BeltAccessLogs';
import BeltBouncedEmails from './features/belts/views/BeltBouncedEmails';
import BeltReportsList from './features/belts/views/BeltReportsList';
import BeltReportCreate from './features/belts/components/BeltReportCreate';
import BeltReportPreview from './features/belts/components/BeltReportPreview';
import ParentBeltReport from './pages/public/ParentBeltReport';
import PartnershipList from './features/partnerships/views/PartnershipList';
import PartnershipAnalytics from './features/partnerships/views/PartnershipAnalytics';
import PartnershipStudents from './features/partnerships/views/PartnershipStudents';
import PartnershipClassCurriculum from './features/partnerships/views/PartnershipClassCurriculum';
import PartnershipAttendance from './features/partnerships/views/PartnershipAttendance';
import PartnershipEngagement from './features/partnerships/views/PartnershipEngagement';
import PartnershipAccessLogs from './features/partnerships/views/PartnershipAccessLogs';
import PartnershipBouncedEmails from './features/partnerships/views/PartnershipBouncedEmails';
import PartnershipReportsList from './features/partnerships/views/PartnershipReportsList';
import PartnershipReportCreate from './features/partnerships/components/PartnershipReportCreate';
import PartnershipReportPreview from './features/partnerships/components/PartnershipReportPreview';
import ParentPartnershipReport from './pages/public/ParentPartnershipReport';

import { FinanceScreen } from './features/finance';
import TeacherEvaluationsPage from './features/teacher-evaluations/index.jsx';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      retry: 1,
    },
  },
});

function App() {
  const hostname = window.location.hostname;
  const checkinHost = import.meta.env.VITE_CHECKIN_PORTAL_HOST || 'checkin-portal.web.app';
  const isCheckin = hostname.includes(checkinHost) || hostname.includes('checkin') || hostname.includes('kiosk');

  useEffect(() => {
    const handleGlobalClick = (e) => {
      const button = e.target.closest('button, [role="button"], input[type="submit"], input[type="button"]');
      if (!button) return;

      // Skip elements that explicitly request to allow rapid clicking, or buttons containing calendar/date actions
      if (
        button.dataset.allowFastClick === 'true' ||
        button.querySelector('.lucide-calendar') ||
        button.querySelector('[camp*="calendar"]') ||
        button.textContent.toLowerCase().includes('date') ||
        button.textContent.toLowerCase().includes('calendar')
      ) return;

      const now = Date.now();
      const lastClick = button.dataset.lastClickedTime;

      // Prevent clicks within 800ms to block double-clicking/rapid tapping
      if (lastClick && now - parseInt(lastClick, 10) < 800) {
        e.preventDefault();
        e.stopPropagation();
        console.warn('Prevented rapid double-click on button:', button);
        return;
      }

      button.dataset.lastClickedTime = String(now);

      // Apply temporary visual disable and pointer-event blocking to feel premium and prevent rapid clicks
      const originalPointerEvents = button.style.pointerEvents;
      const originalCursor = button.style.cursor;
      
      button.style.pointerEvents = 'none';
      button.style.cursor = 'not-allowed';
      button.classList.add('opacity-70');

      setTimeout(() => {
        button.style.pointerEvents = originalPointerEvents;
        button.style.cursor = originalCursor;
        button.classList.remove('opacity-70');
      }, 800);
    };

    document.addEventListener('click', handleGlobalClick, true);
    return () => {
      document.removeEventListener('click', handleGlobalClick, true);
    };
  }, []);
  return (
    <>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <RouteTracker />
        <VersionChecker />
        <div className="min-h-screen bg-lightBg">
          <title>LevelUp Academy - Management System</title>
          <meta
            name="description"
            content="LevelUp Academy school management portal for campuses, students, teachers, schedules, and reports"
          />
          <AnimatePresence mode="wait">
            <motion.div
              key="app-container"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5 }}
            >
              <Routes>
                {isCheckin ? (
                  <>
                    <Route path="/parent-check-in" element={<CheckInRouteWrapper />} />
                    <Route path="/" element={<RootRouteRedirect />} />
                    <Route path="*" element={<NotFound />} />
                  </>
                ) : (
                  <>

                    {/* Public Routes */}
                    <Route path="/login" element={<Login />} />
                    <Route path="/parent-portal/belt-classes/:classId/weekly-reports/:weeklyReportId" element={<ParentBeltReport />} />
<Route path="/parent-portal/partnership-classes/:classId/weekly-reports/:weeklyReportId" element={<ParentPartnershipReport />} />
                    <Route path="/belt-report/:reportId" element={<ParentBeltReport />} />
<Route path="/partnership-report/:reportId" element={<ParentPartnershipReport />} /> 
                    <Route path="/teacher/belt-report/preview/:className/:reportId" element={<ParentBeltReport />} />
<Route path="/teacher/partnership-report/preview/:className/:reportId" element={<ParentPartnershipReport />} />
                    <Route path="/activity/:campId/:date" element={<SharedActivityReport />} />
                    <Route path="/activities/share/:campId/:date" element={<SharedActivityReport />} />
                    <Route path="/teacher/camp-report/preview" element={<DailyCampReport />} />
                    <Route path="/teacher/camp-report/preview/:className/:date" element={<DailyCampReport />} />
                    <Route path="/weekly-report/:campId" element={<WeeklyCampReport />} />
                    <Route path="/weekly-report/:campId/:date" element={<WeeklyCampReport />} />
                    <Route path="/parent-check-in" element={<CheckInRouteWrapper />} />
                    <Route path="/video-test" element={<VideoTest />} />
                    <Route path="/parent-portal/camps/:campId/weekly-report-access" element={<ParentPortalWeeklyReportRedirect />} />
                    <Route path="/parent-portal/camps/:campId/weekly-report-access/" element={<ParentPortalWeeklyReportRedirect />} />

                    <Route element={<DashboardLayout />}>
                      {/* Protected Routes inside layout */}
                      <Route path="/:campusName/:campusId/consolidation" element={<DataConsolidation />} />
                      <Route path="/campus/:campusId/consolidation" element={<DataConsolidation />} />

                      {/* Admin Routes */}
                      <Route path="/dashboard" element={<DashboardRedirect />} />
                      <Route path="/students" element={<Students />} />
                      <Route path="/students/:id" element={<StudentProfile />} />
                      <Route path="/admin/student" element={<Navigate to="/students" replace />} />
                      <Route path="/admin/students" element={<Navigate to="/students" replace />} />
                      <Route path="/admin/student/:id" element={<Navigate to="/students/:id" replace />} />
                      <Route path="/admin/students/:id" element={<Navigate to="/students/:id" replace />} />
                      <Route path="/campus" element={<Campus />} />
                      <Route path="/taptime" element={<Campus />} />
                      <Route path="/campus/:campusId" element={<CampusRedirect />} />
                      <Route path="/campus/:campusId/:tab" element={<Campus />} />
                      <Route path="/campus/:campusId/engagement" element={<Campus />} />
                      <Route path="/campus/:campusId/taptime" element={<Campus />} />
                      <Route path="/campus/:campusId/camp/:campId" element={<Campus />} />
                      <Route path="/campus/:campusId/camp/:campId/reports" element={<Campus />} />
                      <Route path="/campus/:campusId/camp/:campId/students" element={<Campus />} />
                      <Route path="/campus/:campusId/camp/:campId/feedback" element={<Campus />} />
                      <Route path="/campus/:campusId/camp/:campId/engagement" element={<Campus />} />
                      <Route path="/campus/:campusId/camp/:campId/validation" element={<Campus />} />
                      <Route path="/compus/:campusId" element={<CompusRedirect />} />
                      <Route path="/compus/:campusId/:tab" element={<Campus />} />
                      <Route path="/compus/:campusId/engagement" element={<Campus />} />
                      <Route path="/compus/:campusId/camp/:campId" element={<Campus />} />
                      <Route path="/compus/:campusId/camp/:campId/reports" element={<Campus />} />
                      <Route path="/compus/:campusId/camp/:campId/students" element={<Campus />} />
                      <Route path="/compus/:campusId/camp/:campId/feedback" element={<Campus />} />
                      <Route path="/compus/:campusId/camp/:campId/engagement" element={<Campus />} />
                      <Route path="/compus/:campusId/camp/:campId/validation" element={<Campus />} />
                      <Route path="/campus/camp/:id" element={<CampDetail />} />
                      
                      <Route path="/docs" element={<Docs />} />
                      <Route path="/campus/:campusId/docs" element={<Docs />} />
                      <Route path="/compus/:campusId/docs" element={<Docs />} />
                      
                      <Route path="/finance" element={<FinanceScreen />} />
                      <Route path="/:campusName/:campusId/finance" element={<FinanceScreen />} />
                      <Route path="/expenses" element={<FinanceScreen />} />
                      <Route path="/:campusName/:campusId/expenses" element={<FinanceScreen />} />
                      <Route path="/spends" element={<FinanceScreen />} />
                      <Route path="/:campusName/:campusId/spends" element={<FinanceScreen />} />
                      
                      {/* Integrated Belt Routes */}
                      <Route path="/campus/:campusId/belts" element={<BeltList />} />
                      <Route path="/campus/:campusId/belts/:beltId" element={<Navigate to="../belts" replace />} />
                      <Route path="/campus/:campusId/belts/:beltId/analytics" element={<BeltAnalytics />} />
                      <Route path="/campus/:campusId/belts/:beltId/students" element={<BeltStudents />} />
                      <Route path="/campus/:campusId/belts/:beltId/access-logs" element={<BeltAccessLogs />} />
                      <Route path="/campus/:campusId/belts/:beltId/bounced-emails" element={<BeltBouncedEmails />} />
                      <Route path="/campus/:campusId/belts/:beltId/classes/:classId" element={<Navigate to="reports" replace />} />
                      <Route path="/campus/:campusId/belts/:beltId/classes/:classId/analytics" element={<BeltAnalytics />} />
                      <Route path="/campus/:campusId/belts/:beltId/classes/:classId/students" element={<BeltStudents />} />
                      <Route path="/campus/:campusId/belts/:beltId/classes/:classId/attendance" element={<BeltAttendance />} />
                      <Route path="/campus/:campusId/belts/:beltId/classes/:classId/engagement" element={<BeltEngagement />} />
                      <Route path="/campus/:campusId/belts/:beltId/classes/:classId/curriculum" element={<BeltClassCurriculum />} />
                      <Route path="/campus/:campusId/belts/:beltId/classes/:classId/access-logs" element={<BeltAccessLogs />} />
                      <Route path="/campus/:campusId/belts/:beltId/classes/:classId/bounced-emails" element={<BeltBouncedEmails />} />
                      <Route path="/campus/:campusId/belts/:beltId/classes/:classId/reports" element={<BeltReportsList />} />
                      <Route path="/campus/:campusId/belts/:beltId/classes/:classId/reports/create" element={<BeltReportCreate />} />
                      <Route path="/campus/:campusId/belts/:beltId/classes/:classId/reports/:reportId/preview" element={<BeltReportPreview />} />
                      <Route path="/campus/:campusId/belts/:beltId/classes/:classId/evaluations" element={<TeacherEvaluationsPage defaultClassType="belt_class" />} />
                      <Route path="/campus/:campusId/camp/:campId/evaluations" element={<TeacherEvaluationsPage defaultClassType="camp" />} />
                      {/* Integrated Partnership Routes */}
                      <Route path="/campus/:campusId/partnerships" element={<PartnershipList />} />
                      <Route path="/campus/:campusId/partnerships/:partnershipId" element={<Navigate to="../partnerships" replace />} />
                      <Route path="/campus/:campusId/partnerships/:partnershipId/analytics" element={<PartnershipAnalytics />} />
                      <Route path="/campus/:campusId/partnerships/:partnershipId/students" element={<PartnershipStudents />} />
                      <Route path="/campus/:campusId/partnerships/:partnershipId/access-logs" element={<PartnershipAccessLogs />} />
                      <Route path="/campus/:campusId/partnerships/:partnershipId/bounced-emails" element={<PartnershipBouncedEmails />} />
                      <Route path="/campus/:campusId/partnerships/:partnershipId/classes/:classId" element={<Navigate to="reports" replace />} />
                      <Route path="/campus/:campusId/partnerships/:partnershipId/classes/:classId/analytics" element={<PartnershipAnalytics />} />
                      <Route path="/campus/:campusId/partnerships/:partnershipId/classes/:classId/students" element={<PartnershipStudents />} />
                      <Route path="/campus/:campusId/partnerships/:partnershipId/classes/:classId/attendance" element={<PartnershipAttendance />} />
                      <Route path="/campus/:campusId/partnerships/:partnershipId/classes/:classId/engagement" element={<PartnershipEngagement />} />
                      <Route path="/campus/:campusId/partnerships/:partnershipId/classes/:classId/curriculum" element={<PartnershipClassCurriculum />} />
                      <Route path="/campus/:campusId/partnerships/:partnershipId/classes/:classId/access-logs" element={<PartnershipAccessLogs />} />
                      <Route path="/campus/:campusId/partnerships/:partnershipId/classes/:classId/bounced-emails" element={<PartnershipBouncedEmails />} />
                      <Route path="/campus/:campusId/partnerships/:partnershipId/classes/:classId/reports" element={<PartnershipReportsList />} />
                      <Route path="/campus/:campusId/partnerships/:partnershipId/classes/:classId/reports/create" element={<PartnershipReportCreate />} />
                      <Route path="/campus/:campusId/partnerships/:partnershipId/classes/:classId/reports/:reportId/preview" element={<PartnershipReportPreview />} />
                      <Route path="/campus/:campusId/partnerships/:partnershipId/classes/:classId/evaluations" element={<TeacherEvaluationsPage defaultClassType="partner_class" />} />
                      <Route path="/teachers" element={<Teachers />} />
                      <Route path="/session-recordings" element={<TeacherEvaluationsPage />} />
                      <Route path="/session-recordings/:teacherId" element={<TeacherEvaluationsPage />} />
                      <Route path="/:campusName/:campusId/session-recordings" element={<TeacherEvaluationsPage />} />
                      <Route path="/:campusName/:campusId/session-recordings/:teacherId" element={<TeacherEvaluationsPage />} />
                      <Route path="/schedule" element={<Schedule defaultMode="draft" />} />
                      <Route path="/published" element={<Schedule defaultMode="published" />} />
                      <Route path="/campus/:campusId/schedule" element={<Schedule defaultMode="draft" />} />
                      <Route path="/campus/:campusId/published" element={<Schedule defaultMode="published" />} />
                      <Route path="/activities" element={<Navigate to="/campus" replace />} />
                      <Route path="/feedback" element={<Navigate to="/feedback/unreded" replace />} />
                      <Route path="/feedback/:tab" element={<Feedback />} />
                      <Route path="/super-admin" element={<SuperAdmin />} />
                      <Route path="/:campusName/:campusId/super-admin" element={<SuperAdmin />} />
                      <Route path="/access-logs" element={<AccessLogs />} />
                      <Route path="/access-logs/:tab" element={<AccessLogs />} />
                      <Route path="/bounced-emails" element={<BouncedEmails />} />
                      <Route path="/:campusName/:campusId/login-logs" element={<LoginLogs />} />
                      <Route path="/campus/:campusId/login-logs" element={<LoginLogs />} />
                      <Route path="/login-logs" element={<LoginLogs />} />
                      <Route path="/bounced-emails/:tab" element={<BouncedEmails />} />
                      <Route path="/marketing" element={<Marketing />} />
                      <Route path="/marketing/:tab" element={<Marketing />} />
                      <Route path="/:campusName/:campusId/marketing" element={<Marketing />} />
                      <Route path="/:campusName/:campusId/marketing/:tab" element={<Marketing />} />
                      <Route path="/:campusName/:campusId/belts/marketing" element={<Marketing />} />
                      <Route path="/:campusName/:campusId/belts/marketing/:tab" element={<Marketing />} />
                      <Route path="/campus/:campusId/belts/marketing" element={<Marketing />} />
                      <Route path="/campus/:campusId/belts/marketing/:tab" element={<Marketing />} />
                      <Route path="/belts/marketing" element={<Marketing />} />
                      <Route path="/belts/marketing/:tab" element={<Marketing />} />
                      {/* Standard /campuses/:campusId/* Routes */}
                      <Route path="/campuses" element={<Campus />} />
                      <Route path="/campuses/:campusId/dashboard" element={<Dashboard />} />
                      <Route path="/campuses/:campusId/students" element={<Students />} />
                      <Route path="/campuses/:campusId/students/:id" element={<StudentProfile />} />
                      <Route path="/campuses/:campusId/teachers" element={<Teachers />} />
                      <Route path="/campuses/:campusId/belts" element={<BeltList />} />
                      <Route path="/campuses/:campusId/camps" element={<Campus />} />
                      <Route path="/campuses/:campusId/reports" element={<DailyCampReport />} />
                      <Route path="/campuses/:campusId/settings" element={<SuperAdmin />} />

                      {/* Prefixed Admin Routes */}
                      <Route path="/:campusName/:campusId/dashboard" element={<Dashboard />} />
                      <Route path="/:campusName/:campusId/students" element={<Students />} />
                      <Route path="/:campusName/:campusId/students/:id" element={<StudentProfile />} />
                      <Route path="/:campusName/:campusId/campus" element={<Campus />} />
                      <Route path="/:campusName/:campusId/campus/:tab" element={<Campus />} />
                      <Route path="/:campusName/:campusId/engagement" element={<Campus />} />
                      <Route path="/:campusName/:campusId/taptime" element={<Campus />} />
                      <Route path="/:campusName/:campusId/camp/:campId" element={<Campus />} />
                      <Route path="/:campusName/:campusId/camp/:campId/reports" element={<Campus />} />
                      <Route path="/:campusName/:campusId/camp/:campId/students" element={<Campus />} />
                      <Route path="/:campusName/:campusId/camp/:campId/feedback" element={<Campus />} />
                      <Route path="/:campusName/:campusId/docs" element={<Docs />} />
                      <Route path="/:campusName/:campusId/camp/:campId/engagement" element={<Campus />} />
                      <Route path="/:campusName/:campusId/camp/:campId/validation" element={<Campus />} />
                      <Route path="/:campusName/:campusId/campus/camp/:id" element={<CampDetail />} />
                      
                      {/* Prefixed Belt Routes */}
                      <Route path="/:campusName/:campusId/belts" element={<BeltList />} />
                      <Route path="/:campusName/:campusId/belts/:beltId" element={<Navigate to="belts" replace />} />
                      <Route path="/:campusName/:campusId/belts/:beltId/analytics" element={<BeltAnalytics />} />
                      <Route path="/:campusName/:campusId/belts/:beltId/students" element={<BeltStudents />} />
                      <Route path="/:campusName/:campusId/belts/:beltId/access-logs" element={<BeltAccessLogs />} />
                      <Route path="/:campusName/:campusId/belts/:beltId/bounced-emails" element={<BeltBouncedEmails />} />
                      <Route path="/:campusName/:campusId/belts/:beltId/classes/:classId" element={<Navigate to="reports" replace />} />
                      <Route path="/:campusName/:campusId/belts/:beltId/classes/:classId/analytics" element={<BeltAnalytics />} />
                      <Route path="/:campusName/:campusId/belts/:beltId/classes/:classId/students" element={<BeltStudents />} />
                      <Route path="/:campusName/:campusId/belts/:beltId/classes/:classId/attendance" element={<BeltAttendance />} />
                      <Route path="/:campusName/:campusId/belts/:beltId/classes/:classId/engagement" element={<BeltEngagement />} />
                      <Route path="/:campusName/:campusId/belts/:beltId/classes/:classId/curriculum" element={<BeltClassCurriculum />} />
                      <Route path="/:campusName/:campusId/belts/:beltId/classes/:classId/access-logs" element={<BeltAccessLogs />} />
                      <Route path="/:campusName/:campusId/belts/:beltId/classes/:classId/bounced-emails" element={<BeltBouncedEmails />} />
                      <Route path="/:campusName/:campusId/belts/:beltId/classes/:classId/reports" element={<BeltReportsList />} />
                      <Route path="/:campusName/:campusId/belts/:beltId/classes/:classId/evaluations" element={<TeacherEvaluationsPage defaultClassType="belt_class" />} />
                      <Route path="/:campusName/:campusId/camp/:campId/evaluations" element={<TeacherEvaluationsPage defaultClassType="camp" />} />
                      <Route path="/:campusName/:campusId/belts/:beltId/classes/:classId/reports/create" element={<BeltReportCreate />} />
                      <Route path="/:campusName/:campusId/belts/:beltId/classes/:classId/reports/:reportId/preview" element={<BeltReportPreview />} />
                      {/* Prefixed Partnership Routes */}
                      <Route path="/:campusName/:campusId/partnerships" element={<PartnershipList />} />
                      <Route path="/:campusName/:campusId/partnerships/:partnershipId" element={<Navigate to="partnerships" replace />} />
                      <Route path="/:campusName/:campusId/partnerships/:partnershipId/analytics" element={<PartnershipAnalytics />} />
                      <Route path="/:campusName/:campusId/partnerships/:partnershipId/students" element={<PartnershipStudents />} />
                      <Route path="/:campusName/:campusId/partnerships/:partnershipId/access-logs" element={<PartnershipAccessLogs />} />
                      <Route path="/:campusName/:campusId/partnerships/:partnershipId/bounced-emails" element={<PartnershipBouncedEmails />} />
                      <Route path="/:campusName/:campusId/partnerships/:partnershipId/classes/:classId" element={<Navigate to="reports" replace />} />
                      <Route path="/:campusName/:campusId/partnerships/:partnershipId/classes/:classId/analytics" element={<PartnershipAnalytics />} />
                      <Route path="/:campusName/:campusId/partnerships/:partnershipId/classes/:classId/students" element={<PartnershipStudents />} />
                      <Route path="/:campusName/:campusId/partnerships/:partnershipId/classes/:classId/attendance" element={<PartnershipAttendance />} />
                      <Route path="/:campusName/:campusId/partnerships/:partnershipId/classes/:classId/engagement" element={<PartnershipEngagement />} />
                      <Route path="/:campusName/:campusId/partnerships/:partnershipId/classes/:classId/curriculum" element={<PartnershipClassCurriculum />} />
                      <Route path="/:campusName/:campusId/partnerships/:partnershipId/classes/:classId/access-logs" element={<PartnershipAccessLogs />} />
                      <Route path="/:campusName/:campusId/partnerships/:partnershipId/classes/:classId/bounced-emails" element={<PartnershipBouncedEmails />} />
                      <Route path="/:campusName/:campusId/partnerships/:partnershipId/classes/:classId/reports" element={<PartnershipReportsList />} />
                      <Route path="/:campusName/:campusId/partnerships/:partnershipId/classes/:classId/evaluations" element={<TeacherEvaluationsPage defaultClassType="partner_class" />} />
                      <Route path="/:campusName/:campusId/partnerships/:partnershipId/classes/:classId/reports/create" element={<PartnershipReportCreate />} />
                      <Route path="/:campusName/:campusId/partnerships/:partnershipId/classes/:classId/reports/:reportId/preview" element={<PartnershipReportPreview />} />
                      {/* Family Lead & Enrollment Management System Routes (Redirect to Leads tabs) */}
                      <Route path="/status-board" element={<Navigate to="/leads?view=status-board" replace />} />
                      <Route path="/:campusName/:campusId/status-board" element={<CampusLeadSubViewRedirect view="status-board" />} />
                      <Route path="/family-reports" element={<Navigate to="/leads?view=reports" replace />} />
                      <Route path="/:campusName/:campusId/family-reports" element={<CampusLeadSubViewRedirect view="reports" />} />
                      <Route path="/automations" element={<Navigate to="/leads?view=automations" replace />} />
                      <Route path="/:campusName/:campusId/automations" element={<CampusLeadSubViewRedirect view="automations" />} />

                      {/* Tasks Routes */}
                      <Route path="/tasks" element={<Tasks />} />
                      <Route path="/:campusName/:campusId/tasks" element={<Tasks />} />
                      
                      {/* Leads Routes */}
                      <Route path="/leads" element={<Leads />} />
                      <Route path="/leads/compare" element={<LeadCompare />} />
                      <Route path="/leads/:id" element={<Leads />} />
                      <Route path="/:campusName/:campusId/leads" element={<Leads />} />
                      <Route path="/:campusName/:campusId/leads/compare" element={<LeadCompare />} />
                      <Route path="/:campusName/:campusId/leads/:id" element={<Leads />} />

                      <Route path="/:campusName/:campusId/teachers" element={<Teachers />} />
                      <Route path="/:campusName/:campusId/schedule" element={<Schedule defaultMode="draft" />} />
                      <Route path="/:campusName/:campusId/published" element={<Schedule defaultMode="published" />} />
                      <Route path="/:campusName/:campusId/feedback" element={<SearchPreservingNavigate to="unreded" />} />
                      <Route path="/:campusName/:campusId/feedback/:tab" element={<Feedback />} />
                      <Route path="/:campusName/:campusId/access-logs" element={<SearchPreservingNavigate to="daily" />} />
                      <Route path="/:campusName/:campusId/access-logs/:tab" element={<AccessLogs />} />
                      <Route path="/:campusName/:campusId/bounced-emails" element={<SearchPreservingNavigate to="daily" />} />
                      <Route path="/:campusName/:campusId/bounced-emails/:tab" element={<BouncedEmails />} />

                      {/* Teacher Routes */}
                      <Route path="/teacher/camp-report" element={<DailyCampReport />} />
                      <Route path="/teacher/camp-report/:className/:date/Dailyreport-create" element={<DailyCampReport />} />
                      <Route path="/teacher/attendance" element={<Attendance />} />
                      <Route path="/teacher/attendance/campus/:campusId" element={<Attendance />} />
                      <Route path="/teacher/attendance/campus/:campusId/camp/:campId" element={<Attendance />} />
                      <Route path="/teacher/attendance/campus/:campusId/camp/:campId/date/:date" element={<Attendance />} />
                      <Route path="/teacher/weekly-report/:campId" element={<WeeklyCampReport />} />
                      <Route path="/teacher/weekly-report/:campId/:date" element={<WeeklyCampReport />} />
                      <Route path="/teacher/weekly-report/edit/:campId/weeklyreport-create" element={<WeeklyCampReport isEditMode={true} />} />

                    </Route>

                    {/* Default redirect */}
                    <Route path="/" element={<RootRouteRedirect />} />
                    <Route path="*" element={<WildcardRoute />} />
                  </>
                )}
              </Routes>
            </motion.div>
          </AnimatePresence>
        </div>
      </BrowserRouter>
    </QueryClientProvider>
    <NetworkErrorPopup />
    </>
  );
}

export default App;
