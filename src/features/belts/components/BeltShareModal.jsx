import { useState, useEffect } from 'react';
import { Calendar, Users, CheckCircle, Link2, Eye, Send } from 'lucide-react';
import { Modal } from '../../../components/ui/Modal';
import { Button } from '../../../components/ui/Button';
import { useAuthStore } from '../../../store/useAuthStore';
import api from '../../../utils/api';
import { useParams } from 'react-router-dom';

export default function BeltShareModal({
  open,
  onClose,
  report,
  classId,
  className,
  onSuccess,
  triggerNotification
}) {
  const { campusId } = useParams();
  const currentUser = useAuthStore(state => state.user) || useAuthStore.getState().user;
  const isTeacher = currentUser?.role === 'teacher';
  
  const [students, setStudents] = useState([]);
  const [selectedStudentsList, setSelectedStudentsList] = useState([]);
  const [copiedLink, setCopiedLink] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [hasSent, setHasSent] = useState(false);
  const [isLoadingStudents, setIsLoadingStudents] = useState(false);

  const getDisplayDate = (dateString) => {
    if (!dateString) return '';
    const parts = dateString.split('T')[0].split('-');
    if (parts.length === 3) {
      return `${parts[1]}-${parts[2]}-${parts[0]}`;
    }
    return dateString;
  };

  useEffect(() => {
    if (open && report && classId && campusId) {
      const fetchStudents = async () => {
        try {
          let mapped = [];
          const reportDateStr = report.classDate || report.class_date || report.next_class_date || new Date().toISOString().split('T')[0];
          if (isTeacher) {
            const studentRes = await api.get(`/teacher/belt-classes/${classId}/students`, { params: { date: reportDateStr }, skipGlobalErrorLogging: true }).catch(() => ({ data: [] }));
            const studentData = Array.isArray(studentRes.data) ? studentRes.data : [];
            mapped = studentData.map(s => ({
              ...s,
              id: s.student_id,
              name: `${s.first_name || ''} ${s.last_name || ''}`.trim() || 'Unknown Student',
            }));
          } else {
            const response = await api.get('/belt-enrollments', { params: { class_id: classId, date: reportDateStr }, skipGlobalErrorLogging: true }).catch(() => ({ data: [] }));
            const enrollData = Array.isArray(response.data) ? response.data : [];
            const filteredEnrollData = enrollData.filter(e => String(e.class_id) === String(classId));
            const enrolledIds = new Set(filteredEnrollData.map(e => e.student_id));
            
            const campusRes = await api.get('/students/by-campuses', { params: { campus_ids: campusId, limit: 1000 }, skipGlobalErrorLogging: true }).catch(() => ({ data: [] }));
            const campusData = campusRes.data?.students || (Array.isArray(campusRes.data) ? campusRes.data : []);
            
            campusData.forEach(s => {
              if (enrolledIds.has(s.student_id)) {
                mapped.push({
                  ...s,
                  id: s.student_id,
                  name: `${s.first_name || ''} ${s.last_name || ''}`.trim() || 'Unknown Student',
                });
              }
            });
          }
          
          
          let attendanceMap = {};
          try {
            const attEndpoint = isTeacher ? `/teacher/belt-classes/${classId}/attendance` : `/belt-classes/${classId}/attendance`;
            const attRes = await api.get(attEndpoint, { params: { attendance_date: reportDateStr }, skipGlobalErrorLogging: true });
            if (attRes.data && Array.isArray(attRes.data)) {
               attRes.data.forEach(row => {
                  attendanceMap[String(row.student_id)] = row.is_present;
               });
            }
          } catch(err) {
             console.warn("Failed to fetch attendance:", err);
          }
          
          setStudents(mapped);
          
          const presentIds = mapped.filter(s => attendanceMap[String(s.id)] !== false).map(s => s.id);
          setSelectedStudentsList(presentIds);
        } catch (err) {
          console.error("Failed to fetch students:", err);
        } finally {
          setIsLoadingStudents(false);
        }
      };
      Promise.resolve().then(() => {
        setIsLoadingStudents(true);
        setCopiedLink(false);
        setHasSent(false);
      });
      fetchStudents();
    } else {
      Promise.resolve().then(() => {
        setStudents([]);
        setSelectedStudentsList([]);
        setHasSent(false);
      });
    }
  }, [open, report, classId, campusId, isTeacher]);

  if (!report) return null;

  const sharedLink = `${window.location.origin}/parent-portal/belt-classes/${classId}/weekly-reports/${report.id || report.weekly_report_id}`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(sharedLink);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-4 select-none">
          <span className="text-[17px] sm:text-lg font-bold text-slate-900">
            {hasSent || report.isSent === true || report.is_sent === true || report.is_sent === 1 ? 'Report Successfully Published' : 'Publish Belt Report'}
          </span>
          <div className="flex flex-wrap items-center gap-2 bg-[#1865F2]/8 border border-[#1865F2]/15 px-3.5 py-1.5 rounded-xl text-slate-800 shrink-0">
            <span className="text-xs font-black tracking-tight">{className || 'Belt Class'}</span>
            <span className="w-1.5 h-1.5 rounded-full bg-[#1865F2]/20" />
            <div className="flex items-center gap-1 text-[11px] font-extrabold text-slate-700">
              <Calendar className="w-3.5 h-3.5 text-[#1865F2]/75 mr-0.5 shrink-0" />
              <span>{getDisplayDate(report.classDate || report.class_date || report.next_class_date || new Date().toISOString().split('T')[0])}</span>
            </div>
            <span className="w-1.5 h-1.5 rounded-full bg-[#1865F2]/20" />
            <div className="flex items-center gap-1 text-[11px] font-extrabold text-slate-700">
              <Users className="w-3.5 h-3.5 text-[#1865F2]/75 mr-0.5 shrink-0" />
              <span>{isLoadingStudents ? 'Loading...' : `${students.length} Students`}</span>
            </div>
          </div>
        </div>
      }
      size="full"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch h-full min-h-[480px]">
        {/* Left Side: Report & Recipient Summary (5 Columns) */}
        <div className="lg:col-span-5 flex flex-col gap-4 overflow-y-auto pr-1">
          {/* Recipients list */}
          <div className="flex-1 min-h-[160px] bg-slate-50 border border-slate-100 rounded-2xl p-4 flex flex-col overflow-hidden">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-2.5">
              Recipients ({isLoadingStudents ? '...' : `${students.length} Parent Accounts`})
            </span>

            <div className="flex items-center gap-2 mb-3 bg-white border border-slate-150/60 p-2 rounded-xl text-[10px] font-bold shadow-3xs shrink-0 justify-between">
              <span className="text-slate-400 font-extrabold uppercase tracking-wider text-[9px] mr-1">Attendance:</span>
              {isLoadingStudents ? (
                <div className="flex items-center gap-1.5 animate-pulse">
                  <div className="h-6 w-20 bg-slate-200/80 rounded-lg" />
                  <div className="h-6 w-20 bg-slate-200/80 rounded-lg" />
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <span className="bg-emerald-50 text-emerald-600 px-2.5 py-1 rounded-lg border border-emerald-200 text-[9.5px] font-black">
                    Present ({selectedStudentsList.length})
                  </span>
                  <span className="bg-red-50 text-red-600 px-2.5 py-1 rounded-lg border border-red-200 text-[9.5px] font-black">
                    Absent ({students.length - selectedStudentsList.length})
                  </span>
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto space-y-1.5 max-h-[200px] lg:max-h-[350px] xl:max-h-[450px] pr-1">
              {isLoadingStudents ? (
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
                      </div>
                    </div>
                  ))}
                </div>
              ) : students.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400 font-medium">
                  No students in this class
                </div>
              ) : (
                students.map((student) => {
                  const isPresent = selectedStudentsList.includes(student.id);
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
                          {student.parentEmail || student.parent_email || 'No Email'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0 select-none">
                        {isPresent ? (
                          <div className="px-3 py-1 rounded-lg text-[9.5px] font-black border bg-emerald-500 border-emerald-500 text-white shadow-2xs">
                            Present
                          </div>
                        ) : (
                          <div className="px-3 py-1 rounded-lg text-[9.5px] font-black border bg-red-500 border-red-500 text-white shadow-2xs">
                            Absent
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Publish Actions card */}
          <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 shrink-0 space-y-3.5">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
              Quick Actions
            </span>
            <div className="flex gap-2">
              <Button
                onClick={handleCopyLink}
                variant="ghost"
                icon={copiedLink ? CheckCircle : Link2}
                className={`flex-1 text-xs border border-slate-200 hover:bg-slate-100 h-10 rounded-xl font-bold gap-1.5 flex items-center justify-center shrink-0 cursor-pointer ${copiedLink ? 'text-emerald-600 border-emerald-200 bg-emerald-50/20' : 'text-slate-655'}`}
              >
                {copiedLink ? 'Copied!' : 'Copy Link'}
              </Button>
              <Button
                onClick={() => window.open(sharedLink + '?preview=true', '_blank')}
                variant="ghost"
                icon={Eye}
                className="flex-1 text-xs border border-slate-200 hover:bg-slate-100 h-10 rounded-xl font-bold text-slate-655 gap-1.5 flex items-center justify-center shrink-0 cursor-pointer"
              >
                Preview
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
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">Subject <span className="text-red-500">*</span></label>
              <input
                type="text"
                value={`Belt Weekly Report - ${className || 'Belt Class'} (${getDisplayDate(report.classDate || report.class_date || report.next_class_date)})`}
                disabled
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 disabled:opacity-70 disabled:cursor-not-allowed"
              />
            </div>
            <div className="flex-1 flex flex-col min-h-0 space-y-1">
              <label className="text-xs font-bold text-slate-700">Body Message</label>
              <textarea
                value={`Summary of Activities:\n-----------------------------------------\n${report.summary || 'No summary provided.'}\n-----------------------------------------\n\nInteractive Belt Report Link: ${sharedLink}`}
                disabled
                className="w-full flex-1 px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 disabled:opacity-70 disabled:cursor-not-allowed resize-none"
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
              {hasSent || report.isSent === true || report.is_sent === true || report.is_sent === 1 ? 'Close' : 'Cancel'}
            </Button>
            <Button
              onClick={async () => {
                setIsSending(true);
                try {
                  const reportId = report.weekly_report_id || report.id;
                  const reportDate = report.classDate || report.class_date || report.next_class_date || new Date().toISOString().split('T')[0];
                  const subject = `Belt Weekly Report - ${className || 'Belt Class'} (${getDisplayDate(reportDate)})`;
                  const bodyContent = `Summary of Activities:\n-----------------------------------------\n${report.summary || 'No summary provided.'}\n-----------------------------------------\n\nInteractive Belt Report Link: ${sharedLink}`;

                  const emailEndpoint = isTeacher
                    ? '/teacher/send-belt-weekly-report-email'
                    : '/belt-weekly-reports/send-email';

                  await api.post(emailEndpoint, {
                    class_id: classId,
                    weekly_report_id: reportId,
                    subject,
                    body_content: bodyContent,
                  });

                  setHasSent(true);


                  if (onSuccess) onSuccess();
                  if (triggerNotification) triggerNotification('Report successfully published!');
                  onClose();
                  window.location.reload();
                } catch (err) {
                  console.error("Failed to send report email:", err);
                } finally {
                  setIsSending(false);
                }
              }}
              loading={isSending}
              icon={hasSent || report.isSent === true || report.is_sent === true || report.is_sent === 1 ? CheckCircle : isSending ? null : Send}
              variant={hasSent || report.isSent === true || report.is_sent === true || report.is_sent === 1 ? "ghost" : "accent"}
              className={`px-8 transition-colors ${
                hasSent || report.isSent === true || report.is_sent === true || report.is_sent === 1 
                  ? 'bg-emerald-50 text-emerald-600 border border-emerald-200 hover:bg-emerald-50 cursor-default opacity-100'
                  : ''
              }`}
              disabled={isSending || hasSent || report.isSent === true || report.is_sent === true || report.is_sent === 1 || students.length === 0}
            >
              {isSending ? 'Sending...' : (hasSent || report.isSent === true || report.is_sent === true || report.is_sent === 1) ? 'Sent' : 'Publish & Send Mail'}
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
