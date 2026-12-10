import { useState, useEffect, useMemo, useRef } from 'react';
import { useSearchParams, useParams, useNavigate } from 'react-router-dom';
import { useDataStore } from '../../../store/useDataStore';
import { useAuthStore } from '../../../store/useAuthStore';

export function useAccessLogs() {
  const {
    accessLogs,
    fetchAccessLogs,
    camps,
    parents,
    campuses,
    students,
    fetchCamps,
    fetchCampuses,
    isLoading,
  } = useDataStore();

  const { user: currentUser } = useAuthStore();
  const [searchParams] = useSearchParams();
  const { tab, campusName, campusId } = useParams();
  const activeCampusIdFromUrl = campusId || searchParams.get('campus_id') || searchParams.get('campusId');

  const [selectedCampusId, setSelectedCampusId] = useState(() => {
    const qCampusId = activeCampusIdFromUrl;
    if (qCampusId && qCampusId !== "undefined" && qCampusId !== "null") return qCampusId;
    const isSuper = currentUser?.role === 'super_admin';
    const stored = sessionStorage.getItem('activeCampusId');
    return isSuper ? '' : (stored && stored !== "undefined" && stored !== "null" ? stored : '');
  });
  const [selectedCampId, setSelectedClassId] = useState(() => {
    const qClassId = searchParams.get('camp_id') || searchParams.get('campId');
    if (qClassId && qClassId !== "undefined" && qClassId !== "null") return qClassId;
    return '';
  });
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [logsLoading, setLogsLoading] = useState(true);
  const [hasFetched, setHasFetched] = useState(false);
  const activeFetchIdRef = useRef(0);
  const navigate = useNavigate();
  const [campSubTab, setCampSubTab] = useState('daily');
  const activeTab = tab === 'partnership' ? 'partnership' : (tab === 'belt' ? 'belt' : campSubTab);
  const programType = activeTab === 'partnership' ? 'partnership' : (activeTab === 'belt' ? 'belt' : 'camp');

  useEffect(() => {
    if (!tab || (tab !== 'daily' && tab !== 'weekly' && tab !== 'belt' && tab !== 'partnership')) {
      const search = window.location.search;
      const prefix = campusName && campusId ? `/${campusName}/${campusId}` : '';
      navigate(`${prefix}/access-logs/daily${search}`, { replace: true });
    } else if (tab === 'daily' || tab === 'weekly') {
      /* eslint-disable react-hooks/set-state-in-effect */
      setCampSubTab(tab);
      /* eslint-enable react-hooks/set-state-in-effect */
    }
  }, [tab, campusName, campusId, navigate]);

  const isContextClass = !!(searchParams.get('camp_id') || searchParams.get('campId'));
  const isContextCampus = !!activeCampusIdFromUrl;

  useEffect(() => {
    const qCampusId = activeCampusIdFromUrl || (currentUser?.role === 'super_admin' ? '' : (sessionStorage.getItem('activeCampusId') || ''));
    const qClassId = searchParams.get('camp_id') || searchParams.get('campId');
    /* eslint-disable react-hooks/set-state-in-effect */
    setSelectedCampusId(qCampusId);
    setSelectedClassId(qClassId || '');
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [searchParams, activeCampusIdFromUrl, currentUser?.role]);

  const {
    fetchParents,
    fetchStudents
  } = useDataStore();

  useEffect(() => {
    if (currentUser) {
      fetchCamps();
      fetchCampuses();
      fetchParents();
      fetchStudents();
    }
  }, [fetchCamps, fetchCampuses, fetchParents, fetchStudents, currentUser]);

  useEffect(() => {
    if (!tab) return;
    const fetchId = ++activeFetchIdRef.current;
    /* eslint-disable react-hooks/set-state-in-effect */
    setLogsLoading(true);
    setHasFetched(false);
    /* eslint-enable react-hooks/set-state-in-effect */
    fetchAccessLogs(activeTab, {
      campus_ids: selectedCampusId || undefined,
      camp_id: selectedCampId || undefined,
      from_date: fromDate || undefined,
      to_date: toDate || undefined,
      type: programType, // pass 'camp' or 'belt' to backend API
    }).finally(() => {
      if (fetchId === activeFetchIdRef.current) {
        setLogsLoading(false);
        setHasFetched(true);
      }
    });
  }, [fetchAccessLogs, activeTab, selectedCampusId, selectedCampId, fromDate, toDate, tab, programType]);

  const refetch = () => {
    const fetchId = ++activeFetchIdRef.current;
    setLogsLoading(true);
    setHasFetched(false);
    fetchAccessLogs(activeTab, {
      campus_ids: selectedCampusId || undefined,
      camp_id: selectedCampId || undefined,
      from_date: fromDate || undefined,
      to_date: toDate || undefined,
      type: programType,
    }).finally(() => {
      if (fetchId === activeFetchIdRef.current) {
        setLogsLoading(false);
        setHasFetched(true);
      }
    });
  };

  const allowedCampuses = useMemo(() => {
    return campuses.filter((camp) => {
      if (currentUser?.role === 'super_admin') return true;
      if (currentUser?.role === 'teacher') {
        const teacherClassCampuses = new Set(
          camps
            .filter(
              (c) =>
                String(c.teacherId) === String(currentUser.id) ||
                (c.teacherIds && c.teacherIds.map(String).includes(String(currentUser.id)))
            )
            .map((c) => String(c.campusId))
        );
        return teacherClassCampuses.has(String(camp.campus_id || camp.id));
      }
      const campusIds =
        currentUser?.campusIds ||
        currentUser?.campus_ids ||
        (currentUser?.campusId || currentUser?.campus_id
          ? [String(currentUser.campusId || currentUser.campus_id)]
          : []);
      return campusIds.includes(String(camp.campus_id || camp.id));
    });
  }, [campuses, currentUser, camps]);

  useEffect(() => {
    if (currentUser?.role === 'teacher' && allowedCampuses.length > 0) {
      const hasAccess = selectedCampusId && allowedCampuses.some(
        (c) => String(c.campus_id || c.id) === String(selectedCampusId)
      );
      if (!selectedCampusId || !hasAccess) {
        const targetId = String(allowedCampuses[0].campus_id || allowedCampuses[0].id);
        Promise.resolve().then(() => {
          setSelectedCampusId(targetId);
        });
        sessionStorage.setItem('activeCampusId', targetId);
      }
    }
  }, [currentUser, allowedCampuses, selectedCampusId]);

  const filteredClasses = useMemo(() => {
    return camps.filter((c) => {
      const campIdStr = String(c.id || c.camp_id || c.class_id || '');
      const isCurrentlySelected = selectedCampId && String(selectedCampId) === campIdStr;

      const endDateVal = c.endDate || c.end_date;
      if (endDateVal && !isCurrentlySelected) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const end = new Date(endDateVal);
        end.setHours(0, 0, 0, 0);
        const limit = new Date(end);
        limit.setDate(limit.getDate() + 2);
        if (today > limit) {
          return false;
        }
      }

      if (currentUser?.role === 'teacher') {
        const teacherIds = c.teacher_ids || c.teacherIds || [];
        const assigned = String(c.teacher_id || c.teacherId) === String(currentUser.id) ||
          teacherIds.map(String).includes(String(currentUser.id));
        if (!assigned) return false;
      }

      if (selectedCampusId) {
        const campusIdStr = String(c.campusId || c.campus_id || '');
        return campusIdStr === String(selectedCampusId);
      }
      const allowedCampusIds = allowedCampuses.map((camp) => String(camp.campus_id || camp.id));
      const campusIdStr = String(c.campusId || c.campus_id || '');
      return allowedCampusIds.includes(campusIdStr);
    });
  }, [camps, currentUser, selectedCampusId, selectedCampId, allowedCampuses]);

  const [statusFilter, setStatusFilter] = useState('email_opened');

  const tabFilteredLogs = useMemo(() => {
    return accessLogs.filter((log) => {
      // Guard against race condition: accessLogs is a shared store key.
      // A late-completing fetch for a different tab can overwrite it, so we
      // always filter by the report_type that was stamped on each log at fetch time.
      if (activeTab === 'belt') return log.report_type === 'belt';
      if (activeTab === 'partnership') return log.report_type === 'partnership';
      // Camp tabs (daily / weekly): exclude belt and partnership logs
      return log.report_type !== 'belt' && log.report_type !== 'partnership';
    });
  }, [accessLogs, activeTab]);

  const funnelStats = useMemo(() => {
    const total = tabFilteredLogs.length;
    const siteLoggedIn = tabFilteredLogs.filter(l => Boolean(l.is_opened || l.isOpened)).length;
    const buttonClicked = tabFilteredLogs.filter(l => Boolean(l.is_opened || l.isOpened || l.button_clicked_at || (l.button_click_count && l.button_click_count > 0))).length;
    const emailOpened = tabFilteredLogs.filter(l => Boolean(l.is_opened || l.isOpened || l.button_clicked_at || (l.button_click_count && l.button_click_count > 0) || l.email_opened_at || (l.email_open_count && l.email_open_count > 0))).length;
    const unopened = tabFilteredLogs.filter(l => !l.is_opened && !l.isOpened && !l.email_opened_at && !(l.email_open_count && l.email_open_count > 0) && !l.button_clicked_at && !(l.button_click_count && l.button_click_count > 0)).length;

    const emailOpenRate = total > 0 ? Math.round((emailOpened / total) * 100) : 0;
    const clickRate = total > 0 ? Math.round((buttonClicked / total) * 100) : 0;
    const loginRate = total > 0 ? Math.round((siteLoggedIn / total) * 100) : 0;

    return {
      total,
      emailOpened,
      buttonClicked,
      siteLoggedIn,
      unopened,
      emailOpenRate,
      clickRate,
      loginRate,
    };
  }, [tabFilteredLogs]);

  const resolvedLogs = useMemo(() => {
    return tabFilteredLogs
      .filter((log) => {
        const isOpened = Boolean(log.is_opened || log.isOpened);
        const isClicked = isOpened || Boolean(log.button_clicked_at || (log.button_click_count && log.button_click_count > 0));
        const isEmailOpened = isOpened || isClicked || Boolean(log.email_opened_at || (log.email_open_count && log.email_open_count > 0));

        if (statusFilter === 'all') return true;
        if (statusFilter === 'logged_in') return isOpened;
        if (statusFilter === 'clicked') return isClicked;
        if (statusFilter === 'email_opened') return isEmailOpened;
        if (statusFilter === 'unopened') return !isOpened && !isEmailOpened && !isClicked;
        if (statusFilter === 'opened') return isOpened || isEmailOpened || isClicked;
        return true;
      })
      .map((log) => {
        const campId = log.camp_id || log.camp_id;
        const parentObj = parents.find((p) => String(p.id || p.parent_id) === String(log.parent_id));
        const classObj = camps.find((c) => String(c.id || c.camp_id) === String(campId));
        const studentObj = students.find((s) => String(s.id || s.student_id) === String(log.student_id));
        const campusObj = classObj
          ? campuses.find((camp) => String(camp.campus_id || camp.id) === String(classObj.campusId || classObj.campus_id))
          : null;

        const parentStudents = students.filter((s) => String(s.parentId || s.parent_id) === String(log.parent_id));
        const resolvedStudentName = (log.student_name && log.student_name !== 'Unknown Student')
          ? log.student_name
          : (studentObj?.name || studentObj?.student_name || (parentStudents.length > 0 ? parentStudents.map((s) => s.name || `${s.first_name || ''} ${s.last_name || ''}`.trim()).filter(Boolean).join(', ') : 'Unknown Student'));

        const resolvedParentName = (log.parent_name && log.parent_name !== 'Unknown Parent')
          ? log.parent_name
          : (parentObj?.name || (parentObj?.first_name ? `${parentObj.first_name} ${parentObj.last_name || ''}`.trim() : (parentObj?.parent_name || 'Unknown Parent')));

        const resolvedParentEmail = log.parent_email || log.parentEmail || parentObj?.email || parentObj?.parent_email || '';

        return {
          ...log,
          student_name: resolvedStudentName,
          parent_name: resolvedParentName,
          parent_email: resolvedParentEmail,
          camp_name: classObj?.name || log.class_name || log.camp_name || 'Unknown Camp',
          campus_name: campusObj?.name || log.campus_name || 'Unknown Campus',
        };
      });
  }, [tabFilteredLogs, parents, camps, students, campuses, statusFilter]);

  return {
    currentUser,
    searchParams,
    selectedCampusId,
    setSelectedCampusId,
    selectedCampId,
    setSelectedClassId,
    fromDate,
    setFromDate,
    toDate,
    setToDate,
    logsLoading,
    hasFetched,
    navigate,
    activeTab,
    campSubTab,
    setCampSubTab,
    isContextClass,
    isContextCampus,
    allowedCampuses,
    filteredClasses,
    resolvedLogs,
    funnelStats,
    students,
    camps,
    campuses,
    isLoading,
    programType,
    statusFilter,
    setStatusFilter,
    refetch,
  };
}
