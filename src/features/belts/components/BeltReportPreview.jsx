import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { BookOpen, CheckCircle, Lightbulb, CalendarClock, ArrowLeft, Send, Star, MessageSquare } from 'lucide-react';
import api from '../../../utils/api';
import { useAuthStore } from '../../../store/useAuthStore';
import reportsData from '../../../data/belt-data/reports.json';

export default function BeltReportPreview() {
  const { classId, reportId } = useParams();
  const navigate = useNavigate();
  const [apiReport, setApiReport] = useState(null);

  useEffect(() => {
    const fetchReport = async () => {
      if (!reportId) return;
      try {
        const isTeacher = useAuthStore.getState().user?.role === 'teacher';
        const endpoint = isTeacher && classId
          ? `/teacher/belt-classes/${classId}/weekly-reports/${reportId}`
          : `/belt-weekly-reports/${reportId}`;
        const res = await api.get(endpoint, { skipGlobalErrorLogging: true });
        if (res.data) setApiReport(res.data);
      } catch {
        try {
          if (classId) {
            const res2 = await api.get(`/parent-portal/belt-classes/${classId}/weekly-reports/${reportId}`);
            if (res2.data) setApiReport(res2.data);
          }
        } catch { /* fallback to mock */ }
      }
    };
    fetchReport();
  }, [classId, reportId]);

  const report = apiReport || reportsData.find(r => r.id === reportId) || reportsData[0] || {};
  const instructorName = report.teacherName || report.teacher_name || report.instructorName || report.instructor_name || report.instructor || report.teacher || 'Instructor';
  const displayWeekDate = report.weekDate || report.report_date || report.attendance_date || report.class_date || 'Current Week';
  const displaySprint = report.sprintInfo || report.sprint_info || report.belt_name || '';

  return (
    <div className="min-h-screen p-6 md:p-8 bg-gradient-to-br from-slate-50 via-blue-50/10 to-slate-50 font-sans">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between mb-4">
          <button 
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 text-[#1865F2] font-black hover:text-blue-700 transition-colors bg-[#1865F2]/5 px-4 py-2 rounded-xl w-fit"
          >
            <ArrowLeft className="w-4 h-4 stroke-[2.5px]" />
            Back to Reports
          </button>

          <button className="flex items-center gap-2 px-5 py-2.5 bg-[#1865F2] text-white font-black rounded-xl shadow-md hover:bg-blue-700 transition-all text-sm">
            <Send className="w-4 h-4" />
            Send to Parents
          </button>
        </div>

        <div className="bg-white rounded-[2rem] p-8 md:p-10 shadow-sm border border-slate-100 relative overflow-hidden">
           <div className="absolute top-0 left-0 w-full h-3 bg-gradient-to-r from-emerald-400 to-emerald-600" />
           <div className="absolute -top-24 -right-24 w-48 h-48 bg-emerald-50 rounded-full blur-3xl" />
           
           <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 relative z-10">
              <div>
                 <span className="inline-flex items-center px-3.5 py-1.5 bg-emerald-50 text-emerald-700 text-[10px] font-black rounded-xl mb-4 uppercase tracking-widest border border-emerald-100">
                    Preview Mode
                 </span>
                 <h1 className="text-4xl font-black text-slate-900 tracking-tight mb-2">Weekly Progress Report</h1>
                 <p className="text-slate-500 font-bold text-sm flex items-center gap-2">
                    <CalendarClock className="w-4 h-4 text-slate-400" />
                    Week of {displayWeekDate} {displaySprint && <><span className="text-slate-300">•</span> {displaySprint}</>}
                 </p>
              </div>
              <div className="bg-slate-50 px-5 py-4 rounded-2xl border border-slate-100 md:text-right flex items-center gap-4">
                 <div className="text-right">
                    <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-0.5">Instructor</p>
                    <p className="text-slate-800 font-black text-sm">{instructorName}</p>
                 </div>
                 <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-black text-lg border-2 border-white shadow-sm">
                    {instructorName.charAt(0)}
                 </div>
              </div>
           </div>

           <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-12">               <div className="md:col-span-2 space-y-8">
                  <div className="bg-white rounded-[2rem] p-8 md:p-10 shadow-sm border border-slate-100">
                     <div>
                        <h2 className="text-xl font-black text-slate-900 tracking-tight mb-4 flex items-center gap-3">
                           <div className="w-8 h-8 rounded-xl bg-[#1865F2]/10 flex items-center justify-center">
                              <BookOpen className="w-4 h-4 text-[#1865F2]" />
                           </div>
                           Lesson Summary
                        </h2>
                        <p className="text-slate-600 font-medium leading-relaxed text-[15px]">
                           {report.lessonSummary}
                        </p>
                     </div>

                     {report.instructorNotes && (
                        <div className="mt-8 pt-8 border-t border-slate-100">
                           <h2 className="text-xl font-black text-slate-900 tracking-tight mb-4 flex items-center gap-3">
                              <div className="w-8 h-8 rounded-xl bg-amber-50 flex items-center justify-center">
                                 <Lightbulb className="w-4 h-4 text-amber-500" />
                              </div>
                              Instructor Notes
                           </h2>
                           <div className="bg-amber-50/50 border border-amber-100/50 rounded-2xl p-5">
                              <p className="text-amber-900 font-medium leading-relaxed text-[15px]">
                                 "{report.instructorNotes}"
                              </p>
                           </div>
                        </div>
                     )}

                     {/* Highlights Section */}
                     {report.highlights && report.highlights.length > 0 && (
                        <div className="mt-8 pt-8 border-t border-slate-100">
                           <h2 className="text-xl font-black text-slate-900 tracking-tight mb-4 flex items-center gap-3">
                              <div className="w-8 h-8 rounded-xl bg-rose-50 flex items-center justify-center">
                                 <Star className="w-4 h-4 text-rose-500" />
                              </div>
                              Highlights
                           </h2>
                           <div className="relative space-y-8 mt-4">
                              {/* Vertical line connecting the timeline items */}
                              <div className="absolute left-[11px] top-3 bottom-3 w-0.5 bg-slate-200/80 rounded-full" />
                              
                              {report.highlights.map((highlight, idx) => (
                                 <div key={idx} className="relative flex items-start group pl-10">
                                    {/* Timeline Node */}
                                    <div className="absolute left-0 top-1">
                                       <div className="w-6 h-6 rounded-full bg-white border-2 border-[#1865F2] flex items-center justify-center shadow-sm z-10 relative">
                                          <div className="w-2.5 h-2.5 rounded-full bg-[#1865F2]" />
                                       </div>
                                    </div>

                                    <div className="flex-1 bg-white">
                                       <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-2">
                                          <h3 className="font-extrabold text-slate-800 text-base">
                                             {highlight.title || highlight.subject}
                                          </h3>
                                       </div>
                                       <p className="text-slate-500 font-medium text-sm leading-relaxed whitespace-pre-wrap">
                                          {highlight.description || `${highlight.learned}\n\n${highlight.insight}`}
                                       </p>
                                    </div>
                                 </div>
                              ))}
                           </div>
                        </div>
                     )}
                  </div>

                  {/* Homework & Communication Section */}
                  {(report.homeworkTitle || report.parentCommAnnouncement || report.parentCommUpcoming) && (
                     <div className="flex flex-col gap-6">
                        {(report.homeworkTitle || report.homeworkInstructions) && (
                           <div>
                              <h2 className="text-xl font-black text-slate-900 tracking-tight mb-6 flex items-center gap-3">
                                 <div className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center">
                                    <BookOpen className="w-4 h-4 text-slate-600" />
                                 </div>
                                 Homework
                              </h2>
                              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                                 <div className="flex flex-col gap-5">
                                    <div className="flex items-center gap-4">
                                       <div className="w-10 h-10 rounded-full bg-slate-50 border border-slate-200 flex items-center justify-center shrink-0">
                                          <BookOpen className="w-4 h-4 text-slate-500" />
                                       </div>
                                       <div>
                                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Assignment</p>
                                          <h3 className="text-base font-black text-slate-800 leading-tight">{report.homeworkTitle || "Homework Assignment"}</h3>
                                       </div>
                                    </div>
                                    {report.homeworkDueDate && (
                                       <div>
                                          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-600">
                                             <CalendarClock className="w-3.5 h-3.5" /> Due: {report.homeworkDueDate}
                                          </div>
                                       </div>
                                    )}
                                    <div className="pt-4 border-t border-slate-100">
                                       <p className="text-slate-600 font-medium leading-relaxed text-[15px] whitespace-pre-wrap break-words">
                                          {report.homeworkInstructions}
                                       </p>
                                    </div>
                                 </div>
                              </div>
                           </div>
                        )}

                        {(report.parentCommAnnouncement || report.parentCommUpcoming) && (
                           <div>
                              <h2 className="text-xl font-black text-slate-900 tracking-tight mb-6 flex items-center gap-3">
                                 <div className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center">
                                    <MessageSquare className="w-4 h-4 text-slate-600" />
                                 </div>
                                 Parents Communication
                              </h2>
                              <div className="space-y-4">
                                 {(report.parentCommAnnouncement || report.parentCommUpcoming) && (
                                    <div className="flex flex-col md:flex-row gap-4">
                                       {report.parentCommAnnouncement && (
                                          <div className="flex-1 bg-slate-50 border border-slate-200 rounded-2xl p-6 shadow-sm">
                                             <div className="flex flex-col gap-4">
                                                <div className="flex items-center gap-3">
                                                   <div className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center shrink-0">
                                                      <MessageSquare className="w-3.5 h-3.5 text-slate-500" />
                                                   </div>
                                                   <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Draft bulletins</p>
                                                </div>
                                                <p className="text-slate-600 font-medium leading-relaxed text-[15px] whitespace-pre-wrap break-words">
                                                   {report.parentCommAnnouncement}
                                                </p>
                                             </div>
                                          </div>
                                       )}
                                       {report.parentCommUpcoming && (
                                          <div className="flex-1 bg-slate-50 border border-slate-200 rounded-2xl p-6 shadow-sm">
                                             <div className="flex flex-col gap-4">
                                                <div className="flex items-center gap-3">
                                                   <div className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center shrink-0">
                                                      <BookOpen className="w-3.5 h-3.5 text-slate-500" />
                                                   </div>
                                                   <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Upcoming Materials</p>
                                                </div>
                                                <p className="text-slate-600 font-medium leading-relaxed text-[15px] whitespace-pre-wrap break-words">
                                                   {report.parentCommUpcoming}
                                                </p>
                                             </div>
                                          </div>
                                       )}
                                    </div>
                                 )}
                              </div>
                           </div>
                        )}
                     </div>
                  )}
               </div>

              <div className="space-y-8">
                 <div className="bg-slate-50 rounded-2xl p-6 border border-slate-100 h-fit">
                    <h2 className="text-lg font-black text-slate-900 tracking-tight mb-5 flex items-center gap-3">
                       <div className="w-8 h-8 rounded-xl bg-emerald-50 flex items-center justify-center">
                          <CheckCircle className="w-4 h-4 text-emerald-500" />
                       </div>
                       Key Concepts
                    </h2>
                    <ul className="space-y-3">
                       {report.keyConcepts.map((concept, idx) => (
                          <li key={idx} className="flex items-start gap-3">
                             <span className="w-5 h-5 rounded-md bg-white border border-slate-200 flex items-center justify-center text-[10px] font-black text-slate-400 shrink-0 mt-0.5">
                                {idx + 1}
                             </span>
                             <span className="text-slate-700 font-bold text-sm leading-relaxed">{concept}</span>
                          </li>
                       ))}
                    </ul>
                 </div>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
}
