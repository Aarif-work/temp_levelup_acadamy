import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Calendar, Users, Send, CheckCircle, Link2, Eye, Smartphone, Monitor, RefreshCw, Download, Image as ImageIcon } from 'lucide-react';
import { Modal } from '../../../components/ui/Modal';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Textarea } from '../../../components/ui/Textarea';
import { useDataStore } from '../../../store/useDataStore';
import { useAuthStore } from '../../../store/useAuthStore';
import api from '../../../utils/api';

export default function ShareActivityModal({
  open,
  onClose,
  sharingActivity,
  allCampStudents = [],
  modalParents,
  triggerNotification,
  setAllClassStudents,
  isLoadingStudents,
  onSuccess,
  onSendInBackground,
  isSending = false,
}) {
  const { camps, parents, sendReportEmail } = useDataStore();
  const { user: currentUser } = useAuthStore();
  const navigate = useNavigate();

  const isStudentsLoading = isLoadingStudents !== undefined
    ? isLoadingStudents
    : (open && (!allCampStudents || allCampStudents.length === 0));

  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  const [showTestEmailModal, setShowTestEmailModal] = useState(false);
  const [testEmailAddress, setTestEmailAddress] = useState('');
  const [isSendingTestEmail, setIsSendingTestEmail] = useState(false);

  // Email Preview Modal States
  const [showEmailPreviewModal, setShowEmailPreviewModal] = useState(false);
  const [emailPreviewHtml, setEmailPreviewHtml] = useState('');
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [isDownloadingPng, setIsDownloadingPng] = useState(false);
  const [previewDeviceMode, setPreviewDeviceMode] = useState('desktop'); // 'desktop' or 'mobile'

  const [filterTab, setFilterTab] = useState('present');
  const [hasPendingAlerts, setHasPendingAlerts] = useState(Boolean(sharingActivity?.has_pending_alerts));
  const [pendingAlertsCount, setPendingAlertsCount] = useState(sharingActivity?.pending_alerts_count || 0);

  const targetClass = sharingActivity
    ? camps.find((c) => c.id === sharingActivity.campId)
    : null;

  const className = targetClass?.name || 'Camp';

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (open && isSending) {
      onClose();
    }
  }, [open, isSending, onClose]);

  useEffect(() => {
    if (open && sharingActivity) {
      setHasPendingAlerts(Boolean(sharingActivity.has_pending_alerts));
      setPendingAlertsCount(sharingActivity.pending_alerts_count || 0);
      const clsObj = camps.find((c) => String(c.id) === String(sharingActivity.campId));
      const classNameVal = clsObj?.name || 'Camp';
      const previewLink = `${window.location.origin}/teacher/camp-report/preview/${encodeURIComponent(classNameVal)}/${sharingActivity.date}?campId=${sharingActivity.campId}`;
      setEmailSubject(`LevelUp Academy Daily Report - ${classNameVal} (${formatDateToMdY(sharingActivity.date)})`);
      
      const updateBody = (desc) => {
        const activityDesc = desc
          ? `\nSummary of Activities:\n-----------------------------------------\n${desc}\n-----------------------------------------\n`
          : '';
        setEmailBody(`${activityDesc}Interactive Camp Report Link: ${previewLink}`);
      };

      updateBody(sharingActivity.description || '');

      if (sharingActivity.campId && sharingActivity.date) {
        api.get(`/teacher/camps/${sharingActivity.campId}/reports/${sharingActivity.date}`)
          .then((res) => {
            if (res.data?.what_we_learned) {
              updateBody(res.data.what_we_learned);
            }
          })
          .catch(() => {});
      }

      setCopiedLink(false);
      const hasUnmarked = allCampStudents.some(s => s.isPresent === undefined || s.isPresent === null);
      setFilterTab(hasUnmarked ? 'unmarked' : 'present');
    } else {
      setEmailSubject('');
      setEmailBody('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, allCampStudents.length, sharingActivity?.has_pending_alerts, sharingActivity?.pending_alerts_count]);

  if (!sharingActivity) return null;

  const classParents = (() => {
    if (modalParents && modalParents.length > 0) {
      return modalParents.filter(p => p.email && p.email.trim() !== '');
    }
    const classParentIds = [...new Set(allCampStudents.map((s) => String(s.parentId || '')).filter(Boolean))];
    const matched = parents.filter((p) => classParentIds.includes(String(p.id)));
    if (matched.length > 0) return matched;
    // Fallback from students
    const emailMap = new Map();
    allCampStudents.forEach(s => {
      const email = s.parentEmail || s.parent_email;
      if (email && email !== 'No Email' && !emailMap.has(email.toLowerCase())) {
        emailMap.set(email.toLowerCase(), {
          id: s.parentId || s.id,
          name: s.parentName || s.parent_name || 'Parent',
          email: email,
        });
      }
    });
    return Array.from(emailMap.values());
  })();

  const presentCount = allCampStudents.filter(s => s.isPresent === true).length;
  const absentCount = allCampStudents.filter(s => s.isPresent === false).length;
  const unmarkedCount = allCampStudents.filter(s => s.isPresent === undefined || s.isPresent === null).length;

  const sharedLink = `${window.location.origin}/teacher/camp-report/preview/${encodeURIComponent(className)}/${sharingActivity.date}?campId=${sharingActivity.campId}&preview=true`;
  const hasUnmarked = unmarkedCount > 0;

  const handleToggleAttendance = async (studentId, isPresent) => {
    const student = allCampStudents.find(s => s.id === studentId);
    if (!student) return;

    // Optimistically update parent state
    setAllClassStudents(prev => prev.map(s => {
      if (s.id === studentId) {
        return { ...s, isPresent };
      }
      return s;
    }));

    try {
      const isTeacher = currentUser?.role === 'teacher';
      const checkinTime = student.checkinTime || new Date().toISOString();
      let checkedBy = currentUser?.id ? String(currentUser.id) : null;
      
      if (!isTeacher) {
        // If we don't have a valid UUID for checked_by, try to fetch one from /admin-users to avoid DB constraint failure
        if (!checkedBy || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(checkedBy)) {
          try {
            const adminRes = await api.get('/admin-users');
            if (adminRes.data && adminRes.data.length > 0) {
              checkedBy = String(adminRes.data[0].admin_id);
            }
          } catch (err) {
            console.warn("Failed to fetch admin users for checked_by fallback in modal", err);
          }
        }
      }

      const cleanDateStr = sharingActivity.date ? String(sharingActivity.date).split('T')[0] : '';

      if (isTeacher) {
        const payload = {
          student_id: String(studentId),
          camp_id: String(sharingActivity.campId),
          attendance_date: cleanDateStr,
          is_present: isPresent,
        };
        await api.post('/teacher/attendance', payload);
      } else {
        if (student.attendanceId) {
          const payload = {
            is_present: isPresent,
            checkin_time: checkinTime,
            checked_by: checkedBy,
          };
          await api.put(`/attendance/${student.attendanceId}`, payload);
        } else {
          const payload = {
            student_id: String(studentId),
            camp_id: String(sharingActivity.campId),
            attendance_date: cleanDateStr,
            is_present: isPresent,
            checkin_time: checkinTime,
            checked_by: checkedBy,
          };
          const res = await api.post('/attendance', payload);
          if (res.data?.attendance_id) {
            setAllClassStudents(prev => prev.map(s => {
              if (s.id === studentId) {
                return { ...s, attendanceId: res.data.attendance_id };
              }
              return s;
            }));
          }
        }
      }
    } catch (err) {
      console.error("Failed to update attendance:", err);
      console.error("Attendance error detail:", err?.response?.data?.detail || err?.response?.data || "No detail");
      // Revert parent state on error
      const originalIsPresent = student.isPresent;
      setAllClassStudents(prev => prev.map(s => {
        if (s.id === studentId) {
          return { ...s, isPresent: originalIsPresent };
        }
        return s;
      }));
    }
  };

  const handleSetAllAttendance = async (isPresent) => {
    const originalStudents = [...allCampStudents];
    
    // Optimistically update all students
    setAllClassStudents(prev => prev.map(s => ({ ...s, isPresent })));

    try {
      const isTeacher = currentUser?.role === 'teacher';
      const checkedByFallback = async () => {
        let checkedBy = currentUser?.id ? String(currentUser.id) : null;
        if (!isTeacher && (!checkedBy || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(checkedBy))) {
          try {
            const adminRes = await api.get('/admin-users');
            if (adminRes.data && adminRes.data.length > 0) {
              return String(adminRes.data[0].admin_id);
            }
          } catch (err) {
            console.warn("Failed to fetch admin users fallback in bulk attendance", err);
          }
        }
        return checkedBy;
      };

      const checkedBy = await checkedByFallback();
      const cleanDateStr = sharingActivity.date ? String(sharingActivity.date).split('T')[0] : '';

      const promises = allCampStudents.map(async (student) => {
        const checkinTime = student.checkinTime || new Date().toISOString();
        if (isTeacher) {
          const payload = {
            student_id: String(student.id),
            camp_id: String(sharingActivity.campId),
            attendance_date: cleanDateStr,
            is_present: isPresent,
          };
          return api.post('/teacher/attendance', payload);
        } else {
          if (student.attendanceId) {
            const payload = {
              is_present: isPresent,
              checkin_time: checkinTime,
              checked_by: checkedBy,
            };
            return api.put(`/attendance/${student.attendanceId}`, payload);
          } else {
            const payload = {
              student_id: String(student.id),
              camp_id: String(sharingActivity.campId),
              attendance_date: cleanDateStr,
              is_present: isPresent,
              checkin_time: checkinTime,
              checked_by: checkedBy,
            };
            const res = await api.post('/attendance', payload);
            if (res.data?.attendance_id) {
              return { studentId: student.id, attendanceId: res.data.attendance_id };
            }
          }
        }
        return null;
      });

      const results = await Promise.all(promises);
      
      results.forEach(res => {
        if (res && res.attendanceId) {
          setAllClassStudents(prev => prev.map(s => {
            if (s.id === res.studentId) {
              return { ...s, attendanceId: res.attendanceId };
            }
            return s;
          }));
        }
      });
    } catch (err) {
      console.error("Failed to update bulk attendance:", err);
      setAllClassStudents(originalStudents);
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(sharedLink);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleSendEmails = async () => {
    if (isSending || isSendingEmail) return;
    if (onSendInBackground) {
      onSendInBackground({
        activity: sharingActivity,
        subject: emailSubject,
        body: emailBody,
        studentsCount: allCampStudents.length,
      });
      onClose();
      return;
    }

    setIsSendingEmail(true);
    try {
      await sendReportEmail(sharingActivity.campId, sharingActivity.date, {
        subject: emailSubject,
        body: emailBody,
      });
      if (triggerNotification) {
        triggerNotification('Emails queued successfully to parents!', 'success');
      }
      if (onSuccess) {
        onSuccess();
      }
      onClose();
    } catch (err) {
      const errMsg = err.response?.data?.detail || err.message || 'Failed to send emails';
      if (triggerNotification) {
        triggerNotification(errMsg, 'error');
      } else {
        alert(errMsg);
      }
    } finally {
      setIsSendingEmail(false);
    }
  };

  const handleOpenEmailPreview = async () => {
    setShowEmailPreviewModal(true);
    setIsLoadingPreview(true);
    try {
      const cleanDateStr = sharingActivity.date ? String(sharingActivity.date).split('T')[0] : '';
      const res = await api.post('/teacher/preview-report-email', {
        camp_id: String(sharingActivity.campId),
        attendance_date: cleanDateStr,
        subject: emailSubject,
        body_content: emailBody,
      });
      if (res.data?.html_content) {
        setEmailPreviewHtml(res.data.html_content);
      }
    } catch (err) {
      console.error("Failed to load email preview:", err);
      // Fallback: build an iframe display with the text content
      const fallbackHtml = `
        <div style="font-family: sans-serif; padding: 20px; line-height: 1.6; color: #1e293b;">
          <h2 style="color: #1865F2;">${emailSubject}</h2>
          <div style="white-space: pre-wrap; margin-top: 20px;">${emailBody}</div>
        </div>
      `;
      setEmailPreviewHtml(fallbackHtml);
    } finally {
      setIsLoadingPreview(false);
    }
  };

  const handleSendTestEmail = async (e) => {
    e.preventDefault();
    if (!testEmailAddress) return;
    setIsSendingTestEmail(true);
    try {
      await api.post(`/reports/camp/${sharingActivity.campId}/test-email`, {
        report_date: sharingActivity.date,
        recipient_email: testEmailAddress,
        subject: emailSubject,
        body: emailBody,
      });
      triggerNotification('Test email sent successfully!');
      setShowTestEmailModal(false);
      setTestEmailAddress('');
    } catch (err) {
      alert(err.response?.data?.detail || err.message || 'Failed to send test email');
    } finally {
      setIsSendingTestEmail(false);
    }
  };

  if (isSendingEmail) {
    return (
      <Modal open={true} closable={false} onClose={() => {}} size="sm" title="Sending Daily Report">
        <div className="flex flex-col items-center justify-center py-6 space-y-4">
          <div className="relative flex items-center justify-center">
            <div className="w-14 h-14 border-4 border-blue-100 border-t-[#1865F2] rounded-full animate-spin" />
            <div className="absolute inset-0 flex items-center justify-center">
              <Mail className="w-5 h-5 text-[#1865F2] animate-pulse" />
            </div>
          </div>
          <div className="text-center space-y-1">
            <h3 className="text-base font-black text-slate-800">Sending emails to parents...</h3>
            {allCampStudents.length > 0 && (
              <p className="text-xs font-bold text-[#1865F2]">
                Delivering to {allCampStudents.length} student {allCampStudents.length === 1 ? 'family' : 'families'}
              </p>
            )}
          </div>
          <p className="text-xs font-medium text-slate-500 text-center px-4 leading-relaxed">
            Please wait while each parent email is personalized and delivered. This window will automatically close as soon as all parents receive their report.
          </p>
        </div>
      </Modal>
    );
  }

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-4 select-none">
            <span className="text-[17px] sm:text-lg font-bold text-slate-900">Publish Daily Report</span>
            <div className="flex flex-wrap items-center gap-2 bg-[#1865F2]/8 border border-[#1865F2]/15 px-3.5 py-1.5 rounded-xl text-slate-800 shrink-0">
              <span className="text-xs font-black tracking-tight">{className}</span>
              <span className="w-1.5 h-1.5 rounded-full bg-[#1865F2]/20" />
              <div className="flex items-center gap-1 text-[11px] font-extrabold text-slate-700">
                <Calendar className="w-3.5 h-3.5 text-[#1865F2]/75 mr-0.5 shrink-0" />
                <span>{formatDateToMdY(sharingActivity.date)}</span>
              </div>
              <span className="w-1.5 h-1.5 rounded-full bg-[#1865F2]/20" />
              <div className="flex items-center gap-1 text-[11px] font-extrabold text-slate-700">
                <Users className="w-3.5 h-3.5 text-[#1865F2]/75 mr-0.5 shrink-0" />
                <span>{isStudentsLoading ? 'Loading...' : `${allCampStudents.length} Students`}</span>
              </div>
            </div>
          </div>
        }
        size="full"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch h-full min-h-[480px]">
          {/* Left Side: Report & Recipient Summary (5 Columns) */}
          <div className="lg:col-span-5 flex flex-col gap-4 overflow-y-auto pr-1">
            {hasPendingAlerts && (
              <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-[10.5px] font-medium text-amber-950 flex items-center justify-between gap-3 shadow-2xs shrink-0">
                <div className="flex items-center gap-2 font-bold text-amber-900">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-600 shrink-0" />
                  <span>Unresolved student alert for this date ({pendingAlertsCount || 1}).</span>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const isTeacher = currentUser?.role === 'teacher';
                      if (isTeacher) {
                        await api.post(`/teacher/camps/${sharingActivity.campId}/alerts/dismiss?date=${sharingActivity.date}`);
                      } else {
                        await api.post(`/admin/transfer-alerts/dismiss-by-camp-date?camp_id=${sharingActivity.campId}&alert_date=${sharingActivity.date}`);
                      }
                      setHasPendingAlerts(false);
                      setPendingAlertsCount(0);
                      if (triggerNotification) {
                        triggerNotification('Alert marked as resolved / done!', 'success');
                      }
                    } catch (err) {
                      console.error('Failed to dismiss alert:', err);
                    }
                  }}
                  className="text-[9.5px] font-black text-white bg-amber-600 hover:bg-amber-700 px-2.5 py-1 rounded-lg transition-all cursor-pointer shrink-0 shadow-xs"
                >
                  Resolve Alert
                </button>
              </div>
            )}

            {hasUnmarked && (
              <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-[10.5px] font-bold text-[#855B1A] flex items-center justify-between gap-3 shadow-2xs shrink-0">
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0 animate-pulse" />
                  <span>Some students are unmarked in attendance.</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    const campusId = targetClass?.campusId || targetClass?.campus_id || sessionStorage.getItem('activeCampusId');
                    const campId = sharingActivity?.campId || sessionStorage.getItem('activeCampId');
                    const targetUrl = (campusId && campId)
                      ? `/teacher/attendance/campus/${campusId}/camp/${campId}`
                      : campId
                      ? `/teacher/attendance?campId=${campId}`
                      : '/teacher/attendance';
                    navigate(targetUrl);
                  }}
                  className="text-[9.5px] font-black text-amber-900 bg-amber-100 hover:bg-amber-200 px-2.5 py-1 rounded-lg border border-amber-250 transition-all cursor-pointer shrink-0"
                >
                  Edit
                </button>
              </div>
            )}

            {/* Recipients list */}
            <div className="flex-1 min-h-[160px] bg-slate-50 border border-slate-100 rounded-2xl p-4 flex flex-col overflow-hidden">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-2.5">
                Recipients ({isStudentsLoading ? '...' : `${classParents.length} Parent Accounts`})
              </span>

              <div className="flex items-center gap-2 mb-3 bg-white border border-slate-150/60 p-2 rounded-xl text-[10px] font-bold shadow-3xs shrink-0 justify-between">
                <span className="text-slate-400 font-extrabold uppercase tracking-wider text-[9px] mr-1">Attendance:</span>
                {isStudentsLoading ? (
                  <div className="flex items-center gap-1.5 animate-pulse">
                    <div className="h-6 w-20 bg-slate-200/80 rounded-lg" />
                    <div className="h-6 w-20 bg-slate-200/80 rounded-lg" />
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleSetAllAttendance(true)}
                      className="bg-emerald-50 hover:bg-emerald-100 text-emerald-600 px-2.5 py-1 rounded-lg border border-emerald-200 hover:border-emerald-300 transition-all cursor-pointer active:scale-95 text-[9.5px] font-black"
                      title="Mark All as Present"
                    >
                      All Present ({presentCount})
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSetAllAttendance(false)}
                      className="bg-red-50 hover:bg-red-100 text-red-600 px-2.5 py-1 rounded-lg border border-red-200 hover:border-red-300 transition-all cursor-pointer active:scale-95 text-[9.5px] font-black"
                      title="Mark All as Absent"
                    >
                      All Absent ({absentCount})
                    </button>
                    {unmarkedCount > 0 && (
                      <span className="bg-amber-50 text-amber-700 px-2 py-1 rounded-lg border border-amber-150 text-[9.5px] font-black animate-pulse">
                        Unmarked: {unmarkedCount}
                      </span>
                    )}
                  </div>
                )}
              </div>
              
              {/* Filter Tabs */}
              <div className="flex gap-1.5 p-1 bg-white border border-slate-150/60 rounded-xl mb-3 shrink-0">
                {isStudentsLoading ? (
                  <>
                    <div className="flex-1 h-7 bg-slate-150/70 rounded-lg animate-pulse" />
                    <div className="flex-1 h-7 bg-slate-150/70 rounded-lg animate-pulse" />
                    <div className="flex-1 h-7 bg-slate-150/70 rounded-lg animate-pulse" />
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setFilterTab('unmarked')}
                      className={`flex-1 py-1.5 rounded-lg text-[10.5px] font-black transition-all cursor-pointer text-center ${
                        filterTab === 'unmarked'
                          ? 'bg-amber-500 text-white shadow-2xs'
                          : 'bg-white text-slate-500 hover:text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      Unmarked ({unmarkedCount})
                    </button>
                    <button
                      type="button"
                      onClick={() => setFilterTab('present')}
                      className={`flex-1 py-1.5 rounded-lg text-[10.5px] font-black transition-all cursor-pointer text-center ${
                        filterTab === 'present'
                          ? 'bg-emerald-500 text-white shadow-2xs'
                          : 'bg-white text-slate-500 hover:text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      Present ({presentCount})
                    </button>
                    <button
                      type="button"
                      onClick={() => setFilterTab('absent')}
                      className={`flex-1 py-1.5 rounded-lg text-[10.5px] font-black transition-all cursor-pointer text-center ${
                        filterTab === 'absent'
                          ? 'bg-red-500 text-white shadow-2xs'
                          : 'bg-white text-slate-500 hover:text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      Absent ({absentCount})
                    </button>
                  </>
                )}
              </div>

              <div className="flex-1 overflow-y-auto space-y-1.5 max-h-[200px] lg:max-h-[350px] xl:max-h-[450px] pr-1">
                {isStudentsLoading ? (
                  <div className="space-y-2">
                    {[1, 2, 3, 4].map((idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between p-2.5 bg-white border border-slate-150/60 rounded-xl shadow-2xs gap-3 animate-pulse"
                      >
                        <div className="flex flex-col gap-2 min-w-0 flex-1">
                          <div
                            className="h-3.5 bg-slate-200 rounded-md"
                            style={{ width: `${Math.min(100, 35 + (idx * 15))}%`, maxWidth: '160px' }}
                          />
                          <div
                            className="h-2.5 bg-slate-100 rounded-md"
                            style={{ width: `${Math.min(100, 50 + (idx * 10))}%`, maxWidth: '210px' }}
                          />
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0 select-none">
                          <div className="h-6 w-14 bg-slate-200/80 rounded-lg" />
                          <div className="h-6 w-14 bg-slate-100 rounded-lg" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (() => {
                  const filteredStudents = allCampStudents.filter((student) => {
                    if (filterTab === 'present') return student.isPresent === true;
                    if (filterTab === 'absent') return student.isPresent === false;
                    if (filterTab === 'unmarked') return student.isPresent === undefined || student.isPresent === null;
                    return true;
                  });

                  if (filteredStudents.length === 0) {
                    return (
                      <div className="py-8 text-center text-xs text-slate-400 font-medium">
                        No students in this tab
                      </div>
                    );
                  }

                  return filteredStudents.map((student) => {
                    const parent =
                      modalParents?.find(p => String(p.id || p.parent_id) === String(student.parentId)) ||
                      parents.find(p => String(p.id || p.parent_id) === String(student.parentId));
                    const parentEmail =
                      student.parentEmail ||
                      student.parent_email ||
                      parent?.email ||
                      parent?.parent_email ||
                      parent?.parentEmail ||
                      'No Email';
                    const isPresent = student.isPresent === true;
                    const isAbsent = student.isPresent === false;
                    
                    return (
                      <div
                        key={student.id}
                        className="flex items-center justify-between p-2.5 bg-white border border-slate-150/50 rounded-xl hover:border-slate-200 transition-colors shadow-2xs gap-3"
                      >
                        <div className="flex flex-col min-w-0">
                          <span className="text-xs font-semibold text-slate-700 truncate">
                            {student.name}
                          </span>
                          <span className="text-[10px] font-medium text-slate-450 truncate mt-0.5">
                            {parentEmail}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0 select-none">
                          <button
                            type="button"
                            onClick={() => handleToggleAttendance(student.id, true)}
                            className={`px-2.5 py-1 rounded-lg text-[9.5px] font-black border transition-all cursor-pointer ${
                              isPresent
                                ? 'bg-emerald-500 border-emerald-500 text-white shadow-2xs'
                                : 'bg-white border-slate-200 text-slate-500 hover:border-emerald-300 hover:text-emerald-600'
                            }`}
                          >
                            Present
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleAttendance(student.id, false)}
                            className={`px-2.5 py-1 rounded-lg text-[9.5px] font-black border transition-all cursor-pointer ${
                              isAbsent
                                ? 'bg-red-500 border-red-500 text-white shadow-2xs'
                                : 'bg-white border-slate-200 text-slate-500 hover:border-red-300 hover:text-red-600'
                            }`}
                          >
                            Absent
                          </button>
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            </div>

            {/* Publish Actions card */}
            <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 shrink-0 space-y-3.5">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
                Quick Actions
              </span>
              <div className="grid grid-cols-3 gap-2">
                <Button
                  onClick={handleCopyLink}
                  variant="ghost"
                  icon={copiedLink ? CheckCircle : Link2}
                  className={`text-xs border border-slate-200 hover:bg-slate-100 h-10 rounded-xl font-bold gap-1.5 flex items-center justify-center shrink-0 cursor-pointer ${copiedLink ? 'text-emerald-600 border-emerald-200 bg-emerald-50/20' : 'text-slate-655'}`}
                >
                  {copiedLink ? 'Copied!' : 'Copy Link'}
                </Button>
                <Button
                  onClick={handleOpenEmailPreview}
                  variant="ghost"
                  icon={Eye}
                  className="text-xs border border-blue-200 bg-blue-50/50 hover:bg-blue-100/70 h-10 rounded-xl font-bold text-blue-700 gap-1.5 flex items-center justify-center shrink-0 cursor-pointer shadow-sm"
                >
                  Preview Mail
                </Button>
                <Button
                  onClick={() => setShowTestEmailModal(true)}
                  variant="ghost"
                  icon={Mail}
                  className="text-xs border border-slate-200 hover:bg-slate-100 h-10 rounded-xl font-bold text-slate-655 gap-1.5 flex items-center justify-center shrink-0 cursor-pointer"
                >
                  Test Email
                </Button>
              </div>
            </div>
          </div>

          {/* Right Side: Subject & Body Editor (7 Columns) */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            <div className="flex-1 bg-slate-50 border border-slate-100 rounded-2xl p-5 flex flex-col gap-4 shadow-[inset_0_1px_2px_rgba(0,0,0,0.01)] min-h-[300px]">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block shrink-0">
                Email Content Editor
              </span>
              <Input
                label="Subject"
                value={emailSubject}
                onChange={(e) => setEmailSubject(e.target.value)}
                required
                disabled
                className="shrink-0"
              />
              <div className="flex-1 flex flex-col min-h-0">
                <Textarea
                  label="Body Message"
                  value={emailBody}
                  onChange={(e) => setEmailBody(e.target.value)}
                  required
                  rows={10}
                  disabled
                  className="flex-1"
                />
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 shrink-0">
              <Button
                type="button"
                variant="ghost"
                className="px-5 hover:bg-slate-100 transition-colors"
                onClick={onClose}
              >
                Cancel
              </Button>
              <Button
                onClick={handleSendEmails}
                loading={isSending || isSendingEmail}
                icon={isSending || isSendingEmail ? null : Send}
                variant="accent"
                className="px-8"
                disabled={isSending || isSendingEmail || !emailSubject.trim() || !emailBody.trim() || hasUnmarked || allCampStudents.length === 0 || hasPendingAlerts}
                title={
                  isSending
                    ? "Report is currently sending in the background"
                    : hasPendingAlerts
                    ? "Please resolve unresolved student alerts for this date before publishing"
                    : allCampStudents.length === 0
                    ? "No students in this camp to receive the report"
                    : ""
                }
              >
                {isSending || isSendingEmail ? 'Sending...' : 'Publish & Send Mail'}
              </Button>
            </div>
          </div>
        </div>
      </Modal>

      {/* Test Email Modal */}
      <Modal
        open={showTestEmailModal}
        onClose={() => setShowTestEmailModal(false)}
        title="Send Test Email"
        size="sm"
      >
        <form onSubmit={handleSendTestEmail} className="space-y-4 p-1">
          <p className="text-xs text-gray-500 font-semibold leading-relaxed">
            Enter the recipient email address below to send a sample/test of
            this activities report.
          </p>
          <div className="space-y-1.5">
            <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider">
              Recipient Email
            </label>
            <input
              type="email"
              placeholder="e.g. parent@example.com"
              value={testEmailAddress}
              onChange={(e) => setTestEmailAddress(e.target.value)}
              className="w-full px-3.5 py-2 border border-slate-200 focus:border-[#1865F2]/45 focus:outline-none transition-all text-xs text-slate-750 rounded-xl placeholder-gray-450 h-9 font-semibold"
              required
            />
          </div>
          <div className="flex gap-3 pt-3 border-t border-slate-100">
            <Button
              type="button"
              variant="ghost"
              className="flex-1 text-xs"
              onClick={() => {
                setShowTestEmailModal(false);
                setTestEmailAddress('');
              }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="accent"
              loading={isSendingTestEmail}
              className="flex-1 text-xs"
              disabled={!testEmailAddress}
            >
              Send Test
            </Button>
          </div>
        </form>
      </Modal>

      {/* Email Preview Modal */}
      <Modal
        open={showEmailPreviewModal}
        onClose={() => setShowEmailPreviewModal(false)}
        title="Email Design Preview"
        subtitle={`Live HTML preview of the outgoing Daily Report email for ${className}`}
        size="2xl"
        headerRight={
          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => setPreviewDeviceMode('desktop')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                previewDeviceMode === 'desktop'
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              <span>Desktop</span>
            </button>
            <button
              type="button"
              onClick={() => setPreviewDeviceMode('mobile')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                previewDeviceMode === 'mobile'
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Mobile</span>
            </button>
          </div>
        }
      >
        <div className="flex flex-col items-center bg-slate-100/70 p-4 sm:p-6 rounded-2xl min-h-[500px]">
          {isLoadingPreview ? (
            <div className="flex flex-col items-center justify-center h-80 space-y-3">
              <div className="w-10 h-10 border-4 border-slate-200 border-t-blue-600 rounded-full animate-spin"></div>
              <p className="text-xs font-bold text-slate-500">Generating live email preview...</p>
            </div>
          ) : (
            <div
              className={`w-full transition-all duration-300 flex justify-center ${
                previewDeviceMode === 'mobile' ? 'max-w-[400px]' : 'max-w-[680px]'
              }`}
            >
              <div className="w-full bg-white rounded-2xl shadow-xl border border-slate-200/80 overflow-hidden">
                {/* Simulated Email Client Top Bar */}
                <div className="bg-slate-50 border-b border-slate-200 px-4 py-3 text-xs space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span className="font-semibold text-slate-700">From: <span className="font-normal text-slate-600">LevelUp Academy &lt;support@levelUpschool.com&gt;</span></span>
                    <span className="text-[10px] bg-emerald-50 text-emerald-700 font-bold px-2 py-0.5 rounded-md border border-emerald-200">Sample Preview</span>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    <span className="font-semibold text-slate-700">To: <span className="font-normal text-slate-600">Sarah &lt;parent.sample@example.com&gt;</span></span>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    <span className="font-semibold text-slate-700">Subject: <span className="font-bold text-slate-900">{emailSubject}</span></span>
                  </div>
                </div>

                {/* Email HTML Container */}
                <iframe
                  title="Daily Report Email Preview"
                  srcDoc={emailPreviewHtml}
                  className="w-full h-[540px] border-none bg-white"
                  sandbox="allow-same-origin allow-popups"
                />
              </div>
            </div>
          )}

          <div className="w-full flex items-center justify-between mt-4 pt-3 border-t border-slate-200/60 text-xs">
            <Button
              type="button"
              variant="ghost"
              icon={RefreshCw}
              onClick={handleOpenEmailPreview}
              loading={isLoadingPreview}
              className="text-xs text-slate-600 hover:bg-slate-200/60"
            >
              Refresh Preview
            </Button>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                loading={isDownloadingPng}
                onClick={async () => {
                  if (!emailPreviewHtml) return;
                  setIsDownloadingPng(true);
                  try {
                    const html2canvas = (await import('html2canvas')).default;
                    
                    // Create an off-screen container with the email HTML
                    const container = document.createElement('div');
                    container.style.position = 'fixed';
                    container.style.left = '-9999px';
                    container.style.top = '0';
                    container.style.width = '640px';
                    container.style.backgroundColor = '#ffffff';
                    container.innerHTML = emailPreviewHtml;
                    document.body.appendChild(container);

                    // Wait slightly for any web fonts / inline images to initialize
                    await new Promise((r) => setTimeout(r, 200));

                    const canvas = await html2canvas(container, {
                      scale: 2,
                      useCORS: true,
                      allowTaint: true,
                      backgroundColor: '#ffffff',
                      windowWidth: 640,
                    });

                    document.body.removeChild(container);

                    const dataUrl = canvas.toDataURL('image/png');
                    const link = document.createElement('a');
                    link.download = `${(emailSubject || 'Daily_Camp_Report_Email').replace(/[^a-zA-Z0-9_-]/g, '_')}.png`;
                    link.href = dataUrl;
                    link.click();
                  } catch (err) {
                    console.error('Failed to export PNG:', err);
                    alert('Could not export PNG. Please try Download PDF instead.');
                  } finally {
                    setIsDownloadingPng(false);
                  }
                }}
                icon={ImageIcon}
                className="text-xs text-indigo-600 border-indigo-200 hover:bg-indigo-50 font-medium"
              >
                Download PNG
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  if (!emailPreviewHtml) return;
                  const printWindow = window.open('', '_blank');
                  if (!printWindow) {
                    alert('Please allow popups to download/print PDF.');
                    return;
                  }
                  printWindow.document.write(`
                    <!DOCTYPE html>
                    <html>
                      <head>
                        <title>${emailSubject || 'Daily Camp Report Email'}</title>
                        <style>
                          @page {
                            size: auto;
                            margin: 12mm;
                          }
                          body {
                            margin: 0;
                            padding: 0;
                            -webkit-print-color-adjust: exact;
                            print-color-adjust: exact;
                          }
                        </style>
                      </head>
                      <body>
                        ${emailPreviewHtml}
                        <script>
                          window.onload = function() {
                            setTimeout(function() {
                              window.print();
                              window.close();
                            }, 500);
                          };
                        </script>
                      </body>
                    </html>
                  `);
                  printWindow.document.close();
                }}
                icon={Download}
                className="text-xs text-blue-600 border-blue-200 hover:bg-blue-50 font-medium"
              >
                Download PDF
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => window.open(sharedLink, '_blank')}
                icon={Eye}
                className="text-xs text-slate-600 hover:bg-slate-200/60"
              >
                View Web Report
              </Button>
              <Button
                type="button"
                variant="accent"
                onClick={() => setShowEmailPreviewModal(false)}
                className="text-xs px-5"
              >
                Done
              </Button>
            </div>
          </div>
        </div>
      </Modal>
    </>
  );
}

// Helpers
const formatDateToMdY = (dateStr) => {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    const [y, m, d] = parts;
    return `${m}-${d}-${y}`;
  }
  return dateStr;
};
