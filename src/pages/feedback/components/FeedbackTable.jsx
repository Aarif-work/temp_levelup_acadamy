import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Card } from '../../../components/ui/Card';
import { 
  BookOpen, 
  UserCheck, 
  Calendar,
  Star,
  ArrowRight,
  ArrowLeft,
  Eye
} from 'lucide-react';

export default function FeedbackTable({
  displayedFeedback,
  handleToggleRead,
  cardVariants,
  containerVariants,
}) {
  const formatDateString = (dateStr) => {
    if (!dateStr) return '';
    const parsedStr = dateStr.endsWith('Z') || dateStr.includes('+') ? dateStr : dateStr + 'Z';
    const d = new Date(parsedStr);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  return (
    <motion.div 
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5"
    >
      {displayedFeedback.map((item) => {
        const hasReportLink = item.className && item.reportDate && item.campId;
        const reportPreviewUrl = hasReportLink 
          ? `/teacher/camp-report/preview/${encodeURIComponent(item.className)}/${item.reportDate}?campId=${item.campId}&preview=true`
          : null;

        return (
          <motion.div
            key={item.id}
            variants={cardVariants}
            whileHover={{ y: -3, transition: { duration: 0.2 } }}
          >
            <Card 
              className={`p-5 bg-white/95 backdrop-blur-sm border rounded-2xl flex flex-col justify-between h-full relative group transition-all duration-300 w-full ${
                item.isRead 
                  ? 'border-slate-200/80 shadow-2xs opacity-90' 
                  : 'border-[#1865F2]/25 shadow-md shadow-blue-500/5 ring-1 ring-[#1865F2]/10'
              }`}
            >
              <div className="flex flex-col space-y-3.5">
                {/* Header Info & Action Buttons */}
                <div className="flex flex-col gap-2.5 pb-1 border-b border-slate-100">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0 text-left">
                      <h4 className="text-sm font-black text-slate-900 truncate leading-tight">
                        {item.parentName || 'Parent Feedback'}
                      </h4>
                    </div>

                    {/* Action Buttons Header */}
                    <div className="shrink-0 flex items-center gap-1.5">
                      {reportPreviewUrl && (
                        <Link
                          to={reportPreviewUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold rounded-lg border border-slate-200/80 bg-white text-slate-600 hover:bg-blue-50/60 hover:text-[#1865F2] hover:border-blue-200 transition-all duration-200 shadow-2xs"
                          title="View Camp Report"
                        >
                          <Eye className="w-3 h-3 text-slate-400 group-hover:text-[#1865F2]" />
                          <span>View Report</span>
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => handleToggleRead(item.id, item.isRead)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold rounded-lg border transition-all duration-200 cursor-pointer shadow-2xs ${
                          item.isRead
                            ? 'bg-slate-100/80 border-slate-200 text-slate-600 hover:bg-slate-200/80'
                            : 'bg-[#1865F2] border-[#1865F2] text-white hover:bg-blue-600 shadow-sm'
                        }`}
                      >
                        <span>{item.isRead ? 'Mark Unread' : 'Mark Read'}</span>
                        {item.isRead ? (
                          <ArrowLeft className="w-3 h-3 stroke-[2.5px]" />
                        ) : (
                          <ArrowRight className="w-3 h-3 stroke-[2.5px]" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Student & Teacher Metadata Pills */}
                  <div className="flex items-center gap-1.5 flex-wrap text-left">
                    {item.studentName && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50/80 text-blue-700 border border-blue-100/80 text-[10px] font-bold">
                        <UserCheck className="w-3 h-3 text-blue-500 shrink-0" />
                        <span>Student: <strong className="font-extrabold text-blue-900">{item.studentName}</strong></span>
                      </span>
                    )}
                    {item.teacherName && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100/80 text-slate-700 border border-slate-200/70 text-[10px] font-bold">
                        <span>Teacher: <strong className="font-extrabold text-slate-800">{item.teacherName}</strong></span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Sub-rating Categories */}
                <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 bg-slate-50/80 border border-slate-200/60 rounded-xl p-3 w-full">
                  {[
                    { label: 'Learning Curriculum', val: item.learning_curriculum },
                    { label: 'Classroom Activities', val: item.classroom_activities },
                    { label: 'Teacher Engagement', val: item.teacher_engagement },
                    { label: 'Communication & Updates', val: item.communication_updates }
                  ].map((cat, idx) => (
                    <div key={idx} className="flex flex-col gap-1 min-w-0 text-left">
                      <span className="text-[10px] text-slate-500 font-bold truncate leading-none">{cat.label}</span>
                      <div className="flex items-center gap-0.5 mt-0.5">
                        {[...Array(5)].map((_, i) => (
                          <Star 
                            key={i} 
                            className={`w-3 h-3 ${
                              i < cat.val 
                                ? 'text-amber-400 fill-amber-400 stroke-amber-500' 
                                : 'text-slate-200 fill-slate-100'
                            }`} 
                          />
                        ))}
                        <span className="text-[9px] font-black text-slate-600 ml-1 leading-none">{cat.val}/5</span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Feedback Message */}
                {item.feedback && (
                  <div className="text-left bg-slate-50/40 p-2.5 rounded-xl border border-slate-100">
                    <p className="text-[12px] font-medium text-slate-700 italic leading-relaxed break-words whitespace-pre-wrap">
                      "{item.feedback}"
                    </p>
                  </div>
                )}
              </div>

              {/* Footer Meta Info */}
              <div className="mt-4 pt-3 border-t border-slate-100 flex flex-col gap-1.5 text-[10px] text-slate-500">
                <div className="flex items-center justify-between w-full gap-2">
                  <div className="flex items-center gap-1.5 text-slate-700 font-bold truncate min-w-0 text-left">
                    <BookOpen className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{item.className}</span>
                  </div>
                  {item.reportDate && (
                    <div className="flex items-center gap-1 text-[#1865F2] font-bold whitespace-nowrap shrink-0">
                      <Calendar className="w-3.5 h-3.5 text-[#1865F2] shrink-0" />
                      <span>Report: {formatDateString(item.reportDate)}</span>
                    </div>
                  )}
                </div>
                <div className="flex items-center justify-between w-full text-slate-400 text-[9px] font-medium pt-1 border-t border-slate-100/60">
                  <span>Feedback Date</span>
                  <span className="font-semibold text-slate-500">{formatDateString(item.createdAt)}</span>
                </div>
              </div>
            </Card>
          </motion.div>
        );
      })}
    </motion.div>
  );
}
