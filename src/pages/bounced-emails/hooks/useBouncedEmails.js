import { useState, useEffect, useMemo } from 'react';
import { useSearchParams, useParams, useNavigate } from 'react-router-dom';
import { useDataStore } from '../../../store/useDataStore';
import { useAuthStore } from '../../../store/useAuthStore';

let globalLastBouncedEmailsFetched = { activeTab: null, campusId: null, campId: null, date: null, timestamp: 0 };

export function useBouncedEmails() {
  const {
    camps,
    beltClasses,
    parents,
    campuses,
    students,
    fetchCamps,
    fetchBeltClasses,
    fetchCampuses,
    fetchParents,
    updateParent,
    bouncedEmails: rawBouncedEmails,
    fetchBouncedEmails,
    isLoading,
  } = useDataStore();
  const bouncedEmails = useMemo(() => Array.isArray(rawBouncedEmails) ? rawBouncedEmails : [], [rawBouncedEmails]);

  const { user: currentUser } = useAuthStore();
  const [searchParams] = useSearchParams();
  const { tab, campusId } = useParams();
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
  const [selectedLog, setSelectedLog] = useState(null);
  const [editedEmail, setEditedEmail] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const [updateError, setUpdateError] = useState('');
  const [isFixMode, setIsFixMode] = useState(false);
  const [bouncedLoading, setBouncedLoading] = useState(true);
  const navigate = useNavigate();
  const [campSubTab, setCampSubTab] = useState('daily');
  const activeTab = tab === 'partnership' ? 'partnership' : (tab === 'belt' ? 'belt' : campSubTab);
  const programType = activeTab === 'partnership' ? 'partnership' : (activeTab === 'belt' ? 'belt' : 'camp');

  useEffect(() => {
    if (!tab || (tab !== 'daily' && tab !== 'weekly' && tab !== 'belt' && tab !== 'partnership')) {
      const search = window.location.search;
      navigate(`/bounced-emails/daily${search}`, { replace: true });
    } else if (tab === 'daily' || tab === 'weekly') {
      /* eslint-disable react-hooks/set-state-in-effect */
      setCampSubTab(tab);
      /* eslint-enable react-hooks/set-state-in-effect */
    }
  }, [tab, navigate]);

  const isContextClass = !!(searchParams.get('camp_id') || searchParams.get('campId'));
  const isContextCampus = !!activeCampusIdFromUrl;
  const isTeacher = currentUser?.role === 'teacher';

  useEffect(() => {
    const qCampusId = activeCampusIdFromUrl || (currentUser?.role === 'super_admin' ? '' : (sessionStorage.getItem('activeCampusId') || ''));
    const qClassId = searchParams.get('camp_id') || searchParams.get('campId');
    setTimeout(() => {
      setSelectedCampusId(qCampusId);
      setSelectedClassId(qClassId || '');
    }, 0);
  }, [searchParams, activeCampusIdFromUrl, currentUser?.role]);

  useEffect(() => {
    if (currentUser) {
      fetchCamps();
      fetchBeltClasses();
      fetchCampuses();
      fetchParents();
    }
  }, [fetchCamps, fetchBeltClasses, fetchCampuses, fetchParents, currentUser]);

  useEffect(() => {
    if (!tab) return;
    const now = Date.now();
    if (
      globalLastBouncedEmailsFetched.activeTab === activeTab &&
      globalLastBouncedEmailsFetched.campusId === selectedCampusId &&
      globalLastBouncedEmailsFetched.campId === selectedCampId &&
      globalLastBouncedEmailsFetched.fromDate === fromDate &&
      globalLastBouncedEmailsFetched.toDate === toDate &&
      now - globalLastBouncedEmailsFetched.timestamp < 1000
    ) {
      /* eslint-disable react-hooks/set-state-in-effect */
      setBouncedLoading(false);
      /* eslint-enable react-hooks/set-state-in-effect */
      return;
    }
    globalLastBouncedEmailsFetched = { activeTab, campusId: selectedCampusId, campId: selectedCampId, fromDate, toDate, programType, timestamp: now };
    Promise.resolve().then(() => setBouncedLoading(true));
    fetchBouncedEmails(activeTab, {
      campus_ids: selectedCampusId || undefined,
      from_date: fromDate || undefined,
      to_date: toDate || undefined,
      type: programType,
    }).finally(() => {
      setBouncedLoading(false);
    });
  }, [fetchBouncedEmails, activeTab, selectedCampusId, selectedCampId, fromDate, toDate, tab, programType]);

  const refetch = () => {
    setBouncedLoading(true);
    fetchBouncedEmails(activeTab, {
      campus_ids: selectedCampusId || undefined,
      from_date: fromDate || undefined,
      to_date: toDate || undefined,
      type: programType,
    }).finally(() => {
      setBouncedLoading(false);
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
    const listToFilter = activeTab === 'belt' ? (beltClasses || []) : camps;
    return listToFilter.filter((c) => {
      if (currentUser?.role === 'teacher') {
        const teacherIds = c.teacher_ids || c.teacherIds || [];
        const assigned = String(c.teacher_id || c.teacherId) === String(currentUser.id) ||
                         teacherIds.map(String).includes(String(currentUser.id));
        if (!assigned) return false;
      }

      const campusIdStr = String(c.campusId || c.campus_id || '');
      if (selectedCampusId) {
        return campusIdStr === String(selectedCampusId);
      }
      const allowedCampusIds = allowedCampuses.map((camp) => String(camp.campus_id || camp.id));
      return allowedCampusIds.includes(campusIdStr);
    });
  }, [camps, beltClasses, activeTab, currentUser, selectedCampusId, allowedCampuses]);

  const resolvedLogs = useMemo(() => {
    const allClasses = [...camps, ...(beltClasses || [])];
    const grouped = {};
    bouncedEmails.forEach((log) => {
      const logCampusIdObj = log.campus_id || log.campusId || '';
      const matchingClass = allClasses.find((c) =>
          String(c.name || c.camp_name || '').toLowerCase() === String(log.camp_name || log.camp_name || '').toLowerCase() &&
          (!logCampusIdObj || String(c.campusId || c.campus_id) === String(logCampusIdObj))
      );
      const campId = log.camp_id || log.camp_id || matchingClass?.id || matchingClass?.camp_id || '';
      const classObj = allClasses.find((c) => String(c.id || c.camp_id) === String(campId));
      const logCampusId = log.campus_id || log.campusId || (classObj ? (classObj.campusId || classObj.campus_id) : null);
      
      if (selectedCampusId && logCampusId && String(logCampusId) !== String(selectedCampusId)) {
        return; // Skip logs that don't belong to the selected campus
      }
      
      if (selectedCampId && String(campId) !== String(selectedCampId)) {
        return; // Skip logs that don't belong to the selected camp
      }

      const key = `${log.parent_id}_${campId}_${log.report_date}_${log.bounced_email}`;
      if (!grouped[key]) {
        grouped[key] = { ...log, all_student_names: [] };
      }
      if (log.student_names && !grouped[key].all_student_names.includes(log.student_names)) {
        grouped[key].all_student_names.push(log.student_names);
      }
    });

    return Object.values(grouped).map((groupedLog) => {
      const log = { ...groupedLog };
      const combinedNames = log.all_student_names.join(', ');
      delete log.all_student_names;
      
      log.student_names = combinedNames || null;
      
      const logCampusIdObj = log.campus_id || log.campusId || '';
      const matchingClass = allClasses.find((c) =>
          String(c.name || c.camp_name || '').toLowerCase() === String(log.camp_name || log.camp_name || '').toLowerCase() &&
          (!logCampusIdObj || String(c.campusId || c.campus_id) === String(logCampusIdObj))
      );
      const campId = log.camp_id || log.camp_id || matchingClass?.id || matchingClass?.camp_id || '';
      const parentObj = parents.find((p) => String(p.id || p.parent_id) === String(log.parent_id));
      const classObj = allClasses.find((c) => String(c.id || c.camp_id) === String(campId));
      const campusObj = classObj
        ? campuses.find((camp) => String(camp.campus_id || camp.id) === String(classObj.campusId || classObj.campus_id))
        : null;

      let resolvedType = log.bounced_email_type;
      if (!resolvedType || resolvedType === 'Primary' || resolvedType === 'Secondary') {
        const bouncedEmailsList = String(log.bounced_email || '').split(',').map(s => s.trim().toLowerCase());
        const resolvedTypesList = [];
        if (parentObj) {
          bouncedEmailsList.forEach(bEmail => {
            if (parentObj.email && String(parentObj.email).trim().toLowerCase() === bEmail) {
              resolvedTypesList.push("Primary Parent Email");
            } else if (parentObj.parentWorkEmail && String(parentObj.parentWorkEmail).trim().toLowerCase() === bEmail) {
              resolvedTypesList.push("Primary Parent Work Email");
            } else if (parentObj.parentEmail2 && String(parentObj.parentEmail2).trim().toLowerCase() === bEmail) {
              resolvedTypesList.push("Secondary Parent Email");
            } else if (parentObj.parentWorkEmail2 && String(parentObj.parentWorkEmail2).trim().toLowerCase() === bEmail) {
              resolvedTypesList.push("Secondary Parent Work Email");
            }
          });
        }
        if (resolvedTypesList.length > 0) {
          resolvedType = resolvedTypesList.join(', ');
        } else {
          resolvedType = "Primary Parent Email";
        }
      }

      return {
        ...log,
        parent_name: log.parent_name || (parentObj?.first_name ? `${parentObj.first_name} ${parentObj.last_name || ''}` : 'Unknown Parent'),
        camp_name: classObj?.name || log.camp_name || 'Unknown Camp',
        campus_name: campusObj?.name || log.campus_name || 'Unknown Campus',
        isSecondary: false,
        bounced_email_type: resolvedType,
      };
    });
  }, [bouncedEmails, parents, camps, beltClasses, campuses, selectedCampId, selectedCampusId]);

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
    selectedLog,
    setSelectedLog,
    editedEmail,
    setEditedEmail,
    isUpdating,
    setIsUpdating,
    updateError,
    setUpdateError,
    isFixMode,
    setIsFixMode,
    bouncedLoading,
    setBouncedLoading,
    navigate,
    activeTab,
    campSubTab,
    setCampSubTab,
    isContextClass,
    isContextCampus,
    isTeacher,
    allowedCampuses,
    filteredClasses,
    resolvedLogs,
    students,
    parents,
    camps,
    campuses,
    isLoading,
    updateParent,
    programType,
    refetch,
  };
}
