import { useState, useEffect, useCallback } from 'react';
import { useParams, useSearchParams, Navigate } from 'react-router-dom';
import { Search, Calendar, Trash2, User, BookOpen, AlertCircle, Phone, RotateCw, RotateCcw, ShieldCheck, KeyRound, UserCheck } from 'lucide-react';
import noDataIllustration from '../../assets/student-no-data.png';
import api from '../../utils/api';
import { useDataStore } from '../../store/useDataStore';
import { formatDateRange } from '../../utils/date';
import { campService } from '../../features/camp/services/campApi';
import { useAuthStore } from '../../store/useAuthStore';
import { ROLES } from '../../types';

export default function LoginLogs() {
  const { campusName, campusId } = useParams();
  const [searchParams] = useSearchParams();
  const activeCampusIdFromUrl = campusId || searchParams.get('campus_id') || searchParams.get('campusId');
  const isContextCampus = !!activeCampusIdFromUrl;
  const rawCampId = searchParams.get('camp_id') || searchParams.get('campId');
  const campId = (rawCampId && rawCampId !== 'undefined' && rawCampId !== 'null') ? rawCampId : '';
  const isContextClass = !!campId;

  const { user } = useAuthStore();


  const [logs, setLogs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [campSubTab, setCampSubTab] = useState('daily');
  const [reportType, setReportType] = useState('daily');
  const activeReportType = reportType === 'partnership' ? 'partnership' : (reportType === 'belt' ? 'belt' : campSubTab);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCampus, setSelectedCampus] = useState(() => {
    if (activeCampusIdFromUrl && activeCampusIdFromUrl !== "undefined" && activeCampusIdFromUrl !== "null") {
      return activeCampusIdFromUrl;
    }
    const stored = sessionStorage.getItem('activeCampusId');
    return stored && stored !== "undefined" && stored !== "null" ? stored : '';
  });
  const [selectedCamp, setSelectedCamp] = useState(campId);
  const [fetchedCampDetails, setFetchedCampDetails] = useState(null);

  const { camps, campuses, beltClasses, partnershipClasses, fetchCamps, fetchCampuses, fetchBeltClasses, fetchPartnershipClasses } = useDataStore();

  useEffect(() => {
    fetchCamps();
    fetchCampuses();
    fetchBeltClasses();
    if (fetchPartnershipClasses) fetchPartnershipClasses();
  }, [fetchCamps, fetchCampuses, fetchBeltClasses, fetchPartnershipClasses]);

  useEffect(() => {
    if (activeCampusIdFromUrl) {
      setTimeout(() => {
        setSelectedCampus(activeCampusIdFromUrl);
      }, 0);
    }
  }, [activeCampusIdFromUrl]);

  useEffect(() => {
    if (campId) {
      setTimeout(() => {
        setSelectedCamp(campId);
      }, 0);

      const isBeltClass = beltClasses && beltClasses.some(c => String(c.id || c.class_id) === String(campId));
      const isPartnerClass = partnershipClasses && partnershipClasses.some(c => String(c.id || c.class_id) === String(campId));
      if (isBeltClass) {
        setTimeout(() => setReportType('belt'), 0);
      } else if (isPartnerClass) {
        setTimeout(() => setReportType('partnership'), 0);
      } else {
        campService.getCamp(campId)
          .then((res) => {
            setFetchedCampDetails(res);
          })
          .catch(() => {
            // Silently catch to avoid console spam if it's a deleted camp or unhandled belt/partner class
          });
      }
    }
  }, [campId, beltClasses, partnershipClasses]);

  const formattedCampusName = campusName ? campusName.replace(/-/g, ' ').toUpperCase() : '';
  const contextName = (() => {
    let nameStr = formattedCampusName;
    if (campId) {
      const activeCamp = camps.find(c => String(c.id || c.camp_id || c.class_id) === String(campId)) || fetchedCampDetails;
      if (activeCamp && (activeCamp.name || activeCamp.camp_name)) {
        const cName = (activeCamp.name || activeCamp.camp_name).toUpperCase();
        const dateRange = formatDateRange(activeCamp.startDate || activeCamp.start_date, activeCamp.endDate || activeCamp.end_date);
        const dateSuffix = dateRange ? ` (${dateRange.toUpperCase()})` : "";
        nameStr = nameStr ? `${nameStr} / ${cName}${dateSuffix}` : `${cName}${dateSuffix}`;
      } else {
        const logWithCamp = logs.find(l => String(l.camp_id) === String(campId));
        if (logWithCamp && logWithCamp.camp_name) {
          nameStr = nameStr ? `${nameStr} / ${logWithCamp.camp_name.toUpperCase()}` : logWithCamp.camp_name.toUpperCase();
        }
      }
    }
    return nameStr;
  })();

  const fetchLogs = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const isBelt = activeReportType === 'belt';
      const isPartner = activeReportType === 'partnership';
      
      const endpoint = isBelt
        ? '/admin/audit-logs/belt-login-attempts'
        : isPartner
        ? '/admin/audit-logs/partner-login-attempts'
        : '/admin/audit-logs/login-attempts';

      const params = new URLSearchParams();
      // Camp daily & weekly passes campSubTab; belt and partner pass weekly
      params.append('report_type', isBelt || isPartner ? 'weekly' : activeReportType);

      if (selectedCampus) {
        params.append('campus_id', selectedCampus);
      }
      if (selectedCamp) {
        if (isBelt || isPartner) {
          params.append('class_id', selectedCamp);
        } else {
          params.append('camp_id', selectedCamp);
        }
      }

      const response = await api.get(`${endpoint}?${params.toString()}`).catch(() => ({ data: { logs: [] } }));

      // Group logs by parent, camp, and context
      const rawLogs = response.data.logs || [];
      const groupedLogs = [];
      const groupMap = new Map();
      let storeParents = useDataStore.getState().parents || [];
      let storeStudents = useDataStore.getState().students || [];
      
      if (storeParents.length === 0 && useDataStore.getState().fetchParents) {
        try {
          await useDataStore.getState().fetchParents();
          storeParents = useDataStore.getState().parents || [];
        } catch (e) {
          console.warn("Failed to fetch parents for audit log enrichment", e);
        }
      }
      if (storeStudents.length === 0 && useDataStore.getState().fetchStudents) {
        try {
          await useDataStore.getState().fetchStudents();
          storeStudents = useDataStore.getState().students || [];
        } catch (e) {
          console.warn("Failed to fetch students for audit log enrichment", e);
        }
      }

      const isWordMatch = (search, target) => {
        if (!search || !target) return false;
        const s = search.toLowerCase().trim();
        const t = target.toLowerCase().trim();
        if (!s || !t) return false;
        if (s === t || t.startsWith(s) || s.startsWith(t)) return true;
        try {
          const regex = new RegExp(`\\b${s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
          return regex.test(t);
        } catch {
          return t.includes(s);
        }
      };

      for (const log of rawLogs) {
        let enrichedParentName = log.parent_name && log.parent_name !== 'Unknown' && log.parent_name !== 'Unknown Parent' ? log.parent_name : null;
        let enrichedParentPhone = log.parent_phone || log.parentPhone || log.phone || null;
        
        // Support student_name, student_names, students array or student object from backend
        let enrichedStudentName = null;
        if (log.student_name && log.student_name !== 'Unknown Student' && log.student_name !== 'Unknown') {
          enrichedStudentName = log.student_name;
        } else if (log.student_names && log.student_names !== 'Unknown Student') {
          enrichedStudentName = Array.isArray(log.student_names) ? log.student_names.join(', ') : log.student_names;
        } else if (Array.isArray(log.students) && log.students.length > 0) {
          enrichedStudentName = log.students.map(s => s.name || `${s.first_name || ''} ${s.last_name || ''}`.trim()).filter(Boolean).join(', ');
        } else if (log.student && (log.student.name || log.student.first_name)) {
          enrichedStudentName = log.student.name || `${log.student.first_name || ''} ${log.student.last_name || ''}`.trim();
        }

        const enteredTerm = (log.username_entered || '').toLowerCase().trim();
        const parentNameTerm = (log.parent_name || '').toLowerCase().trim();
        const logParentId = String(log.parent_id || log.parentId || '');
        const logStudentId = String(log.student_id || log.studentId || '');
        const logCampId = String(log.camp_id || log.class_id || '');
        const attemptedPassword = (log.attempted_password || '').trim();

        // 1. Search storeParents for a matching parent record
        const matchedParent = storeParents.find((p) => {
          const pId = String(p.id || p.parent_id || '');
          const pEmail = (p.email || p.parent_email || '').toLowerCase().trim();
          const pName = (p.name || p.parent_name || `${p.first_name || ''} ${p.last_name || ''}`).toLowerCase().trim();
          const pUser = (p.username || '').toLowerCase().trim();

          // Priority 1: Exact Parent ID match
          if (logParentId && pId === logParentId) return true;

          // Priority 2: Exact Email match
          if (enteredTerm && pEmail && pEmail === enteredTerm) return true;

          // Priority 3: Exact Username / ID match
          if (enteredTerm && (pUser === enteredTerm || pId === enteredTerm)) return true;

          // Priority 4: Word boundary / prefix match on name
          if (enteredTerm && pName && isWordMatch(enteredTerm, pName)) return true;
          if (parentNameTerm && parentNameTerm !== 'unknown' && parentNameTerm !== 'unknown parent' && pName && isWordMatch(parentNameTerm, pName)) return true;

          return false;
        });

        if (matchedParent) {
          if (!enrichedParentName) {
            enrichedParentName = matchedParent.name || matchedParent.parent_name || `${matchedParent.first_name || ''} ${matchedParent.last_name || ''}`.trim() || log.username_entered;
          }
          if (!enrichedParentPhone) {
            enrichedParentPhone = matchedParent.phone || matchedParent.parent_phone || matchedParent.contact || matchedParent.mobile_phone || null;
          }
        }

        // 2. Search storeStudents for linked students only if student_name is not provided by backend
        if (!enrichedStudentName) {
          let matchedStudents = storeStudents.filter((s) => {
            const sId = String(s.id || s.student_id || '');
            const sParentId = String(s.parentId || s.parent_id || '');
            const sParentName = (s.parentName || s.parent_name || s.guardian_name || `${s.parent_first_name || ''} ${s.parent_last_name || ''}`).toLowerCase().trim();
            const sParentEmail = (s.parentEmail || s.parent_email || s.email || '').toLowerCase().trim();
            const sStudentName = (s.name || s.student_name || `${s.first_name || ''} ${s.last_name || ''}`).toLowerCase().trim();
            const matchedParentId = matchedParent ? String(matchedParent.id || matchedParent.parent_id || '') : '';

            // Priority 0: Exact Student ID match
            if (logStudentId && sId === logStudentId) return true;

            // Priority 1: Match by Parent ID
            if (logParentId && sParentId === logParentId) return true;
            if (matchedParentId && sParentId === matchedParentId) return true;

            // Priority 2: Match by Parent Email
            if (enteredTerm && sParentEmail && sParentEmail === enteredTerm) return true;

            // Priority 3: Match by Parent Name or Student Name
            if (enteredTerm && (isWordMatch(enteredTerm, sParentName) || isWordMatch(enteredTerm, sStudentName))) return true;
            if (parentNameTerm && parentNameTerm !== 'unknown' && parentNameTerm !== 'unknown parent' && isWordMatch(parentNameTerm, sParentName)) return true;

            return false;
          });

          // Priority 4: If still not matched, check if attempted password matches a student's first name (e.g. "Makayla2026" or "alan2016")
          if (matchedStudents.length === 0 && attemptedPassword) {
            const nameFromPassword = attemptedPassword.replace(/[0-9!@#$%^&*()_+=\-[\]{};':"\\|,.<>/?]/g, '').toLowerCase().trim();
            if (nameFromPassword.length >= 3) {
              const pwMatched = storeStudents.filter((s) => {
                const sName = (s.name || s.student_name || `${s.first_name || ''} ${s.last_name || ''}`).toLowerCase().trim();
                const sFirst = (s.first_name || s.firstName || sName.split(' ')[0] || '').toLowerCase().trim();
                if (logCampId) {
                  const sCampId = String(s.campId || s.camp_id || '');
                  const sCamps = Array.isArray(s.campIds) ? s.campIds.map(String) : Array.isArray(s.camps) ? s.camps.map(c => String(c.camp_id || c.id || c)) : [];
                  const sBelts = Array.isArray(s.beltIds) ? s.beltIds.map(String) : [];
                  const sPartners = Array.isArray(s.partnerClassIds) ? s.partnerClassIds.map(String) : [];
                  const inClass = sCampId === logCampId || sCamps.includes(logCampId) || sBelts.includes(logCampId) || sPartners.includes(logCampId);
                  if (!inClass) return false;
                }
                return sFirst === nameFromPassword || isWordMatch(nameFromPassword, sName);
              });
              if (pwMatched.length > 0) {
                matchedStudents = pwMatched;
              }
            }
          }

          // Filter by camp_id if available and matches student camp
          if (logCampId && matchedStudents.length > 1) {
            const campFiltered = matchedStudents.filter((s) => {
              const sCampId = String(s.campId || s.camp_id || '');
              const sCamps = Array.isArray(s.campIds) ? s.campIds.map(String) : Array.isArray(s.camps) ? s.camps.map(c => String(c.camp_id || c.id || c)) : [];
              const sBelts = Array.isArray(s.beltIds) ? s.beltIds.map(String) : [];
              const sPartners = Array.isArray(s.partnerClassIds) ? s.partnerClassIds.map(String) : [];
              return sCampId === logCampId || sCamps.includes(logCampId) || sBelts.includes(logCampId) || sPartners.includes(logCampId);
            });
            if (campFiltered.length > 0) {
              matchedStudents = campFiltered;
            }
          }

          if (matchedStudents.length > 0) {
            const names = matchedStudents
              .map((s) => s.name || s.student_name || `${s.first_name || ''} ${s.last_name || ''}`.trim())
              .filter(Boolean);
            if (names.length > 0) {
              enrichedStudentName = Array.from(new Set(names)).join(', ');
            }
            if (!enrichedParentPhone) {
              const studentWithPhone = matchedStudents.find((s) => s.parent_phone || s.parentPhone || s.phone || s.emergency_phone || s.parent_phone_2);
              if (studentWithPhone) {
                enrichedParentPhone = studentWithPhone.parent_phone || studentWithPhone.parentPhone || studentWithPhone.phone || studentWithPhone.emergency_phone || studentWithPhone.parent_phone_2;
              }
            }
            if (!enrichedParentName) {
              const studentWithParent = matchedStudents.find((s) => s.parent_name || s.parentName);
              if (studentWithParent) {
                enrichedParentName = studentWithParent.parent_name || studentWithParent.parentName;
              }
            }
          }
        }

        const key = `${log.parent_id || log.username_entered}-${log.camp_id}-${log.report_context}`;
        if (!groupMap.has(key)) {
          groupMap.set(key, {
            ...log,
            parent_name: enrichedParentName || log.parent_name || log.username_entered || 'Unknown',
            parent_phone: enrichedParentPhone,
            student_name: enrichedStudentName,
            attempted_passwords: [log.attempted_password || '(empty)'],
            attempt_count: 1,
            log_ids: [log.log_id],
          });
          groupedLogs.push(groupMap.get(key));
        } else {
          const group = groupMap.get(key);
          if (enrichedStudentName && (!group.student_name || group.student_name === 'Unknown Student')) {
            group.student_name = enrichedStudentName;
          }
          if (enrichedParentName && (!group.parent_name || group.parent_name === 'Unknown')) {
            group.parent_name = enrichedParentName;
          }
          if (enrichedParentPhone && !group.parent_phone) {
            group.parent_phone = enrichedParentPhone;
          }
          group.attempted_passwords.push(log.attempted_password || '(empty)');
          group.attempt_count += 1;
          group.log_ids.push(log.log_id);
        }
      }

      setLogs(groupedLogs);
    } catch (err) {
      console.error('Error fetching login logs:', err);
      setError(err.response?.data?.detail || 'Failed to fetch login logs. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [activeReportType, selectedCampus, selectedCamp]);

  const handleDeleteLog = async (logIds) => {
    if (!window.confirm('Are you sure you want to permanently delete this log(s)?')) return;
    try {
      // Handle both single string logId (old way) and array of log_ids (new grouped way)
      const idsToDelete = Array.isArray(logIds) ? logIds : [logIds];
      const isBelt = activeReportType === 'belt';
      const isPartner = activeReportType === 'partnership';
      const deleteEndpoint = isBelt
        ? '/admin/audit-logs/belt-login-attempts'
        : isPartner
        ? '/admin/audit-logs/partner-login-attempts'
        : '/admin/audit-logs/login-attempts';

      await Promise.all(idsToDelete.map(id => api.delete(`${deleteEndpoint}/${id}`).catch(() => api.delete(`/admin/audit-logs/login-attempts/${id}`))));
      setLogs((prev) => prev.filter((log) => !idsToDelete.includes(log.log_id) && (!log.log_ids || !log.log_ids.some(id => idsToDelete.includes(id)))));
    } catch (err) {
      console.error('Error deleting log:', err);
      alert('Failed to delete log.');
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchLogs();
  }, [fetchLogs]);

  const filteredLogs = logs.filter(log => {
    if (selectedCampus && String(log.campus_id) !== String(selectedCampus)) return false;
    if (selectedCamp && String(log.camp_id || log.class_id) !== String(selectedCamp)) return false;

    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      (log.username_entered && log.username_entered.toLowerCase().includes(query)) ||
      (log.parent_name && log.parent_name.toLowerCase().includes(query)) ||
      (log.failure_reason && log.failure_reason.toLowerCase().includes(query))
    );
  });

  const getReasonBadge = (reason) => {
    if (!reason) return <span className="inline-flex text-slate-500 text-[10px] font-black uppercase tracking-widest">UNKNOWN</span>;
    if (reason === 'USER_NOT_FOUND') return <span className="inline-flex items-center text-rose-600 text-[10px] font-black uppercase tracking-widest">NOT FOUND</span>;
    if (reason === 'INVALID_PASSWORD') return <span className="inline-flex items-center text-rose-600 text-[10px] font-black uppercase tracking-widest">WRONG PASSWORD</span>;
    if (reason === 'PASSWORD_CASE_MISMATCH') return <span className="inline-flex items-center text-amber-600 text-[10px] font-black uppercase tracking-widest">CASE MISMATCH</span>;
    return <span className="inline-flex text-slate-500 text-[10px] font-black uppercase tracking-widest">{reason}</span>;
  };

  const formatDate = (isoString) => {
    const d = new Date(isoString);
    return new Intl.DateTimeFormat('en-US', {
      month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true
    }).format(d);
  };

  const classLabel = activeReportType === 'belt' ? 'Belt Class' : activeReportType === 'partnership' ? 'School / Class' : 'Camp';

  const availableClasses = (() => {
    if (activeReportType === 'belt') {
      return (beltClasses || [])
        .filter(c => !selectedCampus || String(c.campusId || c.campus_id) === String(selectedCampus))
        .map(c => ({ id: String(c.id || c.class_id), name: c.name || c.class_name || `Belt Class ${c.id || c.class_id}` }));
    }
    if (activeReportType === 'partnership') {
      return (partnershipClasses || [])
        .filter(c => !selectedCampus || String(c.campusId || c.campus_id) === String(selectedCampus))
        .map(c => ({ id: String(c.id || c.class_id), name: c.name || c.class_name || `Partner Class ${c.id || c.class_id}` }));
    }
    return (camps || [])
      .filter(camp => !selectedCampus || String(camp.campusId || camp.campus_id) === String(selectedCampus))
      .filter(camp => {
        const status = (camp.status || '').toLowerCase();
        return status !== 'past' && status !== 'completed' && status !== 'ended';
      })
      .map(camp => ({ id: String(camp.camp_id || camp.id), name: camp.name || camp.camp_name || `Camp ${camp.camp_id || camp.id}` }));
  })();

  if (user?.role === ROLES.TEACHER) {
    const target = activeCampusIdFromUrl && campusName ? `/${campusName}/${activeCampusIdFromUrl}/dashboard` : "/dashboard";
    return <Navigate to={target} replace />;
  }

  return (
    <div className="flex flex-col h-[calc(100vh-76px)] lg:h-[calc(100vh-28px)] space-y-4 font-sans text-slate-800">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 shrink-0">
        <div>
          {contextName && (
            <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold tracking-wider uppercase text-[#1865F2] mb-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#1865F2]" />
              {contextName}
            </span>
          )}
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">
            Login Attempt Logs
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {campuses && campuses.length > 0 && !isContextCampus && (
            <select
              value={selectedCampus}
              onChange={(e) => { setSelectedCampus(e.target.value); setSelectedCamp(''); }}
              className="py-1.5 px-3 h-11 bg-white border border-[#1865F2]/15 hover:border-[#1865F2]/40 focus:ring-2 focus:ring-[#1865F2]/5 focus:outline-none transition-all text-xs text-slate-700 rounded-xl"
            >
              <option value="">All Campuses</option>
              {campuses.map(campus => (
                <option key={campus.campus_id || campus.id} value={campus.campus_id || campus.id}>
                  {campus.name || campus.campus_name || `Campus ${campus.campus_id || campus.id}`}
                </option>
              ))}
            </select>
          )}

          {!isContextClass && (
            <select
              value={selectedCamp}
              onChange={(e) => setSelectedCamp(e.target.value)}
              className="py-1.5 px-3 h-11 bg-white border border-[#1865F2]/15 hover:border-[#1865F2]/40 focus:ring-2 focus:ring-[#1865F2]/5 focus:outline-none transition-all text-xs text-slate-700 rounded-xl max-w-[200px] truncate"
            >
              <option value="">All {classLabel}s</option>
              {availableClasses.map(item => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          )}

          <div className="relative w-full sm:w-[280px]">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1865F2]/60" />
            <input
              type="text"
              placeholder="Search parent, username..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 h-11 bg-[#1865F2]/5 hover:bg-[#1865F2]/8 border border-[#1865F2]/15 focus:bg-white focus:border-[#1865F2]/40 focus:ring-2 focus:ring-[#1865F2]/5 focus:outline-none transition-all text-xs text-slate-700 rounded-xl placeholder-gray-400"
            />
          </div>
        </div>
      </div>

      {(!selectedCamp || (selectedCamp && !beltClasses?.some(c => String(c.id || c.class_id) === String(selectedCamp)))) && (
        <div className="flex flex-col shrink-0">
          <div className="border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-6">
              <button
                onClick={() => setReportType('camp')}
                className={`pb-3 text-xs font-bold tracking-wider uppercase border-b-2 transition-all ${
                  activeReportType === 'daily' || activeReportType === 'weekly'
                    ? 'border-[#1865F2] text-[#1865F2]'
                    : 'border-transparent text-slate-400 hover:text-slate-600'
                }`}
              >
                Camp Logs
              </button>

              {!selectedCamp && (
                <button
                  onClick={() => setReportType('belt')}
                  className={`pb-3 text-xs font-bold tracking-wider uppercase border-b-2 transition-all ${
                    activeReportType === 'belt'
                      ? 'border-[#1865F2] text-[#1865F2]'
                      : 'border-transparent text-slate-400 hover:text-slate-600'
                  }`}
                >
                  Belt Logs
                </button>
              )}

              {!selectedCamp && (
                <button
                  onClick={() => setReportType('partnership')}
                  className={`pb-3 text-xs font-bold tracking-wider uppercase border-b-2 transition-all ${
                    activeReportType === 'partnership'
                      ? 'border-[#1865F2] text-[#1865F2]'
                      : 'border-transparent text-slate-400 hover:text-slate-600'
                  }`}
                >
                  Partnership Logs
                </button>
              )}
            </div>

            {(activeReportType === 'daily' || activeReportType === 'weekly') && (
              <div className="pb-2 flex items-center gap-2">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest hidden sm:inline">Report View:</span>
                <div className="inline-flex p-0.5 bg-slate-100 rounded-lg border border-slate-200">
                  <button
                    onClick={() => {
                      setCampSubTab('daily');
                      setReportType('camp');
                    }}
                    className={`px-3 py-1 text-xs font-extrabold rounded-md transition-all cursor-pointer ${
                      activeReportType === 'daily'
                        ? 'bg-white text-[#1865F2] shadow-xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Daily
                  </button>
                  <button
                    onClick={() => {
                      setCampSubTab('weekly');
                      setReportType('camp');
                    }}
                    className={`px-3 py-1 text-xs font-extrabold rounded-md transition-all cursor-pointer ${
                      activeReportType === 'weekly'
                        ? 'bg-white text-[#1865F2] shadow-xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Weekly
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {filteredLogs.length === 0 && !isLoading && !error ? (
        <div className="bg-white rounded-3xl border border-slate-100/90 shadow-[0_4px_30px_-4px_rgba(0,0,0,0.03)] p-8 sm:p-12 md:p-16 flex flex-col items-center justify-center text-center relative overflow-hidden flex-1">
          {/* 3D Illustration */}
          <div className="relative mb-6 flex justify-center items-center">
            <img
              src={noDataIllustration}
              alt="No failed logins"
              className="w-72 sm:w-80 md:w-96 max-w-full h-auto object-contain select-none pointer-events-none"
              draggable="false"
            />
          </div>

          {/* Heading */}
          <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-2">
            {searchQuery ? "No matching logs found" : "No failed logins"}
          </h3>

          {/* Subtitle */}
          <p className="text-slate-500 text-sm sm:text-base max-w-lg mx-auto mb-8 leading-relaxed font-normal">
            {searchQuery
              ? `We couldn't find any login attempt records matching "${searchQuery}".`
              : `All parents have successfully unlocked their access links! There are no failed passcode attempts for ${activeReportType} reports.`}
          </p>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 mb-14">
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1865F2] hover:bg-blue-600 text-white font-semibold text-sm shadow-md shadow-blue-500/20 active:scale-[0.98] transition-all cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Clear Search</span>
              </button>
            )}
            <button
              type="button"
              onClick={fetchLogs}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm transition-all cursor-pointer active:scale-[0.98] ${
                searchQuery
                  ? 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  : 'bg-[#1865F2] hover:bg-blue-600 text-white shadow-md shadow-blue-500/20'
              }`}
            >
              <RotateCw className="w-4 h-4" />
              <span>Refresh Logs</span>
            </button>
          </div>

          {/* Bottom Quick-Guide / Feature Highlights */}
          <div className="w-full max-w-2xl pt-8 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-6 text-left">
            {/* Passcode Security */}
            <div className="flex items-center gap-3.5 p-3 rounded-2xl hover:bg-slate-50/70 transition-all cursor-default group">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50/90 text-emerald-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">Access Secure</div>
                <div className="text-xs text-slate-500 truncate">Protected by parent passcode</div>
              </div>
            </div>

            {/* Failed Verification */}
            <div className="flex items-center gap-3.5 p-3 rounded-2xl hover:bg-slate-50/70 transition-all cursor-default group">
              <div className="w-12 h-12 rounded-2xl bg-blue-50/90 text-[#1865F2] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <KeyRound className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 group-hover:text-[#1865F2] transition-colors">Attempt Tracker</div>
                <div className="text-xs text-slate-500 truncate">Logs wrong passcode entries</div>
              </div>
            </div>

            {/* Parent Assistance */}
            <div className="flex items-center gap-3.5 p-3 rounded-2xl hover:bg-slate-50/70 transition-all cursor-default group">
              <div className="w-12 h-12 rounded-2xl bg-purple-50/90 text-purple-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <UserCheck className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 group-hover:text-purple-600 transition-colors">Parent Support</div>
                <div className="text-xs text-slate-500 truncate">Quickly resolve lockout issues</div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden flex-1 flex flex-col min-h-0">
          {isLoading ? (
            <div className="p-6 space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex items-center justify-between py-3 border-b border-slate-50">
                  <div className="h-4 bg-slate-200/70 rounded-md w-1/4" />
                  <div className="h-4 bg-slate-150/70 rounded-md w-1/4" />
                  <div className="h-4 bg-slate-150/70 rounded-md w-1/5" />
                  <div className="h-4 bg-slate-200/70 rounded-md w-1/6" />
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-24 px-4 text-center">
              <div className="relative mb-6">
                <div className="absolute inset-0 bg-rose-500 blur-[24px] opacity-10 rounded-full" />
                <div className="relative w-20 h-20 bg-white border border-slate-200/80 rounded-3xl shadow-3xs flex items-center justify-center">
                  <AlertCircle className="w-9 h-9 text-rose-500" />
                </div>
              </div>
              <h3 className="text-lg font-black text-slate-800 mb-2 tracking-tight">Error Loading Logs</h3>
              <p className="text-xs font-bold text-slate-400 max-w-xs mx-auto leading-relaxed">{error}</p>
              <button
                onClick={fetchLogs}
                className="mt-6 px-6 py-2.5 bg-slate-900 text-white text-xs font-black uppercase tracking-wider rounded-xl hover:bg-slate-800 transition-colors"
              >
                Try Again
              </button>
            </div>
          ) : (
            <div className="flex-1 overflow-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-50/80 sticky top-0 z-10 backdrop-blur-md border-b border-slate-200">
                <tr>
                  <th className="px-6 py-3 text-[9px] font-extrabold text-slate-400 uppercase tracking-widest">Student & Parent</th>
                  <th className="px-6 py-3 text-[9px] font-extrabold text-slate-400 uppercase tracking-widest">Contact</th>
                  <th className="px-6 py-3 text-[9px] font-extrabold text-slate-400 uppercase tracking-widest">{classLabel}</th>
                  <th className="px-6 py-3 text-[9px] font-extrabold text-slate-400 uppercase tracking-widest">Dates</th>
                  <th className="px-6 py-3 text-[9px] font-extrabold text-slate-400 uppercase tracking-widest">Security</th>
                  <th className="px-6 py-3 text-[9px] font-extrabold text-slate-400 uppercase tracking-widest text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLogs.map((log) => (
                  <tr key={log.log_id} className="hover:bg-slate-50/50 transition-colors group border-b border-slate-100 last:border-0">
                    <td className="px-6 py-3 align-top w-[20%]">
                      <div className="flex items-start gap-4">
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-1.5">
                            <User className="w-3 h-3 text-slate-400" />
                            <span className="text-[11px] font-bold text-slate-800">
                              {log.student_name || 'Unknown Student'}
                            </span>
                          </div>

                          <span className="text-[10px] font-bold text-slate-500">
                            Parent: {log.parent_name || 'Unknown'}
                          </span>

                          {user?.role !== 'teacher' && (
                            <span className="text-[10px] font-medium text-slate-400">
                              {log.username_entered}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-3 align-top w-[15%]">
                      <div className="flex flex-col gap-1.5">
                        {log.parent_phone ? (
                          <div className="flex items-center gap-1.5">
                            <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                            <span className="text-[10px] font-medium text-slate-600">{log.parent_phone}</span>
                          </div>
                        ) : (
                          <span className="text-[10px] font-medium text-slate-400 italic">No Phone</span>
                        )}
                      </div>
                    </td>

                    <td className="px-6 py-3 align-top w-[20%]">
                      <div className="flex flex-col gap-1.5">
                        {log.camp_name || log.class_name ? (
                          <div className="flex items-center gap-1.5">
                            <BookOpen className="w-3 h-3 text-slate-400 shrink-0" />
                            <span className="text-[11px] font-bold text-slate-700">{log.camp_name || log.class_name}</span>
                          </div>
                        ) : (
                          <span className="text-[11px] font-medium text-slate-400 italic">No {classLabel}</span>
                        )}
                      </div>
                    </td>

                    <td className="px-6 py-3 align-top w-[20%]">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3 h-3 text-slate-400 shrink-0" />
                          <span className="text-[11px] font-bold text-slate-700">
                            {formatDate(log.attempted_at || log.created_at)}
                          </span>
                        </div>
                        {log.report_sent_at && (
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] font-medium text-slate-500 pl-4">
                              Sent: {formatDate(log.report_sent_at)}
                            </span>
                          </div>
                        )}
                      </div>
                    </td>

                    <td className="px-6 py-3 align-top w-[15%]">
                      <div className="flex flex-col gap-1">
                        <div>
                          {getReasonBadge(log.failure_reason)}
                          {log.attempt_count > 1 && (
                            <span className="ml-2 text-[10px] font-bold text-red-500 bg-red-50 px-1.5 py-0.5 rounded border border-red-100">
                              {log.attempt_count} Attempts
                            </span>
                          )}
                        </div>
                        <div className="flex flex-col gap-1 mt-1">
                          <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Typed Passwords:</span>
                          <div className="flex flex-col max-h-[60px] overflow-y-auto pr-1">
                            {log.attempted_passwords ? log.attempted_passwords.map((pw, idx) => (
                              <span key={idx} className="text-[10px] font-mono font-bold text-slate-700 truncate" title={pw}>
                                {idx + 1}. {pw}
                              </span>
                            )) : (
                              <span className="text-[10px] font-mono font-bold text-slate-700 truncate" title={log.attempted_password || '(empty)'}>
                                {log.attempted_password || '(empty)'}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-3 align-top w-[10%] text-right">
                      <button
                        onClick={() => handleDeleteLog(log.log_ids || log.log_id)}
                        className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                        title="Delete Log"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      )}
    </div>
  );
}
