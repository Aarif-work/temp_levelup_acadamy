import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Users,
  Building2,
  MessageSquareText,
  X,
  GraduationCap,
  AudioLines,
  Shield,
  LogOut,
  ClipboardCheck,
  TrendingUp,
  KeyRound,
  MailX,
  ArrowLeft,
  FileText,
  LayoutGrid,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Award,
  BookOpen,
  Megaphone,
  Timer,
  LogIn,
  Handshake,
  FileCheck,
  PhoneCall,
  Receipt,
  FolderOpen,
  CalendarDays,
} from "lucide-react";
import { useAuthStore } from "../../store/useAuthStore";
import { ROLES } from "../../types";
import { useDataStore } from "../../store/useDataStore";

const faviconImg = "/favicon.svg";
const fullLogoImg = "/levelup-logo.svg";
import ComingSoonModal from "../ui/ComingSoonModal";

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

export default function Sidebar({
  isOpen,
  onClose,
  isDrawerOnly = false,
  isCollapsed = false,
  onToggleCollapse,
}) {
  const { user, logout } = useAuthStore();
  const { bouncedEmails: rawBouncedEmails, camps: rawCamps, campuses: rawCampuses } = useDataStore();
  const bouncedEmails = Array.isArray(rawBouncedEmails) ? rawBouncedEmails : [];
  const camps = Array.isArray(rawCamps) ? rawCamps : [];
  const campuses = useMemo(() => (Array.isArray(rawCampuses) ? rawCampuses : []), [rawCampuses]);
  const location = useLocation();
  const navigate = useNavigate();

  const [comingSoonFeature, setComingSoonFeature] = useState(null);

  const [collapsedSections, setCollapsedSections] = useState(() => {
    try {
      const saved = localStorage.getItem("sidebar_collapsed_sections");
      if (saved) return JSON.parse(saved);
    } catch {
      // Fall back to default empty (all sections open by default)
    }
    return {};
  });

  const toggleSectionCollapse = (sectionName) => {
    setCollapsedSections((prev) => {
      const next = {
        ...prev,
        [sectionName]: !prev[sectionName],
      };
      localStorage.setItem("sidebar_collapsed_sections", JSON.stringify(next));
      return next;
    });
  };

  const visuallyCollapsed = isCollapsed;

  const isTeacher = user?.role === ROLES.TEACHER || user?.role === "teacher";
  const isSuperAdmin =
    user?.role === ROLES.SUPER_ADMIN ||
    user?.role === "super_admin" ||
    user?.role === ROLES.SPECIAL_ADMIN ||
    user?.role === "special_admin";
  const isDirector = user?.role === ROLES.DIRECTOR || user?.role === "director" || user?.role === ROLES.GROUP_ADMIN || user?.role === "group_admin";
  const isSubDirector = user?.role === ROLES.SUB_DIRECTOR || user?.role === "sub_director" || user?.role === ROLES.ADMIN || user?.role === "admin";
  const isAdmin = isSubDirector;
  const isGroupAdmin = isDirector;
  const isParent = user?.role === ROLES.PARENT || user?.role === "parent";
  const isSpecialAdmin = user?.role === "special_admin" || user?.role === ROLES.SPECIAL_ADMIN;
  const isOwner = user?.role === ROLES.OWNER || user?.role === "owner";
  const assignedCampuses = user?.campusIds || user?.campus_ids || [];

  const groupAdminCampusIds = [
    ...(user?.campusIds || []),
    ...(user?.campus_ids || []),
    ...(user?.campusId ? [user.campusId] : []),
    ...(user?.campus_id ? [user.campus_id] : []),
  ].map(String).filter(Boolean);
  const uniqueGroupAdminCampusIds = [...new Set(groupAdminCampusIds)];

  const hasMultipleCampuses =
    isSuperAdmin ||
    isSpecialAdmin ||
    uniqueGroupAdminCampusIds.includes("all") ||
    uniqueGroupAdminCampusIds.length > 1 ||
    campuses.length > 1;

  const searchParams = new URLSearchParams(location.search);
  const queryCampusId = searchParams.get("campusId") || searchParams.get("campus_id");
  const queryClassId = searchParams.get("campId") || searchParams.get("camp_id");

  const slugPathMatch = location.pathname.match(/^\/([^/]+)\/([^/]+)(?:\/|$)/);
  const isUuid = (str) => /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(str) || /^camp-\d+$/i.test(str);

  let campusId = queryCampusId;
  let campId = queryClassId;

  if (slugPathMatch && isUuid(slugPathMatch[2]) && !["students", "teachers", "admins", "feedback"].includes(slugPathMatch[1])) {
    campusId = slugPathMatch[2];
    const campMatchInSlug = location.pathname.match(/\/(?:camp|belts\/[^/]+\/classes|partnerships\/[^/]+\/classes)\/([^/]+)/);
    if (campMatchInSlug) {
      campId = campMatchInSlug[1];
    } else {
      const preserveContextPages = [
        "/access-logs",
        "/bounced-emails",
        "/login-logs",
        "/teacher/attendance",
        "/consolidation",
        "/teacher/camp-report",
        "/teacher/weekly-report",
        "/weekly-report",
        "/Dailyreport-create",
        "/weeklyreport-create",
        "/dashboard",
      ];
      const shouldPreserve = preserveContextPages.some((p) =>
        location.pathname.includes(p),
      );
      if (shouldPreserve) {
        campId = sessionStorage.getItem("activeCampId");
      }
    }

    // Preserve activeBeltId in slug-path context too
    const beltMatchInSlug = location.pathname.match(/\/belts\/([^/]+)/);
    if (beltMatchInSlug) {
      sessionStorage.setItem("activeBeltId", beltMatchInSlug[1]);
    } else if (!location.pathname.includes('/belts/')) {
      const preserveContextPages = [
        "/access-logs",
        "/bounced-emails",
        "/login-logs",
        "/teacher/attendance",
        "/consolidation",
        "/teacher/camp-report",
        "/teacher/weekly-report",
        "/weekly-report",
        "/Dailyreport-create",
        "/weeklyreport-create",
        "/dashboard",
      ];
      const shouldPreserve = preserveContextPages.some((p) =>
        location.pathname.includes(p),
      );
      if (!shouldPreserve) {
        sessionStorage.removeItem("activeBeltId");
      }
    }
  } else {
    const campusMatch = location.pathname.match(/^\/campus\/([^/]+)/);
    const pathCampusMatch = location.pathname.match(/\/campus\/([0-9a-fA-F-]{36})/);
    campusId = queryCampusId || (pathCampusMatch ? pathCampusMatch[1] : (campusMatch && campusMatch[1] !== "camp" ? campusMatch[1] : null));

    const campMatch =
      location.pathname.match(/\/(?:campus|compus)\/([^/]+)\/(?:camp|belts\/[^/]+\/classes|partnerships\/[^/]+\/classes)\/([^/]+)/) ||
      location.pathname.match(/\/campus\/(?:camp|belts\/[^/]+\/classes|partnerships\/[^/]+\/classes)\/([^/]+)/) ||
      location.pathname.match(/\/(?:teacher\/)?weekly-report\/(?:edit\/)?([^/]+)/);
    const pathCampMatch = location.pathname.match(/\/camp\/([0-9a-fA-F-]{36})/);
    campId = queryClassId || (pathCampMatch ? pathCampMatch[1] : (campMatch ? campMatch[2] || campMatch[1] : null));
    
    const beltMatch = location.pathname.match(/\/belts\/([^/]+)/);
    if (beltMatch) {
       sessionStorage.setItem("activeBeltId", beltMatch[1]);
    } else if (!location.pathname.includes('/belts/')) {
       const preserveContextPages = [
         "/access-logs",
         "/bounced-emails",
         "/login-logs",
         "/teacher/attendance",
         "/consolidation",
         "/teacher/camp-report",
         "/teacher/weekly-report",
         "/weekly-report",
         "/Dailyreport-create",
         "/weeklyreport-create",
         "/dashboard",
       ];
       const shouldPreserve = preserveContextPages.some((p) =>
         location.pathname.includes(p),
       );
       if (!shouldPreserve) {
         sessionStorage.removeItem("activeBeltId");
       }
    }
  }

  if (campusId) {
    sessionStorage.setItem("activeCampusId", campusId);
    const storedCampuses = useDataStore.getState().campuses || [];
    const campus = storedCampuses.find(c => String(c.id || c.campus_id) === String(campusId));
    if (campus) {
      const name = campus.campus_name || campus.name || "";
      if (name) sessionStorage.setItem("activeCampusName", name);
    }
    if (campId) {
      sessionStorage.setItem("activeCampId", campId);
    } else {
      // Do not clear the activeCampId from session if we are on a whitelisted context page
      const preserveContextPages = [
        "/access-logs",
        "/bounced-emails",
        "/login-logs",
        "/teacher/attendance",
        "/consolidation",
        "/teacher/camp-report",
        "/teacher/weekly-report",
        "/weekly-report",
        "/Dailyreport-create",
        "/weeklyreport-create",
        "/dashboard",
      ];
      const shouldPreserve = preserveContextPages.some((p) =>
        location.pathname.includes(p),
      );
      if (!shouldPreserve) {
        sessionStorage.removeItem("activeCampId");
      }
    }
  } else {
    if (!hasMultipleCampuses) {
      if (assignedCampuses.length === 1) {
        campusId = String(assignedCampuses[0]);
        sessionStorage.setItem("activeCampusId", campusId);
        const storedCampuses = useDataStore.getState().campuses || [];
        const campus = storedCampuses.find(c => String(c.id || c.campus_id) === String(campusId));
        if (campus) {
          const name = campus.campus_name || campus.name || "";
          if (name) {
            sessionStorage.setItem("activeCampusName", name);
            sessionStorage.setItem("activeCampusNameSlug", slugify(name));
          }
        }
      } else if (isGroupAdmin || isOwner) {
        const singleId = uniqueGroupAdminCampusIds[0] || (campuses.length === 1 ? (campuses[0].campus_id || campuses[0].id) : null);
        if (singleId) {
          campusId = String(singleId);
          sessionStorage.setItem("activeCampusId", campusId);
          const storedCampuses = useDataStore.getState().campuses || [];
          const campus = storedCampuses.find(c => String(c.id || c.campus_id) === String(campusId));
          if (campus) {
            const name = campus.campus_name || campus.name || "";
            if (name) {
              sessionStorage.setItem("activeCampusName", name);
              sessionStorage.setItem("activeCampusNameSlug", slugify(name));
            }
          }
        }
      }
    } else {
      const preserveContextPages = [
        "/access-logs",
        "/bounced-emails",
        "/login-logs",
        "/teacher/attendance",
        "/consolidation",
        "/teacher/camp-report",
        "/teacher/weekly-report",
        "/weekly-report",
        "/Dailyreport-create",
        "/weeklyreport-create",
        "/dashboard",
      ];
      const shouldPreserve = preserveContextPages.some((p) =>
        location.pathname.includes(p),
      );
      if (shouldPreserve) {
        campusId = sessionStorage.getItem("activeCampusId");
        campId = sessionStorage.getItem("activeCampId");
      } else if (
        location.pathname.endsWith("/campus") ||
        location.pathname.endsWith("/campus/")
      ) {
        sessionStorage.removeItem("activeCampusId");
        sessionStorage.removeItem("activeCampId");
      }
    }
  }

  if (campusId === "undefined" || campusId === "null") campusId = null;
  if (campId === "undefined" || campId === "null") campId = null;

  const isInsideClass = !!(campusId && campId);
  let activeCampusId = sessionStorage.getItem("activeCampusId") || campusId;
  if (activeCampusId === "undefined" || activeCampusId === "null") activeCampusId = null;
  const activeCampusName = sessionStorage.getItem("activeCampusName");
  const activeCampusNameSlug = sessionStorage.getItem("activeCampusNameSlug");
  const campusPrefix = activeCampusId 
    ? `/${activeCampusNameSlug || (activeCampusName ? slugify(activeCampusName) : 'campus')}/${activeCampusId}` 
    : '';

  useEffect(() => {
    if (activeCampusId && activeCampusId !== 'all' && campuses && campuses.length > 0) {
      const match = campuses.find((c) => String(c.id || c.campus_id) === String(activeCampusId));
      if (match) {
        const correctName = match.campus_name || match.name || '';
        if (correctName && sessionStorage.getItem('activeCampusName') !== correctName) {
          sessionStorage.setItem('activeCampusName', correctName);
          sessionStorage.setItem('activeCampusNameSlug', slugify(correctName));
        }
      }
    }
  }, [activeCampusId, campuses]);

  const attendanceHref =
    campusId && campId
      ? `/teacher/attendance/campus/${campusId}/camp/${campId}`
      : "/teacher/attendance";

  let navigation = [];
  if (isInsideClass && (isSuperAdmin || isSpecialAdmin || isGroupAdmin || isOwner || isAdmin || isTeacher)) {
    const beltMatch = location.pathname.match(/\/belts\/([^/]+)/);
    const beltId = beltMatch ? beltMatch[1] : sessionStorage.getItem("activeBeltId");
    const partnershipMatch = location.pathname.match(/\/partnerships\/([^/]+)/);
    const partnershipId = partnershipMatch ? partnershipMatch[1] : null;
    const preserveContextPages = [
      "/access-logs",
      "/bounced-emails",
      "/login-logs",
      "/teacher/attendance",
      "/consolidation",
    ];
    const shouldPreserve = preserveContextPages.some((p) =>
      location.pathname.includes(p),
    );
    const isBeltClass = !!beltId && (location.pathname.includes('/belts/') || shouldPreserve);
    const isPartnershipClass = !!partnershipId && (location.pathname.includes('/partnerships/') || shouldPreserve);
    
    let classContextPrefix = `${campusPrefix}/camp/${campId}`;
    if (isBeltClass) {
      classContextPrefix = `${campusPrefix}/belts/${beltId}/classes/${campId}`;
    } else if (isPartnershipClass) {
      classContextPrefix = `${campusPrefix}/partnerships/${partnershipId}/classes/${campId}`;
    }

    const currentSearchParams = new URLSearchParams(location.search);
    const storedMakeup = (() => {
      if (!campId) return null;
      try {
        const raw = sessionStorage.getItem(`activeMakeup_${campId}`);
        return raw ? JSON.parse(raw) : null;
      } catch {
        return null;
      }
    })();

    const isMakeup = currentSearchParams.get('is_makeup') === 'true' || location.state?.isMakeup || Boolean(storedMakeup?.isMakeup);
    const makeupDate = currentSearchParams.get('makeup_date') || location.state?.makeupDate || storedMakeup?.makeupDate;
    const makeupId = currentSearchParams.get('makeup_id') || location.state?.makeupId || storedMakeup?.makeupId;

    let makeupQs = '';
    if (isMakeup) {
      const q = new URLSearchParams();
      q.set('is_makeup', 'true');
      if (makeupDate) q.set('makeup_date', makeupDate);
      if (makeupId) q.set('makeup_id', makeupId);
      makeupQs = `?${q.toString()}`;
    }

    const detailsSection = isBeltClass
      ? "Belt Details"
      : isPartnershipClass
      ? "Partnership Details"
      : "Camp Details";

    navigation = [
      {
        name: "Reports",
        href: `${classContextPrefix}/reports${makeupQs}`,
        icon: FileText,
        section: detailsSection,
      },
      {
        name: "Students",
        href: `${classContextPrefix}/students${makeupQs}`,
        icon: Users,
        section: detailsSection,
      },
      {
        name: "Attendance",
        href: (isBeltClass || isPartnershipClass) ? `${classContextPrefix}/attendance${makeupQs}` : (campId ? `${attendanceHref}${makeupQs}` : attendanceHref),
        icon: ClipboardCheck,
        section: detailsSection,
      },
      ...((isBeltClass || isPartnershipClass) ? [{
        name: "Curriculum",
        href: `${classContextPrefix}/curriculum${makeupQs}`,
        icon: BookOpen,
        section: detailsSection,
      }] : [{
        name: "Feedback",
        href: `${classContextPrefix}/feedback${makeupQs}`,
        icon: MessageSquareText,
        section: detailsSection,
      }]),
      {
        name: "Engagement",
        href: `${classContextPrefix}/engagement${makeupQs}`,
        icon: TrendingUp,
        section: detailsSection,
      },
      {
        name: "Session Recordings",
        href: `${classContextPrefix}/evaluations`,
        icon: AudioLines,
        section: detailsSection,
      },
      {
        name: "Access Logs",
        href: campId 
          ? ((isBeltClass || isPartnershipClass) ? `${classContextPrefix}/access-logs` : `${campusPrefix}/access-logs/daily?camp_id=${campId}`)
          : `${campusPrefix}/access-logs/daily`,
        icon: KeyRound,
        section: "Security & Logs",
      },
      {
        name: "Bounced Emails",
        href: campId 
          ? ((isBeltClass || isPartnershipClass) ? `${classContextPrefix}/bounced-emails` : `${campusPrefix}/bounced-emails/daily?camp_id=${campId}`)
          : `${campusPrefix}/bounced-emails/daily`,
        icon: MailX,
        section: "Security & Logs",
      },
    ];

    if (!isTeacher && !isBeltClass && !isPartnershipClass) {
      navigation.push({
        name: "Login Logs",
        href: campId ? `${campusPrefix}/login-logs?camp_id=${campId}` : `${campusPrefix}/login-logs`,
        icon: LogIn,
        section: "Security & Logs",
      });
      navigation.push({
        name: "Data Load",
        href: `${campusPrefix}/consolidation`,
        icon: FileCheck,
        section: "Tools",
      });
    }

    if (isBeltClass) {
      if (isSuperAdmin || isSpecialAdmin || isGroupAdmin || isOwner || isSubDirector || isAdmin) {
        navigation.splice(navigation.findIndex(item => item.section === "Security & Logs"), 0, {
          name: "Belt Broadcasts",
          href: `${campusPrefix}/belts/marketing`,
          icon: Megaphone,
          section: "Operations",
        });
      }
    }
  } else {
    if (activeCampusId) {
      if (isTeacher) {
        navigation = [
          {
            name: "Dashboard",
            href: `${campusPrefix}/dashboard`,
            icon: LayoutGrid,
            section: "Workspace",
          },
          {
            name: "Camps",
            href: `${campusPrefix}/campus`,
            icon: Building2,
            section: "Workspace",
          },
          {
            name: "Belt Programs",
            href: `${campusPrefix}/belts`,
            icon: Award,
            section: "Workspace",
          },
          {
            name: "Partnerships",
            href: `${campusPrefix}/partnerships`,
            icon: Handshake,
            section: "Workspace",
          },
          {
            name: "Tasks",
            href: `${campusPrefix}/tasks`,
            icon: ClipboardCheck,
            section: "Operations",
          },
          {
            name: "Recordings",
            href: activeCampusId ? `${campusPrefix}/session-recordings` : "/session-recordings",
            icon: AudioLines,
            section: "Operations",
          },
          {
            name: "Access Logs",
            href: `${campusPrefix}/access-logs/daily`,
            icon: KeyRound,
            section: "Security & Logs",
          },
          {
            name: "Bounced Emails",
            href: `${campusPrefix}/bounced-emails/daily`,
            icon: MailX,
            section: "Security & Logs",
          },
        ];
      } else {
        // Staff: Super Admin, Admin, Special Admin, Director, Owner
        navigation = [
          {
            name: "Dashboard",
            href: `${campusPrefix}/dashboard`,
            icon: LayoutGrid,
            section: "Workspace",
          },
          {
            name: "Camps",
            href: `${campusPrefix}/campus`,
            icon: Building2,
            section: "Workspace",
            exact: true,
          },
          {
            name: "Belt Programs",
            href: `${campusPrefix}/belts`,
            icon: Award,
            section: "Workspace",
          },
          {
            name: "Partnerships",
            href: `${campusPrefix}/partnerships`,
            icon: Handshake,
            section: "Workspace",
          },
          {
            name: "Schedule",
            href: `${campusPrefix}/schedule`,
            icon: CalendarDays,
            section: "Workspace",
          },
          {
            name: "Students",
            href: `${campusPrefix}/students`,
            icon: Users,
            section: "Workspace",
          },
          {
            name: "Feedback",
            href: `${campusPrefix}/feedback`,
            icon: MessageSquareText,
            section: "Workspace",
          },
          ...((isSuperAdmin || isSpecialAdmin || isGroupAdmin || isOwner || isSubDirector || isAdmin) ? [{
            name: "Recordings",
            href: activeCampusId ? `${campusPrefix}/session-recordings` : "/session-recordings",
            icon: AudioLines,
            section: "Operations",
          }] : []),
          ...((isSuperAdmin || isOwner || isGroupAdmin) ? [{
            name: "Docs",
            href: `${campusPrefix}/docs`,
            icon: FolderOpen,
            section: "Operations",
          }] : []),
          {
            name: "Tasks",
            href: `${campusPrefix}/tasks`,
            icon: ClipboardCheck,
            section: "Operations",
          },
          {
            name: "Leads",
            href: `${campusPrefix}/leads`,
            icon: PhoneCall,
            section: "Operations",
          },
          {
            name: "Expense",
            href: `${campusPrefix}/finance`,
            icon: Receipt,
            section: "Operations",
          },
          ...((isSuperAdmin || isSpecialAdmin || isGroupAdmin || isOwner || isSubDirector || isAdmin) ? [{
            name: "Broadcasts",
            href: `${campusPrefix}/marketing`,
            icon: Megaphone,
            section: "Operations",
          }] : []),
          {
            name: "Engagement",
            href: `${campusPrefix}/engagement`,
            icon: TrendingUp,
            section: "Security & Logs",
          },
          {
            name: "TapTime Logs",
            href: `${campusPrefix}/taptime`,
            icon: Timer,
            section: "Security & Logs",
          },
          {
            name: "Access Logs",
            href: `${campusPrefix}/access-logs/daily`,
            icon: KeyRound,
            section: "Security & Logs",
          },
          {
            name: "Login Logs",
            href: `${campusPrefix}/login-logs`,
            icon: LogIn,
            section: "Security & Logs",
          },
          {
            name: "Bounced Emails",
            href: `${campusPrefix}/bounced-emails/daily`,
            icon: MailX,
            section: "Security & Logs",
          },
        ];
      }
    } else if (isTeacher && assignedCampuses && assignedCampuses.length > 0 && assignedCampuses[0] !== 'all' && !hasMultipleCampuses) {
      const teacherCampusId = assignedCampuses[0];
      const tCampusPrefix = `/${activeCampusNameSlug || (activeCampusName ? slugify(activeCampusName) : 'campus')}/${teacherCampusId}`;
      navigation = [
        {
          name: "Dashboard",
          href: `${tCampusPrefix}/dashboard`,
          icon: LayoutGrid,
          section: "Workspace",
        },
        {
          name: "Camps",
          href: `${tCampusPrefix}/campus`,
          icon: Building2,
          section: "Workspace",
        },
        {
          name: "Belt Programs",
          href: `${tCampusPrefix}/belts`,
          icon: Award,
          section: "Workspace",
        },
        {
          name: "Partnerships",
          href: `${tCampusPrefix}/partnerships`,
          icon: Handshake,
          section: "Workspace",
        },
        {
          name: "Tasks",
          href: `${tCampusPrefix}/tasks`,
          icon: ClipboardCheck,
          section: "Operations",
        },
        {
          name: "Access Logs",
          href: `${tCampusPrefix}/access-logs/daily`,
          icon: KeyRound,
          section: "Security & Logs",
        },
        {
          name: "Bounced Emails",
          href: `${tCampusPrefix}/bounced-emails/daily`,
          icon: MailX,
          section: "Security & Logs",
        },
      ];
    } else if (isParent) {
      navigation = [
        {
          name: "Reports",
          href: "/activities/view",
          icon: ClipboardCheck,
          section: "Parent Portal",
        },
        {
          name: "Attendance",
          href: "/attendance",
          icon: ClipboardCheck,
          section: "Parent Portal",
        },
        {
          name: "Feedback",
          href: "/feedback/submit",
          icon: MessageSquareText,
          section: "Parent Portal",
        },
      ];
    } else {
      // Out of a campus (at /campus selecting a campus)
      navigation = [
        {
          name: "Campuses",
          href: "/campus",
          icon: Building2,
          section: "Workspace",
          exact: true,
        },
      ];
    }
  }

  return (
    <>
      {/* Mobile backdrop */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className={`fixed inset-0 bg-slate-950/40 backdrop-blur-xs z-30 ${isDrawerOnly ? "" : "lg:hidden"}`}
          />
        )}
      </AnimatePresence>

      {/* Sidebar container */}
      <div
        className={`
          fixed top-0 bottom-0 left-0 z-40 ${visuallyCollapsed ? "w-[180px] lg:w-[72px]" : "w-[180px]"}
          ${isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
          bg-gradient-to-b from-white via-[#eff6ff] to-white text-slate-800
          transition-all duration-300 ease-in-out
          flex flex-col border-r border-slate-200/80 shadow-lg
        `}
      >

        <div
          className={`flex items-center justify-between pt-4 pb-2.5 px-3 relative z-10 w-full ${visuallyCollapsed ? "lg:w-[72px] lg:pt-4 lg:pb-2.5 lg:px-2 lg:justify-center" : "lg:px-3 lg:justify-start"}`}
        >
          <div className="flex items-center justify-center">
            {visuallyCollapsed ? (
              <img
                src={faviconImg}
                alt="LevelUp Academy Logo"
                className="h-9 w-9 object-contain"
              />
            ) : (
              <img
                src={fullLogoImg}
                alt="LevelUp Academy Logo"
                className="h-9 w-auto object-contain animate-fade-in"
              />
            )}
          </div>

          <div className="flex items-center gap-1">
            {/* Mobile close button */}
            <button
              onClick={onClose}
              className="lg:hidden p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Section */}
        <nav className="flex-1 px-2 pt-1.5 pb-2 space-y-1 overflow-y-auto relative z-10 scrollbar-none">
          {/* Section 1: Main navigation */}
          <div className="space-y-1">
            {isInsideClass && (isSuperAdmin || isSpecialAdmin || isGroupAdmin || isOwner || isAdmin || isTeacher) && (
              <button
                onClick={() => {
                  onClose();
                  if (campId) {
                    sessionStorage.removeItem(`activeMakeup_${campId}`);
                  }
                  if (location.pathname.includes('/belts/')) {
                    navigate(`${campusPrefix}/belts`);
                  } else if (location.pathname.includes('/partnerships/')) {
                    navigate(`${campusPrefix}/partnerships`);
                  } else {
                    const savedTab = sessionStorage.getItem("activeCampTab");
                    const targetTab = savedTab === "finished" ? "completed" : "active";
                    navigate(activeCampusId ? `${campusPrefix}/campus/${targetTab}` : "/campus");
                  }
                }}
                className="w-full relative block mb-3 text-left cursor-pointer"
              >
                <div className={`
                  flex items-center gap-2.5 py-2 px-2.5 rounded-xl transition-all duration-150 group text-[#1865F2] font-bold bg-blue-50/80 hover:bg-blue-100/80 border border-blue-100/80
                  ${visuallyCollapsed ? "lg:justify-center lg:px-0 lg:w-10 lg:h-10 lg:mx-auto" : ""}
                `}>
                  <ArrowLeft className="w-5 h-5 shrink-0 transition-transform group-hover:-translate-x-0.5 text-[#1865F2]" />
                  {!visuallyCollapsed && (
                    <span className="text-xs leading-none font-bold">
                      {location.pathname.includes('/belts/') ? "Back to Belt" : location.pathname.includes('/partnerships/') ? "Back to Partnerships" : "Back to Camps"}
                    </span>
                  )}
                </div>
              </button>
            )}
            {/* Render grouped sections */}
            {(() => {
              return navigation.map((item, idx) => {
                const itemPath = item.href.split('?')[0];
                const isActive = item.exact
                  ? location.pathname === itemPath || ((item.name === "Camps" || item.name === "Campuses") && (location.pathname.startsWith(itemPath) || location.pathname.includes('/camp/')))
                  : location.pathname === itemPath ||
                    location.pathname.startsWith(itemPath + "/") ||
                    (item.name === "Schedule" && (location.pathname.includes('/schedule') || location.pathname.includes('/published'))) ||
                    (item.name === "Reports" && (location.pathname.includes('/camp-report') || location.pathname.includes('/weekly-report') || location.pathname.endsWith('/reports') || location.pathname.includes('/reports/'))) ||
                    (item.name === "Attendance" && location.pathname.includes('/attendance')) ||
                    (item.name === "Students" && location.pathname.match(/\/students\//)) ||
                    (item.name === "Access Logs" && location.pathname.includes('/access-logs')) ||
                    (item.name === "Bounced Emails" && location.pathname.includes('/bounced-emails'));
                const Icon = item.icon;

                const isBouncedEmailItem = item.name === "Bounced Emails";
                const classBounces = (() => {
                  if (!isBouncedEmailItem || !bouncedEmails) return [];
                  
                  let filtered = bouncedEmails;
                  if (campId) {
                    filtered = bouncedEmails.filter(
                      (b) => String(b.camp_id) === String(campId),
                    );
                  } else {
                    const activeCapId = campusId || activeCampusId;
                    if (activeCapId) {
                      const campusClassIds = camps
                        .filter((c) => String(c.campusId || c.campus_id) === String(activeCapId))
                        .map((c) => String(c.id || c.camp_id));
                      filtered = bouncedEmails.filter(
                        (b) => campusClassIds.includes(String(b.camp_id)),
                      );
                    }
                  }

                  const grouped = {};
                  filtered.forEach((log) => {
                    const cId = log.camp_id || log.camp_id;
                    const key = `${log.parent_id}_${cId}_${log.report_date}_${log.bounced_email}`;
                    grouped[key] = true;
                  });
                  return Object.keys(grouped);
                })();
                const showBouncedBadge =
                  isBouncedEmailItem && classBounces.length > 0;

                const prevItem = idx > 0 ? navigation[idx - 1] : null;
                const showSectionHeader =
                  item.section &&
                  (!prevItem || prevItem.section !== item.section);

                // Only show divider between sections in collapsed mode (exclude the very first item/top header)
                const showCollapsedDivider = visuallyCollapsed && showSectionHeader && idx > 0;

                const isSectionCollapsed = Boolean(collapsedSections[item.section]);
                const isBackToCampuses = item.name === "Back to Campuses";

                 return (
                  <div key={item.name} className={`space-y-1 ${isBackToCampuses ? "mb-4" : ""}`}>
                     {showSectionHeader && (
                       visuallyCollapsed ? (
                         showCollapsedDivider ? (
                           <div className="py-2.5 px-1 flex flex-col items-center justify-center gap-1">
                             <div className="w-4 h-[1.5px] bg-slate-400/90 rounded-full" />
                             <div className="w-4 h-[1.5px] bg-slate-400/90 rounded-full" />
                           </div>
                         ) : null
                       ) : (
                         <div
                           onClick={() => toggleSectionCollapse(item.section)}
                           className="flex items-center justify-between px-3 pt-2 pb-1 cursor-pointer select-none group/sec hover:bg-slate-100/50 rounded-lg transition-colors"
                           title="Click to expand/collapse section"
                         >
                           <span className="text-[10px] font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                             <ChevronDown
                               className={`w-3 h-3 text-slate-700 transition-transform duration-200 ${
                                 isSectionCollapsed ? "-rotate-90" : "rotate-0"
                               }`}
                             />
                             {item.section}
                           </span>
                         </div>
                       )
                    )}
                    {(!isSectionCollapsed || visuallyCollapsed) && (
                      <Link
                        to={item.isComingSoon ? "#" : item.href}
                        onClick={(e) => {
                          if (item.isComingSoon) {
                            e.preventDefault();
                            setComingSoonFeature(item);
                            if (window.innerWidth < 1024) {
                              onClose();
                            }
                            return;
                          }
                          onClose();
                        }}
                        className="relative block group select-none cursor-pointer"
                      >
                        <div
                          className={`
                            flex items-center gap-2.5 py-2 px-2.5 rounded-xl transition-all duration-150 ease-in-out
                            ${
                              isActive || isBackToCampuses
                                ? "bg-blue-50/80 text-[#1865F2] font-bold border border-blue-100/80"
                                : showBouncedBadge
                                  ? "text-rose-600 font-bold bg-rose-50/60 border border-rose-100/80 hover:bg-rose-100/80"
                                  : "text-slate-700 font-semibold hover:bg-slate-100/70 hover:text-slate-900 border border-transparent"
                            }
                            ${visuallyCollapsed ? "lg:justify-center lg:px-0 lg:w-10 lg:h-10 lg:mx-auto" : ""}
                          `}
                        >
                          <Icon
                            className={`w-5 h-5 shrink-0 transition-colors ${
                              isActive || isBackToCampuses
                                ? "text-[#1865F2]"
                                : showBouncedBadge
                                  ? "text-rose-600"
                                  : "text-slate-500 group-hover:text-slate-800"
                            }`}
                          />
                          <span
                            className={`text-xs leading-none ${
                              visuallyCollapsed ? "lg:hidden" : "block"
                            } font-medium`}
                          >
                            {item.name}
                          </span>
                          {item.isComingSoon && !visuallyCollapsed && (
                            <span className="ml-auto shrink-0 text-[9px] font-black tracking-wider px-1.5 py-0.5 rounded-md bg-amber-500/10 text-amber-600 border border-amber-500/20 uppercase">
                              Soon
                            </span>
                          )}
                          {showBouncedBadge && !visuallyCollapsed && (
                            <span className="ml-auto shrink-0 flex h-4.5 min-w-4.5 px-1 items-center justify-center rounded-full bg-red-500 text-[9px] font-black text-white shadow-3xs animate-pulse">
                              {classBounces.length}
                            </span>
                          )}
                        </div>
                      </Link>
                    )}
                  </div>
                );
              });
            })()}
          </div>



          {/* Section 3: Admin / Super Admin Access Controls */}
          {(isSuperAdmin || isAdmin || isSpecialAdmin || isGroupAdmin || isOwner) && !isInsideClass && (
            <div className="space-y-1">
              {!visuallyCollapsed && (
                <>
                  <div className="my-2 border-t border-slate-100/80" />
                  <div
                    onClick={() => toggleSectionCollapse("Access Controls")}
                    className="flex items-center justify-between px-3 pt-1 pb-1 cursor-pointer select-none group/sec hover:bg-slate-100/50 rounded-lg transition-colors"
                    title="Click to expand/collapse section"
                  >
                    <span className="text-[10px] font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                    <ChevronDown
                      className={`w-3 h-3 text-slate-700 transition-transform duration-200 ${
                        collapsedSections["Access Controls"] ? "-rotate-90" : "rotate-0"
                      }`}
                    />
                    Access Controls
                  </span>
                </div>
              </>
            )}
              {(!collapsedSections["Access Controls"] || visuallyCollapsed) && (
                <>
                  {(isSuperAdmin ||
                    isAdmin ||
                    isSpecialAdmin ||
                    isGroupAdmin ||
                    isOwner) && (
                    (() => {
                      const teachersHref = activeCampusId ? `${campusPrefix}/teachers` : "/teachers";
                      const isTeachersActive = location.pathname === teachersHref || location.pathname.startsWith(teachersHref + "/");
                      return (
                        <Link
                          to={teachersHref}
                          onClick={onClose}
                          className="relative block group select-none"
                        >
                          <div
                            className={`
                              flex items-center gap-2.5 py-2 px-2.5 rounded-xl transition-all duration-150 ease-in-out
                              ${
                                isTeachersActive
                                  ? "bg-blue-50/80 text-[#1865F2] font-bold border border-blue-100/80"
                                  : "text-slate-700 font-semibold hover:bg-slate-100/70 hover:text-slate-900 border border-transparent"
                              }
                              ${visuallyCollapsed ? "lg:justify-center lg:px-0 lg:w-10 lg:h-10 lg:mx-auto" : ""}
                            `}
                          >
                            <GraduationCap
                              className={`w-5 h-5 shrink-0 transition-colors ${
                                isTeachersActive ? "text-[#1865F2]" : "text-slate-500 group-hover:text-slate-800"
                              }`}
                            />
                            {!visuallyCollapsed && (
                              <span className="text-[13px] truncate">Teachers</span>
                            )}
                          </div>
                        </Link>
                      );
                    })()
                  )}

                  {(isSuperAdmin || isSpecialAdmin || isOwner || isGroupAdmin || isSubDirector) && (() => {
                    const adminHref = activeCampusId ? `${campusPrefix}/super-admin` : "/super-admin";
                    const isAdminActive = location.pathname === "/super-admin" || location.pathname.startsWith("/super-admin/") || location.pathname === adminHref || location.pathname.startsWith(adminHref + "/");
                    const adminLabel = isSuperAdmin || isSpecialAdmin ? "Super Admin" : "Admin Accounts";
                    return (
                      <Link
                        to={adminHref}
                        onClick={onClose}
                        className="relative block group select-none"
                      >
                        <div
                          className={`
                            flex items-center gap-2.5 py-2 px-2.5 rounded-xl transition-all duration-150 ease-in-out
                            ${
                              isAdminActive
                                ? "bg-blue-50/80 text-[#1865F2] font-bold border border-blue-100/80"
                                : "text-slate-700 font-semibold hover:bg-slate-100/70 hover:text-slate-900 border border-transparent"
                            }
                            ${visuallyCollapsed ? "lg:justify-center lg:px-0 lg:w-10 lg:h-10 lg:mx-auto" : ""}
                          `}
                        >
                          <Shield
                            className={`w-5 h-5 shrink-0 transition-colors ${
                              isAdminActive ? "text-[#1865F2]" : "text-slate-500 group-hover:text-slate-800"
                            }`}
                          />
                          <span
                            className={`text-xs leading-none ${
                              visuallyCollapsed ? "lg:hidden" : "block"
                            } font-medium`}
                          >
                            {adminLabel}
                          </span>
                        </div>
                      </Link>
                    );
                  })()}
                </>
              )}
            </div>
          )}
        </nav>

        {/* User Role section above the Sign Out button */}
        {user && !visuallyCollapsed && (
          <div className="px-4.5 py-2.5 border-t border-slate-100 relative z-10 flex items-center justify-start select-none">
            <span className="text-[9.5px] font-black text-slate-400 uppercase tracking-widest">
              Role:{" "}
              <span className="text-[#1865F2]">
                {user.role === "super_admin"
                  ? "Super Admin"
                  : user.role === "special_admin"
                    ? "Super Admin"
                    : user.role === "director" || user.role === "group_admin"
                      ? "Director"
                      : user.role === "admin" || user.role === "sub_director"
                        ? "Sub Director"
                        : user.role === "teacher"
                          ? "Teacher"
                          : user.role === "parent"
                            ? "Parent"
                            : user.role}
              </span>
            </span>
          </div>
        )}

        {/* Exit Campus button */}
        {activeCampusId && hasMultipleCampuses && (
          <div className="p-2 relative z-10 border-t border-slate-100 space-y-1">
            <button
              onClick={() => {
                sessionStorage.removeItem("activeCampusId");
                sessionStorage.removeItem("activeCampusName");
                sessionStorage.removeItem("activeCampusNameSlug");
                sessionStorage.removeItem("activeCampId");
                sessionStorage.removeItem("activeBeltId");
                onClose();
                navigate("/campus");
              }}
              className={`
                w-full flex items-center gap-2.5 py-2 px-2.5 rounded-xl text-red-650 font-extrabold bg-red-50/80 hover:bg-red-100/80 border border-red-100/60 transition-all duration-200 group cursor-pointer
                ${visuallyCollapsed ? "lg:justify-center lg:px-0 lg:w-11 lg:h-11 lg:mx-auto" : ""}
              `}
              title="Exit Campus"
            >
              <ArrowLeft className="w-[21px] h-[21px] shrink-0 transition-transform duration-205 group-hover:-translate-x-0.5 stroke-[2.5px] text-red-650" />
              <span
                className={`text-[13px] leading-none transition-all ${visuallyCollapsed ? "lg:hidden" : "block"}`}
              >
                Exit Campus
              </span>
            </button>
          </div>
        )}

        {/* Flat minimal footer with Sign Out button & collapse toggle side by side */}
        <div className={`p-2 relative z-10 border-t border-slate-100 flex gap-1.5 ${visuallyCollapsed ? "flex-col items-center" : "items-center justify-between"}`}>
          <button
            onClick={() => {
              onClose();
              logout();
            }}
            className={`
              flex items-center gap-2.5 py-2 px-2.5 rounded-xl text-slate-650 hover:bg-red-50 hover:text-red-650 transition-all duration-200 group cursor-pointer
              ${visuallyCollapsed ? "lg:justify-center lg:px-0 lg:w-11 lg:h-11 lg:mx-auto" : "flex-1"}
            `}
            title="Sign Out"
          >
            <LogOut className="w-[18px] h-[18px] shrink-0 transition-transform duration-200 group-hover:scale-105 stroke-2 text-slate-600 group-hover:text-red-500" />
            <span
              className={`text-[13px] font-medium leading-none transition-all ${visuallyCollapsed ? "lg:hidden" : "block"}`}
            >
              Sign Out
            </span>
          </button>

          {!isDrawerOnly && (
            <button
              onClick={onToggleCollapse}
              className={`
                hidden lg:flex items-center justify-center p-2 rounded-xl text-slate-650 hover:bg-slate-50/50 hover:text-[#1865F2] transition-all duration-200 group cursor-pointer
                ${visuallyCollapsed ? "lg:w-11 lg:h-11 lg:mx-auto" : ""}
              `}
              title={visuallyCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
            >
              {visuallyCollapsed ? (
                <ChevronRight className="w-[21px] h-[21px] shrink-0 stroke-2 text-slate-600 group-hover:text-[#1865F2] transition-transform duration-205 group-hover:scale-105" />
              ) : (
                <ChevronLeft className="w-[21px] h-[21px] shrink-0 stroke-2 text-slate-600 group-hover:text-[#1865F2] transition-transform duration-205 group-hover:scale-105" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* Coming Soon Feature Modal */}
      <ComingSoonModal
        isOpen={Boolean(comingSoonFeature)}
        onClose={() => setComingSoonFeature(null)}
        feature={comingSoonFeature}
      />
    </>
  );
}
