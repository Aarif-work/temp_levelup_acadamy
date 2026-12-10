import { useState, useRef, useEffect } from 'react';
import { Outlet, useLocation, Navigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import Sidebar from './Sidebar';
import ErrorBoundary from '../common/ErrorBoundary';
import BroadcastProgressWidget from '../../features/marketing/components/BroadcastProgressWidget';

import { useAuthStore } from '../../store/useAuthStore';



export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    return localStorage.getItem('sidebar_collapsed') === 'true';
  });
  const [consolidationCollapsed, setConsolidationCollapsed] = useState(true);
  const [leadsCollapsed, setLeadsCollapsed] = useState(true);
  const [broadcastCollapsed, setBroadcastCollapsed] = useState(true);
  const [scheduleCollapsed, setScheduleCollapsed] = useState(true);
  const location = useLocation();
  const prevPathRef = useRef(location.pathname);

  useEffect(() => {
    const wasLeads = prevPathRef.current.includes('/leads') || 
                     prevPathRef.current.includes('/status-board') || 
                     prevPathRef.current.includes('/family-reports') || 
                     prevPathRef.current.includes('/automations');
    const isNowLeads = location.pathname.includes('/leads') || 
                       location.pathname.includes('/status-board') || 
                       location.pathname.includes('/family-reports') || 
                       location.pathname.includes('/automations');

    if (!wasLeads && isNowLeads) {
      // User entered Leads screen -> default to non-expanded (collapsed) mode
      setLeadsCollapsed(true);
    }

    const wasBroadcast = prevPathRef.current.includes('/marketing') ||
                         prevPathRef.current.includes('/broadcast');
    const isNowBroadcast = location.pathname.includes('/marketing') ||
                           location.pathname.includes('/broadcast');

    if (!wasBroadcast && isNowBroadcast) {
      // User entered Broadcast screen -> default to non-expanded (collapsed) mode
      setBroadcastCollapsed(true);
    }

    const wasSchedule = prevPathRef.current.includes('/schedule') ||
                        prevPathRef.current.includes('/published');
    const isNowSchedule = location.pathname.includes('/schedule') ||
                          location.pathname.includes('/published');

    if (!wasSchedule && isNowSchedule) {
      // User entered Schedule screen -> default to non-expanded (collapsed) mode like Leads
      setScheduleCollapsed(true);
    }

    prevPathRef.current = location.pathname;
  }, [location.pathname]);

  const { user, isAuthenticated, accessToken, users } = useAuthStore();

  const hostname = window.location.hostname;
  const checkinHost = import.meta.env.VITE_CHECKIN_PORTAL_HOST || 'checkin-portal.web.app';
  const isCheckin = hostname.includes(checkinHost) || hostname.includes('checkin') || hostname.includes('kiosk');

  if (isCheckin) {
    return <Navigate to="/parent-check-in" replace />;
  }

  // Check authorization status
  const isMockToken = accessToken && accessToken.startsWith('mock-token-');
  const isRegisteredMock = isMockToken && user?.email
    ? users.some(u => u.email.toLowerCase() === user.email.toLowerCase())
    : true;
  
  const role = user?.role;
  const path = location.pathname;

  const slugPathMatch = location.pathname.match(/^\/([^/]+)\/([^/]+)(?:\/|$)/);
  const isUuid = (str) => /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(str);
  const cleanPath = (slugPathMatch && isUuid(slugPathMatch[2]))
    ? location.pathname.replace(/^\/[^/]+\/[^/]+/, '')
    : location.pathname;

  const searchParams = new URLSearchParams(location.search);
  const qEditMode = searchParams.get('editMode') || searchParams.get('editmode');

  const isEditMode = location.pathname.includes('Dailyreport-create') ||
    location.pathname.includes('/weekly-report/edit/') ||
    qEditMode === 'true';

  const isReportPath = location.pathname.includes('/teacher/camp-report') ||
    location.pathname.includes('/teacher/weekly-report') ||
    location.pathname.includes('/teacher/daily-report') ||
    location.pathname.includes('/weekly-report') ||
    location.pathname.includes('/daily-report') ||
    location.pathname.startsWith('/activity/');

  const isViewReportOnly = isReportPath && !isEditMode;

  let isAuthorized = true;

  if (isViewReportOnly) {
    isAuthorized = true;
  } else if (!isAuthenticated || !user) {
    isAuthorized = false;
  } else if (isMockToken && !isRegisteredMock) {
    isAuthorized = false;
  } else {
    // Role-based route guards
    const superAdminOnlyPaths = ['/super-admin'];
    const adminOnlyPaths = ['/admin/dashboard', '/students', '/campus', '/activities', '/feedback', '/teachers', '/schedule', '/published', '/login-logs'];
    const teacherOnlyPaths = ['/teacher/dashboard', '/teacher/camp-report', '/teacher/attendance'];
    const parentPaths = ['/parent/dashboard', '/activities/view', '/attendance', '/feedback/submit'];

    if (superAdminOnlyPaths.some(p => path.startsWith(p) || cleanPath.startsWith(p)) && !['super_admin', 'special_admin', 'owner', 'director', 'group_admin', 'sub_director', 'admin'].includes(role)) {
      isAuthorized = false;
    } else if (adminOnlyPaths.some(p => path.startsWith(p) || cleanPath.startsWith(p)) && role !== 'admin' && role !== 'sub_director' && role !== 'director' && role !== 'super_admin') {
      const isTeacherAllowedPath = role === 'teacher' && (
        path.startsWith('/campus') || cleanPath.startsWith('/campus') ||
        path.startsWith('/activities') || cleanPath.startsWith('/activities') ||
        path.startsWith('/compus') || cleanPath.startsWith('/compus')
      );
      const isSpecialAdminAllowedPath = (role === 'special_admin' || role === 'group_admin' || role === 'director' || role === 'sub_director' || role === 'owner') && (
        path.startsWith('/campus') || cleanPath.startsWith('/campus') ||
        path.startsWith('/compus') || cleanPath.startsWith('/compus') ||
        path.startsWith('/students') || cleanPath.startsWith('/students') ||
        path.startsWith('/feedback') || cleanPath.startsWith('/feedback') ||
        path.startsWith('/teachers') || cleanPath.startsWith('/teachers') ||
        path.startsWith('/schedule') || cleanPath.startsWith('/schedule') ||
        path.startsWith('/published') || cleanPath.startsWith('/published') ||
        path.startsWith('/login-logs') || cleanPath.startsWith('/login-logs')
      );
      const isParentAllowedPath = role === 'parent' && (
        path.startsWith('/activities/view') || cleanPath.startsWith('/activities/view') ||
        path.startsWith('/attendance') || cleanPath.startsWith('/attendance') ||
        path.startsWith('/feedback/submit') || cleanPath.startsWith('/feedback/submit')
      );
      if (!isTeacherAllowedPath && !isSpecialAdminAllowedPath && !isParentAllowedPath) {
        isAuthorized = false;
      }
    } else if (teacherOnlyPaths.some(p => path.startsWith(p) || cleanPath.startsWith(p)) && role !== 'teacher' && role !== 'admin' && role !== 'sub_director' && role !== 'director' && role !== 'super_admin' && role !== 'special_admin' && role !== 'group_admin' && role !== 'owner') {
      isAuthorized = false;
    } else if (parentPaths.some(p => path.startsWith(p) || cleanPath.startsWith(p)) && role !== 'parent' && role !== 'super_admin' && role !== 'admin' && role !== 'sub_director' && role !== 'director' && role !== 'special_admin' && role !== 'group_admin' && role !== 'owner') {
      isAuthorized = false;
    }
  }

  if (!isAuthorized) {
    const redirectTo = isAuthenticated ? "/dashboard" : "/login";
    // Prevent infinite redirect loop: if we're already on the target, go to login instead
    if (path === redirectTo || path.startsWith(redirectTo + '?')) {
      if (redirectTo !== "/login") {
        return <Navigate to="/login" replace />;
      }
      return null; // Already on /login, prevent loop
    }
    return <Navigate to={redirectTo} replace />;
  }


  const queryCampusId = searchParams.get("campusId") || searchParams.get("campus_id");
  const queryClassId = searchParams.get("campId") || searchParams.get("camp_id");

  const slugify = (text) => {
    return text
      ? text.toString().toLowerCase()
          .replace(/\s+/g, '-')
          .replace(/[^\w-]+/g, '')
          .replace(/--+/g, '-')
          .replace(/^-+/, '')
          .replace(/-+$/, '')
      : 'campus';
  };

  const activeCampusId = sessionStorage.getItem("activeCampusId");
  const activeCampusName = sessionStorage.getItem("activeCampusName");

  if (activeCampusId && !path.startsWith(`/${activeCampusName ? slugify(activeCampusName) : 'campus'}/${activeCampusId}`) && !path.startsWith('/campuses/') && (!slugPathMatch || (!isUuid(slugPathMatch[2]) && !/^camp-\d+$/i.test(slugPathMatch[2])))) {
    const slug = activeCampusName ? slugify(activeCampusName) : "campus";
    if (path !== '/campus' && path !== '/campus/' && path !== '/super-admin' && !path.startsWith('/teacher/') && !path.startsWith('/parent/') && !path.startsWith('/activities/view') && !path.startsWith('/attendance') && !path.startsWith('/feedback/submit')) {
      return <Navigate to={`/${slug}/${activeCampusId}${path}${location.search}`} replace />;
    }
  }

  const isFullWidthContent = location.pathname.includes('/teacher/camp-report') ||
    location.pathname.includes('/teacher/weekly-report');

  const isSchedulePage = location.pathname.includes('/schedule') || location.pathname.includes('/published');

  let campusId = queryCampusId;
  let campId = queryClassId;

  if (slugPathMatch && isUuid(slugPathMatch[2]) && !["students", "teachers", "admins", "feedback"].includes(slugPathMatch[1])) {
    campusId = slugPathMatch[2];
    const campMatchInSlug = location.pathname.match(/\/(?:camp|classes)\/([^/]+)/);
    if (campMatchInSlug) {
      campId = campMatchInSlug[1];
    }
  } else {
    const campusMatch = location.pathname.match(/^\/campus\/([^/]+)/);
    const campMatch =
      location.pathname.match(/\/(?:campus|compus)\/([^/]+)\/camp\/([^/]+)/) ||
      location.pathname.match(/\/campus\/camp\/([^/]+)/);
    campusId = campusId || (campMatch && campMatch[2] ? campMatch[1] : (campusMatch && campusMatch[1] !== 'camp' ? campusMatch[1] : null));
    campId = campId || (campMatch ? campMatch[2] || campMatch[1] : null);
  }

  if (campusId) {
    sessionStorage.setItem('activeCampusId', campusId);
    // Also store the slug so Belt pages can always build correct prefixed URLs
    if (slugPathMatch && isUuid(slugPathMatch[2]) && slugPathMatch[1]) {
      sessionStorage.setItem('activeCampusNameSlug', slugPathMatch[1]);
    }
    if (campId) {
      sessionStorage.setItem('activeCampId', campId);
    } else {
      const preserveContextPages = ['/access-logs', '/bounced-emails', '/login-logs', '/teacher/attendance', '/consolidation'];
      const shouldPreserve = preserveContextPages.some(p => location.pathname.includes(p));
      if (!shouldPreserve) {
        sessionStorage.removeItem('activeCampId');
        sessionStorage.removeItem('activeCampName');
      }
    }
  } else {
    const preserveContextPages = ['/access-logs', '/bounced-emails', '/login-logs', '/teacher/attendance', '/consolidation'];
    const shouldPreserve = preserveContextPages.some(p => location.pathname.includes(p));
    if (!shouldPreserve && (location.pathname.endsWith('/campus') || location.pathname.endsWith('/campus/'))) {
      sessionStorage.removeItem('activeCampusId');
      sessionStorage.removeItem('activeCampId');
      sessionStorage.removeItem('activeCampName');
    }
  }

  const isConsolidationPage = location.pathname.includes('/consolidation');
  const isLeadsPage = location.pathname.includes('/leads') ||
    location.pathname.includes('/status-board') ||
    location.pathname.includes('/family-reports') ||
    location.pathname.includes('/automations');
  const isBroadcastPage = location.pathname.includes('/marketing') ||
    location.pathname.includes('/broadcast');

  const showSidebarCollapsed = isConsolidationPage 
    ? consolidationCollapsed 
    : isLeadsPage 
    ? leadsCollapsed 
    : isBroadcastPage
    ? broadcastCollapsed
    : isSchedulePage
    ? scheduleCollapsed
    : sidebarCollapsed;
  const showSidebarStatic = !isViewReportOnly;

  const getRouteGroupKey = (path) => {
    if (path.includes('/schedule') || path.includes('/published')) return 'schedule';
    if (path.includes('/teachers')) return 'teachers';
    if (path.includes('/bounced-emails')) return 'bounced-emails';
    if (path.includes('/access-logs')) return 'access-logs';
    if (path.includes('/login-logs')) return 'login-logs';
    if (path.includes('/marketing')) return 'marketing';
    if (path.includes('/feedback')) return 'feedback';
    if (path.includes('/engagement')) return 'engagement';
    if (path.includes('/attendance')) return 'attendance';
    return path;
  };

  return (
    <div className={`min-h-screen bg-lightBg ${isConsolidationPage ? "h-screen overflow-hidden" : ""}`}>
      {/* Sidebar */}
      {showSidebarStatic && (
        <Sidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          isDrawerOnly={false}
          isCollapsed={showSidebarCollapsed}
          onToggleCollapse={() => {
            if (isConsolidationPage) {
              setConsolidationCollapsed(prev => !prev);
            } else if (isLeadsPage) {
              setLeadsCollapsed(prev => !prev);
            } else if (isBroadcastPage) {
              setBroadcastCollapsed(prev => !prev);
            } else if (isSchedulePage) {
              setScheduleCollapsed(prev => !prev);
            } else {
              setSidebarCollapsed(prev => {
                const next = !prev;
                localStorage.setItem('sidebar_collapsed', String(next));
                return next;
              });
            }
          }}
          onNavigateLeads={() => setLeadsCollapsed(true)}
          onNavigateBroadcast={() => setBroadcastCollapsed(true)}
          onNavigateSchedule={() => setScheduleCollapsed(true)}
        />
      )}

      {/* Main content */}
      <div 
        className={`
          transition-all duration-300 ease-in-out
          ${showSidebarStatic ? (showSidebarCollapsed ? "lg:pl-[72px]" : "lg:pl-[180px]") : ""}
          ${isConsolidationPage ? "h-screen flex flex-col min-h-0" : ""}
        `}
      >
        {/* Floating menu button for mobile/tablet when sidebar is not visible */}
        {showSidebarStatic && !sidebarOpen && (
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden fixed top-4 left-4 z-40 p-2 rounded-xl bg-white/80 backdrop-blur-sm shadow-md border border-gray-200/60 text-gray-600 hover:text-[#1865F2] hover:bg-white transition-all duration-200"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
          </button>
        )}

        <main className={
          isFullWidthContent
            ? "p-0"
            : isConsolidationPage
            ? "pt-8 lg:pt-2 px-2 pb-2 sm:px-3 sm:pb-2 lg:px-4 lg:pb-2 flex-1 flex flex-col min-h-0 overflow-hidden"
            : isSchedulePage
            ? "pt-16 lg:pt-4 px-2 sm:px-3 lg:px-3 pb-1 w-full"
            : "pt-16 lg:pt-4 px-4 pb-2 sm:px-5 sm:pb-2 lg:px-6 lg:pb-2"
        }>
          <AnimatePresence initial={false}>
            <motion.div
              key={getRouteGroupKey(location.pathname)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.15 }}
              className={isConsolidationPage ? "flex-1 flex flex-col min-h-0 min-w-0" : ""}
            >
              <ErrorBoundary>
                <Outlet />
              </ErrorBoundary>
            </motion.div>
          </AnimatePresence>
        </main>


      </div>

      <BroadcastProgressWidget />
    </div>
  );
}
