import { motion } from "framer-motion";
import {
  BookOpen,
  Clock,
  UserCheck,
  Calendar,
  Maximize2,
  Download,
  MessageSquare,
  Star,
  Check,
  FileText,
  Image as ImageIcon,
} from "lucide-react";
import { Card } from "@components/ui/Card";
import { downloadReportPdf } from "@shared/utils/pdfDownload";
import { renderFormattedContent } from "@shared/utils/formatText";
import { getVideoEmbedUrl } from "../../../utils/video";

const formatToUSDate = (dateStr) => {
  if (!dateStr) return "";
  const parts = dateStr.split("-");
  if (parts.length === 3) {
    const [y, m, d] = parts;
    return `${m}-${d}-${y}`;
  }
  return dateStr;
};

const getYouTubeEmbedUrl = getVideoEmbedUrl;

export default function DailyCampReportView({
  report,
  isUserParent,
  isSubmitted,
  setIsSubmitted,
  ratings,
  suggestion,
  setSuggestion,
  handleFeedbackSubmit,
  handleRatingChange,
  setPreviewImage,
  sortedHighlights = [],
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6 print:space-y-4"
    >
      {/* Header / Meta Section - Compact, no background */}
      <div className="pt-2 pb-5 text-left border-b border-slate-100/80 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#1865F2] uppercase tracking-widest">
            <span>Daily Camp Report</span>
            <span className="text-slate-300">•</span>
            <span className="flex items-center gap-1 text-slate-500 font-extrabold normal-case">
              <Calendar className="w-3.5 h-3.5" />
              {report.date && report.date.includes("-")
                ? `${report.date.split("-")[1]}-${report.date.split("-")[2]}-${report.date.split("-")[0]}`
                : report.date}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#102A43] leading-tight">
            {report.subject || "No Subject"}
            {report.className && (
              <span className="text-slate-400 font-semibold text-lg block sm:inline sm:ml-2">
                ({report.className})
              </span>
            )}
          </h1>
        </div>
        {report.campId && report.date && (
          <button
            type="button"
            onClick={() => downloadReportPdf({
              type: "daily",
              campId: report.campId,
              reportDate: report.date
            })}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs bg-[#1865F2] text-white hover:bg-blue-600 shadow-sm transition-all cursor-pointer shrink-0 self-start sm:self-center"
          >
            <Download className="w-4 h-4" />
            Download PDF
          </button>
        )}
      </div>

      {/* Quick Summary Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          {
            title: "Camp / Subject",
            value: report.className ? `${report.className} • ${report.subject}` : report.subject,
            desc: "Primary core focus",
            icon: BookOpen,
            color: "text-blue-500",
            bg: "bg-blue-50",
          },
          {
            title: "Camp Hours",
            value: `${report.timeStart} - ${report.timeEnd}`,
            desc: "Active instruction time",
            icon: Clock,
            color: "text-amber-500",
            bg: "bg-amber-50",
          },
          {
            title: "Instructor Name",
            value: report.teacherName || "Mrs. Sarah Jenkins",
            desc: "",
            icon: UserCheck,
            color: "text-emerald-500",
            bg: "bg-emerald-50",
          },
        ].map((item, idx) => (
          <Card
            key={idx}
            className="p-4 bg-white/80 backdrop-blur-md border border-slate-200/50 shadow-sm flex items-center gap-4"
          >
            {item.icon && (
              <div className={`${item.bg} p-3 rounded-2xl shrink-0`}>
                <item.icon className={`w-6 h-6 ${item.color}`} />
              </div>
            )}
            <div className="text-left w-full min-w-0">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none mb-1.5">
                {item.title}
              </p>
              <p className="text-base font-black text-[#102A43] truncate leading-tight mb-0.5">
                {item.value}
              </p>
              {item.desc && (
                <p className="text-[11px] text-slate-500 truncate leading-none">
                  {item.desc}
                </p>
              )}
            </div>
          </Card>
        ))}
      </div>

      {/* What We Learned Card */}
      {report.whatWeLearned && (
        <Card className="p-6 sm:p-8 space-y-4 bg-white/70 backdrop-blur-md border border-slate-200/50 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 rounded-full blur-2xl" />
          <div className="space-y-1.5 text-left">
            <h2 className="text-2xl font-black text-[#102A43]">
              What We Learned Today
            </h2>
          </div>
          <div className="h-1 w-20 bg-gradient-to-r from-[#1865F2] to-blue-500 rounded-full" />
          <div className="pt-2">
            {renderFormattedContent(report.whatWeLearned, "text-slate-700 text-sm sm:text-base leading-relaxed font-medium")}
          </div>
        </Card>
      )}

      {/* Row 2: Highlights Timeline & Moments Gallery */}
      {(report.highlights.length > 0 || report.gallery.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Camp Highlights Timeline */}
          {report.highlights.length > 0 && (
            <Card
              className={`${report.gallery.length === 0 ? "lg:col-span-12" : "lg:col-span-6"} p-6 sm:p-8 bg-white/70 backdrop-blur-md border border-slate-200/50 space-y-6`}
            >
              <div className="text-left">
                <h3 className="text-xl font-black text-[#102A43]">
                  Camp Highlights
                </h3>
              </div>
              <div className="relative pl-6 border-l-2 border-slate-150 space-y-6 text-left">
                {sortedHighlights.map((h, index) => (
                  <motion.div
                    key={h.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.15 }}
                    className="relative space-y-1.5"
                  >
                    {/* Timeline dot */}
                    <span className="absolute -left-[2.15rem] top-1 bg-white border-2 border-[#1E3A8A] w-5 h-5 rounded-full flex items-center justify-center shadow-xs">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#1E3A8A]" />
                    </span>
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="text-xs font-bold bg-[#1E3A8A]/10 text-[#1E3A8A] px-2 py-0.5 rounded-md">
                        {h.time}
                      </span>
                      <h4 className="font-extrabold text-[#102A43] text-sm">
                        {h.title}
                      </h4>
                    </div>
                    <p className="text-xs text-slate-500 leading-relaxed font-medium">
                      {h.description}
                    </p>
                  </motion.div>
                ))}
              </div>
            </Card>
          )}

          {/* Classroom Moments Gallery */}
          {report.gallery.length > 0 && (
            <Card
              className={`${report.highlights.length === 0 ? "lg:col-span-12" : "lg:col-span-6"} p-6 sm:p-8 bg-white/70 backdrop-blur-md border border-slate-200/50 space-y-6`}
            >
              <div className="text-left">
                <h3 className="text-xl font-black text-[#102A43]">
                  Classroom Moments
                </h3>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {report.gallery.map((img) => (
                  <motion.div
                    key={img.id}
                    whileHover={{ scale: 1.03 }}
                    onClick={() => setPreviewImage(img.url)}
                    className="relative group aspect-square rounded-2xl overflow-hidden border border-slate-250 bg-slate-100 shadow-xs cursor-zoom-in"
                  >
                    <img
                      src={img.url}
                      alt={img.caption}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <Maximize2 className="w-5 h-5 text-white" />
                    </div>
                    <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 to-transparent p-2 text-left">
                      <p className="text-[10px] text-white font-extrabold truncate">
                        {img.caption}
                      </p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}

      {/* Row: YouTube Video Embed */}
      {report.youtubeUrl && getYouTubeEmbedUrl(report.youtubeUrl) && (
        <div className="max-w-4xl mx-auto mt-6">
          <Card className="p-6 sm:p-8 bg-white/70 backdrop-blur-md border border-slate-200/50 space-y-4 text-left">
            <h3 className="text-xl font-black text-[#102A43]">
              Daily Highlights Video
            </h3>
            <div className="relative aspect-video w-full rounded-2xl overflow-hidden shadow-md border border-slate-200">
              <iframe
                src={getYouTubeEmbedUrl(report.youtubeUrl)}
                title="Classroom Highlights Video"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="absolute inset-0 w-full h-full border-0"
              />
            </div>
            {report.youtubeDescription && (
              <p className="text-sm text-slate-600 font-medium leading-relaxed pt-1">
                {report.youtubeDescription}
              </p>
            )}
          </Card>
        </div>
      )}

      {/* Row 3: Homework & Notes */}
      {(() => {
        const hasHomework = !!report.homework?.title;
        const hasTeacherNotes = !!(
          report.teacherNotes?.behavior?.trim() ||
          report.teacherNotes?.performance?.trim() ||
          report.teacherNotes?.achievements?.trim() ||
          report.teacherNotes?.improvements?.trim()
        );

        return (
          (hasHomework || hasTeacherNotes) && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Homework & Assignments Card */}
              {hasHomework && (
                <Card
                  className={`${!hasTeacherNotes ? "lg:col-span-12" : "lg:col-span-6"} p-6 sm:p-8 bg-white/70 backdrop-blur-md border border-slate-200/50 space-y-4`}
                >
                  <div className="text-left pb-1 border-b border-slate-100">
                    <h3 className="text-xl font-black text-[#102A43]">
                      Homework & Assignments
                    </h3>
                  </div>
                  <div className="space-y-4 text-left font-medium">
                    <div>
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-0.5">
                        Task Title
                      </p>
                      <p className="text-sm font-extrabold text-[#102A43]">
                        {report.homework.title}
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-0.5">
                          Assigned On
                        </p>
                        <p className="text-xs font-semibold text-slate-600">
                          {formatToUSDate(report.date)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-0.5">
                          Submission Deadline
                        </p>
                        <p className="text-xs font-bold text-[#1865F2]">
                          {formatToUSDate(report.homework.dueDate)}
                        </p>
                      </div>
                    </div>
                    {report.homework.instructions && (
                      <div>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                          Homework Instructions
                        </p>
                        {renderFormattedContent(report.homework.instructions, "text-xs text-slate-600 font-medium")}
                      </div>
                    )}
                    {report.homework.attachments?.length > 0 && (
                      <div className="space-y-1.5 pt-2">
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                          Reference Attachment Materials
                        </p>
                        <div className="flex flex-col gap-2">
                          {report.homework.attachments.map((file, idx) => (
                            <div
                              key={idx}
                              className="flex items-center justify-between bg-slate-50 hover:bg-slate-100/80 border border-slate-200 px-4 py-2 rounded-xl text-xs text-[#1E3A8A] font-bold cursor-pointer transition-colors"
                            >
                              <span className="truncate">{file}</span>
                              <Download className="w-4 h-4 text-slate-400" />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </Card>
              )}

              {/* Teacher Notes Card */}
              {hasTeacherNotes && (
                <Card
                  className={`${!hasHomework ? "lg:col-span-12" : "lg:col-span-6"} p-6 sm:p-8 bg-white/70 backdrop-blur-md border border-slate-200/50 space-y-4`}
                >
                  <div className="text-left pb-1 border-b border-slate-100">
                    <h3 className="text-xl font-black text-[#102A43]">
                      Teacher Notes
                    </h3>
                  </div>
                  <div className="space-y-3.5 text-left font-medium">
                    {[
                      {
                        label: "Student Behavior Observations",
                        text: report.teacherNotes.behavior,
                      },
                      {
                        label: "Performance & Learning Insights",
                        text: report.teacherNotes.performance,
                      },
                      {
                        label: "Special Achievements",
                        text: report.teacherNotes.achievements,
                      },
                      {
                        label: "Growth Opportunities",
                        text: report.teacherNotes.improvements,
                      },
                    ]
                      .filter((obs) => obs.text?.trim())
                      .map((obs, idx) => (
                        <div key={idx} className="space-y-1">
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                            {obs.label}
                          </p>
                          {renderFormattedContent(obs.text, "text-xs text-slate-650 font-medium")}
                        </div>
                      ))}
                  </div>
                </Card>
              )}
            </div>
          )
        );
      })()}

      {/* Parent Communication Section */}
      {(() => {
        const activeParentComms = [
          {
            title: "Announcements",
            text: report.parentCommunication?.announcement,
            badge: "Important",
          },
          {
            title: "Upcoming Events",
            text: report.parentCommunication?.upcomingEvent,
            badge: "School Outings",
          },
          {
            title: "Materials Needed",
            text: report.parentCommunication?.materialsNeeded,
            badge: "Preparation",
          },
          {
            title: "Exam Reminders",
            text: report.parentCommunication?.examReminder,
            badge: "Assessment",
          },
        ].filter((comm) => comm.text?.trim());

        if (activeParentComms.length === 0) return null;

        const getGridColsClass = (count) => {
          if (count === 1) return "grid-cols-1";
          if (count === 2) return "grid-cols-1 sm:grid-cols-2";
          if (count === 3) return "grid-cols-1 sm:grid-cols-3";
          return "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4";
        };

        return (
          <Card className="p-6 sm:p-8 bg-white/70 backdrop-blur-md border border-slate-200/50 space-y-4 text-left">
            <div className="pb-1 border-b border-slate-100">
              <h3 className="text-xl font-black text-[#102A43]">
                Parent Communication
              </h3>
            </div>
            <div
              className={`grid ${getGridColsClass(activeParentComms.length)} gap-6 pt-2`}
            >
              {activeParentComms.map((comm, idx) => (
                <div key={idx} className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <p className="text-xs font-extrabold text-[#102A43]">
                      {comm.title}
                    </p>
                    <span className="text-[9px] font-black uppercase text-slate-400 tracking-wider bg-slate-100 px-2 py-0.5 rounded">
                      {comm.badge}
                    </span>
                  </div>
                  {renderFormattedContent(comm.text, "text-xs text-slate-600 font-medium")}
                </div>
              ))}
              {/* PDF & Resource Files Card */}
              {(() => {
                const pdfList = [
                  ...(report.parentCommunication?.pdf_files || []),
                  ...(report.pdf_files || []),
                  ...(report.homework?.attachments || []).map(a => typeof a === 'string' ? { name: a.split('/').pop() || 'Attachment.pdf', url: a } : a)
                ];
                if (pdfList.length === 0) return null;
                const uniquePdfs = Array.from(new Map(pdfList.map(item => [typeof item === 'string' ? item : item.url || item.name, item])).values());

                return (
                  <div className="mt-6 pt-5 border-t border-slate-100 w-full col-span-full">
                    <div className="flex items-center gap-2 mb-3.5">
                      <div className="p-1.5 bg-[#1865F2]/10 text-[#1865F2] rounded-lg">
                        <FileText className="w-4 h-4" />
                      </div>
                      <p className="text-xs font-black text-[#102A43] uppercase tracking-wider">
                        Files
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      {uniquePdfs.map((fileObj, fIdx) => {
                        let fileName = typeof fileObj === 'string'
                          ? fileObj.split('/').pop() || `File ${fIdx + 1}`
                          : (fileObj.name || fileObj.file_name || `File ${fIdx + 1}`);
                        if (fileName && fileName.length > 30 && /^[a-f0-9-]{36}/i.test(fileName)) {
                          fileName = "Class Resource Document.pdf";
                        }
                        const fileUrl = typeof fileObj === 'string' ? fileObj : fileObj.url;
                        const fileSize = typeof fileObj === 'object' && fileObj.size ? fileObj.size : null;
                        return (
                          <div
                            key={fIdx}
                            className="p-3.5 bg-slate-50/90 border border-slate-200/90 rounded-2xl flex items-center justify-between gap-4 shadow-3xs group hover:bg-white hover:border-[#1865F2]/50 hover:shadow-md transition-all min-w-[280px] max-w-[380px]"
                          >
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200/60 text-rose-600 flex items-center justify-center shrink-0 font-black text-xs shadow-3xs">
                                PDF
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-bold text-slate-800 truncate leading-snug" title={fileName}>
                                  {fileName}
                                </p>
                                <span className="text-[10px] font-semibold text-slate-400 block mt-0.5">
                                  {fileSize || "Class Resource"}
                                </span>
                              </div>
                            </div>
                            <a
                              href={fileUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-3.5 py-2 bg-[#1865F2] hover:bg-blue-600 text-white rounded-xl transition-all text-xs font-bold flex items-center gap-1.5 shadow-2xs shrink-0 cursor-pointer active:scale-95"
                              title={`View ${fileName}`}
                            >
                              <span>View PDF</span>
                              <Download className="w-3.5 h-3.5" />
                            </a>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}
            </div>
          </Card>
        );
      })()}

      {/* Google Review Section for Parent Portal */}
      {(report?.googleReviewUrl || report?.google_review_url) && (
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="relative z-10 pt-4"
        >
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-100 rounded-3xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm text-left">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-xs border border-slate-100 shrink-0">
                <Star className="w-6 h-6 text-amber-500 fill-amber-500" />
              </div>
              <div>
                <h4 className="text-md font-extrabold text-[#102A43]">Enjoying your child's camp?</h4>
                <p className="text-xs text-slate-500 max-w-md leading-relaxed font-medium mt-0.5">
                  Share a quick Google review! Your feedback helps us build a stronger community and continue delivering amazing, enriching experiences for your children.
                </p>
              </div>
            </div>
            <a
              href={report.googleReviewUrl || report.google_review_url}
              target="_blank"
              rel="noopener noreferrer"
              className="px-6 py-2.5 bg-[#1865F2] hover:bg-blue-600 text-white font-extrabold rounded-xl text-xs transition-all shadow-md hover:scale-[1.02] cursor-pointer whitespace-nowrap"
            >
              Write a Review
            </a>
          </div>
        </motion.div>
      )}

      {/* Parent Feedback & Ratings Section */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="relative z-10"
      >
        <div className="w-full mx-auto">
          {!isUserParent ? (
            isSubmitted ? (
              <div className="bg-white/75 backdrop-blur-2xl border border-white/50 rounded-[2.5rem] p-6 sm:p-8 shadow-sm space-y-8 relative overflow-hidden text-left">
                <div className="space-y-3 pb-1 border-b border-slate-100 flex justify-between items-center">
                  <div>
                    <span className="text-xs font-bold text-emerald-600 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-full uppercase tracking-wider">
                      Submitted By Parent
                    </span>
                    <h2 className="text-2xl font-black text-[#102A43] mt-2">
                      Daily Report Feedback
                    </h2>
                  </div>
                </div>

                <div className="space-y-6 relative z-10">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {[
                      {
                        key: "curriculum",
                        label: "Learning & Curriculum",
                        icon: <BookOpen className="w-5 h-5 text-[#1865F2]" />,
                        bg: "bg-blue-50/50",
                      },
                      {
                        key: "activities",
                        label: "Classroom Activities",
                        icon: <ImageIcon className="w-5 h-5 text-indigo-500" />,
                        bg: "bg-indigo-50/30",
                      },
                      {
                        key: "teacher",
                        label: "Teacher Engagement",
                        icon: <UserCheck className="w-5 h-5 text-emerald-500" />,
                        bg: "bg-emerald-50/30",
                      },
                      {
                        key: "updates",
                        label: "Communication & Updates",
                        icon: <MessageSquare className="w-5 h-5 text-blue-500" />,
                        bg: "bg-blue-50/30",
                      },
                    ].map((topic) => (
                      <div
                        key={topic.key}
                        className={`${topic.bg} border border-slate-100/80 p-5 rounded-[1.5rem] flex flex-col justify-between gap-3 shadow-xs`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-white rounded-xl shadow-2xs">
                            {topic.icon}
                          </div>
                          <span className="text-xs font-black text-[#102A43]">
                            {topic.label}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((starValue) => {
                            const isSelected = ratings[topic.key] >= starValue;
                            return (
                              <div key={starValue}>
                                <Star
                                  className={`w-6 h-6 transition-all duration-300 ${
                                    isSelected
                                      ? "text-amber-400 fill-amber-400 drop-shadow-[0_2px_4px_rgba(251,191,36,0.3)]"
                                      : "text-slate-200"
                                  }`}
                                />
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="space-y-2 text-left">
                    <label className="text-xs font-black text-[#102A43] uppercase tracking-widest flex items-center gap-2">
                      <MessageSquare className="w-4 h-4 text-[#1865F2]" /> Parent
                      Comments & Suggestions
                    </label>
                    <div className="w-full bg-slate-50 border border-slate-150 rounded-[1.2rem] p-4 text-xs font-medium text-slate-700 leading-relaxed italic text-slate-450">
                      {suggestion || "No comments or suggestions provided by parent."}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white/75 backdrop-blur-2xl border border-white/50 rounded-[2.5rem] p-8 shadow-sm space-y-4 text-center">
                <MessageSquare className="w-10 h-10 text-slate-300 mx-auto" />
                <h3 className="text-lg font-black text-[#102A43]">
                  No Parent Feedback Yet
                </h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  The parent has not submitted feedback or ratings for this daily
                  report yet.
                </p>
                <div className="inline-block mt-2 px-4 py-1.5 bg-amber-50 border border-amber-100 text-amber-700 rounded-xl text-[11px] font-bold">
                  Logged in as Admin/Teacher (Feedback submission disabled)
                </div>
              </div>
            )
          ) : isSubmitted ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white/90 backdrop-blur-xl border border-blue-100 rounded-[2rem] p-8 text-center shadow-md space-y-6"
            >
              <div className="w-16 h-16 bg-blue-50 text-[#1865F2] rounded-full flex items-center justify-center mx-auto border border-blue-100 shadow-inner">
                <Check className="w-8 h-8" />
              </div>
              <div className="space-y-2">
                <h3 className="text-2xl font-black text-[#102A43]">Thank You!</h3>
                <p className="text-slate-500 max-w-md mx-auto text-sm">
                  Your feedback and suggestions have been shared directly with our
                  administration and camp instructors. We appreciate your
                  partnership!
                </p>
              </div>
              <button
                onClick={() => setIsSubmitted(false)}
                className="px-6 py-2.5 bg-blue-50 hover:bg-blue-100/80 text-[#1865F2] font-extrabold rounded-xl text-xs transition-colors border border-blue-100"
              >
                Update Feedback Response
              </button>
            </motion.div>
          ) : (
            <div className="bg-white/75 backdrop-blur-2xl border border-white/50 rounded-[2.5rem] p-6 sm:p-8 shadow-sm space-y-8 relative overflow-hidden text-left">
              <div className="space-y-3 pb-1 border-b border-slate-100">
                <h2 className="text-2xl font-black text-[#102A43]">
                  Daily Report Feedback
                </h2>
              </div>
              <form onSubmit={handleFeedbackSubmit} className="space-y-6 relative z-10">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {[
                    {
                      key: "curriculum",
                      label: "Learning & Curriculum",
                      icon: <BookOpen className="w-5 h-5 text-[#1865F2]" />,
                      bg: "bg-blue-50/50",
                    },
                    {
                      key: "activities",
                      label: "Classroom Activities",
                      icon: <ImageIcon className="w-5 h-5 text-indigo-500" />,
                      bg: "bg-indigo-50/30",
                    },
                    {
                      key: "teacher",
                      label: "Teacher Engagement",
                      icon: <UserCheck className="w-5 h-5 text-emerald-500" />,
                      bg: "bg-emerald-50/30",
                    },
                    {
                      key: "updates",
                      label: "Communication & Updates",
                      icon: <MessageSquare className="w-5 h-5 text-blue-500" />,
                      bg: "bg-blue-50/30",
                    },
                  ].map((topic) => (
                    <div
                      key={topic.key}
                      className={`${topic.bg} border border-slate-100/80 p-5 rounded-[1.5rem] flex flex-col justify-between gap-3 shadow-xs`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-white rounded-xl shadow-2xs">
                          {topic.icon}
                        </div>
                        <span className="text-xs font-black text-[#102A43]">
                          {topic.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((starValue) => {
                          const isSelected = ratings[topic.key] >= starValue;
                          return (
                            <button
                              key={starValue}
                              type="button"
                              onClick={() =>
                                handleRatingChange(topic.key, starValue)
                              }
                              className="focus:outline-none transition-transform hover:scale-110 active:scale-95"
                            >
                              <Star
                                className={`w-6 h-6 transition-all duration-300 ${
                                  isSelected
                                    ? "text-amber-400 fill-amber-400 drop-shadow-[0_2px_4px_rgba(251,191,36,0.3)]"
                                    : "text-slate-300 hover:text-amber-300"
                                }`}
                              />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="space-y-2 text-left">
                  <label
                    htmlFor="suggestion"
                    className="text-xs font-black text-[#102A43] uppercase tracking-widest flex items-center gap-2"
                  >
                    <MessageSquare className="w-4 h-4 text-[#1865F2]" /> Additional
                    Comments or Suggestions
                  </label>
                  <div className="relative bg-white/95 border border-slate-200/80 rounded-[1.5rem] focus-within:ring-4 focus-within:ring-blue-500/10 focus-within:border-[#1865F2] transition-all shadow-sm overflow-hidden flex flex-col p-2.5">
                    <textarea
                      id="suggestion"
                      rows={3}
                      value={suggestion}
                      onChange={(e) => setSuggestion(e.target.value)}
                      placeholder="Write your feedback, requests, or questions here..."
                      className="w-full bg-transparent border-0 outline-none text-xs font-medium placeholder:text-slate-400 resize-none px-2.5 pt-2 pb-0"
                    />
                    <div className="flex justify-end pt-2 border-t border-slate-100/60 mt-2">
                      <button
                        type="submit"
                        className="w-full sm:w-auto bg-gradient-to-r from-[#102A43] to-[#1E3A8A] hover:opacity-95 text-white font-black px-6 py-2 rounded-[0.8rem] text-[11px] transition-all shadow-sm"
                      >
                        Submit
                      </button>
                    </div>
                  </div>
                </div>
              </form>
            </div>
          )}
        </div>
      </motion.div>

    </motion.div>
  );
}
