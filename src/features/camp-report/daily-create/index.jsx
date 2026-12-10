import { motion, AnimatePresence } from "framer-motion";
import {
  BookOpen,
  Clock,
  ChevronDown,
  X,
  Search,
  FileText,
  Clipboard,
  TrendingUp,
  AlertTriangle,
  Plus,
  Pencil,
  Trash2,
  Image as ImageIcon,
  UserCheck,
  Check,
  CheckCircle,
  Video,
  Bell,
  Calendar,
  Package,
  Award,
  Link,
} from "lucide-react";
import { Card } from "@components/ui/Card";
import { Input } from "@components/ui/Input";
import { formatDateRange, getLocalDateString } from "../../../utils/date";
import { getVideoEmbedUrl, getVideoInfo } from "../../../utils/video";
import { renderFormattedContent } from "@shared/utils/formatText";
import api from "@shared/services/api";

export default function DailyCampReportCreate({
  isModalMode,
  reportTab,
  setReportTab,
  isStepIdValid,
  isStepValid,
  setIsEditMode,
  shouldDisableCampSelection,
  isClassDropdownOpen,
  setIsClassDropdownOpen,
  classSearchQuery,
  setClassSearchQuery,
  isActiveExpanded,
  setIsActiveExpanded,
  isCompletedExpanded,
  setIsCompletedExpanded,
  camps = [],
  report,
  targetClass,
  handleDirectChange,
  newHighlight,
  setNewHighlight,
  openTimeDropdown,
  setOpenTimeDropdown,
  isTimeRangeValid,
  isHighlightFormValid,
  handleAddHighlight,
  editingHighlightId,
  setEditingHighlightId,
  sortedHighlights = [],
  getHighlightIcon,
  handleEditHighlight,
  handleDeleteHighlight,
  hasEnoughHighlights,
  hasEnoughGallery,
  isUploadingImage,
  handleImageFileChange,
  newImageLink,
  setNewImageLink,
  setModalImageLink,
  setModalImageCaption,
  setShowImageModal,
  handleDeleteImage,
  setIsDirty,
  setReport,
  triggerNotification,
  handleInputChange,
  attendanceStatus,
  onTakeAttendance,
}) {
  const handleInsertFormat = (section, field, formatType) => {
    const currentValue = section ? (report[section] ? report[section][field] || "" : "") : report[field] || "";
    let appendStr = "";

    if (formatType === "bullet") {
      appendStr = currentValue.trim() ? "\n• " : "• ";
    } else if (formatType === "number") {
      const count = (currentValue.match(/(\n|^)\d+[-.]/g) || []).length + 1;
      appendStr = currentValue.trim() ? `\n${count}- ` : `${count}- `;
    } else if (formatType === "link") {
      const title = window.prompt("Enter tool or link title (e.g. Chrome Music Lab):", "");
      if (!title) return;
      const url = window.prompt("Enter website URL (e.g. https://musiclab.chromeexperiments.com/):", "https://");
      if (!url || url === "https://") return;

      const linkText = `${title} - ${url}`;
      appendStr = currentValue.trim() ? `\n${linkText}` : linkText;
    }

    const newValue = currentValue + appendStr;
    if (section) {
      handleInputChange(section, field, newValue);
    } else {
      handleDirectChange(field, newValue);
    }
  };

  const renderTextToolbar = (section, field) => (
    <div className="flex items-center gap-1.5 justify-end">
      <button
        type="button"
        onClick={() => handleInsertFormat(section, field, "bullet")}
        className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10.5px] font-bold rounded-lg border border-slate-200/80 transition-all cursor-pointer flex items-center gap-1 active:scale-95 shadow-3xs"
        title="Add bullet list item"
      >
        <span className="text-slate-500 font-extrabold">•</span> Bullet
      </button>
      <button
        type="button"
        onClick={() => handleInsertFormat(section, field, "number")}
        className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10.5px] font-bold rounded-lg border border-slate-200/80 transition-all cursor-pointer flex items-center gap-1 active:scale-95 shadow-3xs"
        title="Add numbered list item"
      >
        <span className="text-slate-500 font-extrabold">1.</span> Number
      </button>
      <button
        type="button"
        onClick={() => handleInsertFormat(section, field, "link")}
        className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 text-[10.5px] font-extrabold rounded-lg border border-blue-200/80 transition-all cursor-pointer flex items-center gap-1.5 active:scale-95 shadow-3xs"
        title="Insert tool or website link"
      >
        <Link className="w-3 h-3 text-blue-600" /> Add Tool Link
      </button>
    </div>
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      className={`grid grid-cols-1 lg:grid-cols-12 gap-8 items-start ${isModalMode ? "flex-1 min-h-0 overflow-hidden pb-4" : ""}`}
    >
      <div className={`lg:col-span-12 ${isModalMode ? "flex flex-col h-full min-h-0 overflow-hidden" : "space-y-3.5 sm:space-y-8"}`}>
        {/* Top Stepper Navigation & Controls */}
        <div className="flex flex-col md:flex-row items-center justify-between w-full max-w-5xl mx-auto gap-2 md:gap-6 px-2 sm:px-4 pt-2 pb-3 md:pb-6 border-b border-slate-100/60">
          {/* Stepper Numbers */}
          <div className="relative flex items-center justify-between flex-1 max-w-3xl w-full mb-4 md:mb-0">
            {/* Connecting Line (Background) */}
            <div className="absolute left-4 right-4 sm:left-6 sm:right-6 top-[14px] sm:top-[16px] -translate-y-1/2 h-[1.5px] bg-slate-100 rounded-full z-0" />

            {/* Connecting Line (Active) */}
            <div
              className="absolute left-4 sm:left-6 top-[14px] sm:top-[16px] -translate-y-1/2 h-[1.5px] bg-gradient-to-r from-[#1865F2] to-[#4F46E5] rounded-full z-0 transition-all duration-500 ease-out"
              style={{
                width: `calc((${["basic", "learned", "timeline", "video", "gallery", "homework", "parent"].indexOf(reportTab)} / 6) * 100}% - ${(["basic", "learned", "timeline", "video", "gallery", "homework", "parent"].indexOf(reportTab) / 6) * 16}px)`,
              }}
            />

            {[
              { id: "basic", label: "Basic Info", step: 1 },
              { id: "learned", label: "What We Learned", step: 2 },
              { id: "timeline", label: "Timeline", step: 3 },
              { id: "video", label: "Highlights Video", step: 4 },
              { id: "gallery", label: "Gallery", step: 5 },
              { id: "homework", label: "Homework", step: 6 },
              { id: "parent", label: "Parent Comms", step: 7 },
            ].map((tab, idx) => {
              const currentIdx = ["basic", "learned", "timeline", "video", "gallery", "homework", "parent"].indexOf(reportTab);
              const isSelected = reportTab === tab.id;
              const isStepValidObj = isStepIdValid(tab.id);
              const isPassed = idx < currentIdx;
              const isPrecedingValid = ["basic", "learned", "timeline", "video", "gallery", "homework", "parent"]
                .slice(0, idx)
                .every((stepId) => isStepIdValid(stepId));
              const isDisableClick = !isSelected && !isPassed && !isPrecedingValid;

              return (
                <div key={tab.id} className="relative z-10 flex flex-col items-center group">
                  <button
                    type="button"
                    disabled={isDisableClick}
                    onClick={() => {
                      if (!isDisableClick) setReportTab(tab.id);
                    }}
                    className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-[10px] sm:text-xs font-black transition-all duration-350 ${
                      isSelected
                        ? "bg-gradient-to-r from-[#1865F2] to-[#4F46E5] text-white shadow-[0_0_0_4px_rgba(24,101,242,0.15)] scale-105"
                        : isPassed
                          ? "bg-[#EFF6FF] text-[#1865F2] border border-blue-150 cursor-pointer hover:bg-[#DBEAFE]"
                          : isPrecedingValid
                            ? "bg-slate-50 border border-slate-200 text-slate-600 cursor-pointer hover:bg-slate-100"
                            : "bg-slate-50 border border-slate-100 text-slate-355 cursor-not-allowed opacity-50"
                    }`}
                  >
                    {isPassed && isStepValidObj ? (
                      <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    ) : (
                      tab.step
                    )}
                  </button>

                  <span
                    className={`absolute -bottom-6 text-[8px] sm:text-[9.5px] uppercase tracking-wider font-extrabold whitespace-nowrap transition-colors duration-300 ${
                      isSelected ? "text-[#1865F2]" : isPassed ? "text-slate-550" : "text-slate-405"
                    } ${!isSelected && !isPassed ? "hidden md:block" : ""}`}
                  >
                    {tab.label}
                  </span>

                  {isSelected && (
                    <div className="absolute -bottom-7 w-1.5 h-1.5 rounded-full bg-[#1865F2] animate-pulse" />
                  )}
                </div>
              );
            })}
          </div>

          {/* Stepper Navigation Buttons */}
          <div className="flex items-center gap-2 shrink-0 pt-4 md:pt-0">
            <button
              type="button"
              disabled={["basic", "learned", "timeline", "video", "gallery", "homework", "parent"].indexOf(reportTab) === 0}
              onClick={() => {
                const steps = ["basic", "learned", "timeline", "video", "gallery", "homework", "parent"];
                const currentIdx = steps.indexOf(reportTab);
                if (currentIdx > 0) setReportTab(steps[currentIdx - 1]);
              }}
              className="px-4 py-2 rounded-lg border border-slate-200/80 bg-white hover:bg-slate-50 font-bold text-xs text-slate-500 hover:text-slate-700 disabled:opacity-40 disabled:pointer-events-none transition-all shadow-3xs"
            >
              Back
            </button>

            {["basic", "learned", "timeline", "video", "gallery", "homework"].includes(reportTab) ? (
              <button
                type="button"
                disabled={!isStepValid()}
                onClick={() => {
                  const steps = ["basic", "learned", "timeline", "video", "gallery", "homework", "parent"];
                  const currentIdx = steps.indexOf(reportTab);
                  if (currentIdx < steps.length - 1) setReportTab(steps[currentIdx + 1]);
                }}
                className="px-5 py-2 rounded-lg font-bold text-xs transition-all bg-[#1865F2]/8 text-[#1865F2] hover:bg-[#1865F2]/12 border border-[#1865F2]/20 shadow-sm shadow-[#1865F2]/10 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-40 disabled:pointer-events-none"
              >
                Next Step →
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsEditMode(false)}
                className="px-5 py-2 rounded-lg font-bold text-xs transition-all bg-emerald-500/8 text-emerald-600 hover:bg-emerald-500/12 border border-emerald-500/20 shadow-sm shadow-emerald-500/10 hover:scale-[1.02] active:scale-[0.98]"
              >
                Review Report ✓
              </button>
            )}
          </div>
        </div>

        <div className={isModalMode ? "flex-1 overflow-y-auto px-2 sm:px-4 py-4 min-h-0 space-y-6" : "space-y-8"}>

          {/* Tab 1: Basic Info */}
          {reportTab === "basic" && (
            <motion.div initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
              <Card className="p-6 md:p-8 space-y-6 bg-white border border-slate-100 shadow-xl shadow-slate-100/30 rounded-3xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-to-br from-blue-400/5 to-indigo-400/5 rounded-full blur-3xl pointer-events-none" />
                <div className="flex items-center gap-3 pb-5 border-b border-slate-100">
                  <div className="p-2.5 bg-blue-50 text-[#1865F2] rounded-2xl">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <div className="text-left">
                    <h3 className="text-lg font-black text-[#102A43]">
                      Basic Camp Report Details
                    </h3>
                    <p className="text-xs text-slate-400 font-medium mt-0.5">
                      Specify the camp, date, topic subject, and timing details.
                    </p>
                  </div>
                </div>

                <div className="space-y-5 text-left">
                  {/* Camp Dropdown Field */}
                  <div className="relative">
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center justify-between">
                      <span>
                        Camp <span className="text-red-500 font-black">*</span>
                      </span>
                      {report.className && (
                        <span className="text-[10px] text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full font-bold border border-emerald-100">
                          Selected
                        </span>
                      )}
                    </label>

                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                        <BookOpen className="w-4 h-4" />
                      </div>
                      <button
                        type="button"
                        disabled={shouldDisableCampSelection}
                        onClick={() => {
                          setIsClassDropdownOpen(!isClassDropdownOpen);
                          setClassSearchQuery("");
                        }}
                        className={`w-full flex items-center justify-between bg-slate-50/50 border border-slate-200/80 rounded-2xl pl-10 pr-4 py-3.5 text-left text-sm font-semibold text-slate-800 shadow-3xs transition-all duration-200 ${!shouldDisableCampSelection ? "hover:bg-slate-150/40 cursor-pointer focus:outline-none focus:ring-4 focus:ring-[#1865F2]/10 focus:border-[#1865F2]" : "cursor-default opacity-95"}`}
                      >
                        <span className={`flex items-center flex-wrap gap-2 ${report.className ? "text-slate-800 font-extrabold" : "text-slate-400 font-medium"}`}>
                          {report.className ? (
                            <>
                              <span className="truncate">{report.className}</span>
                              {targetClass && (targetClass.startDate || targetClass.weekStartDate) && (
                                <span className="text-[10px] text-slate-500 font-bold bg-slate-100 px-2 py-0.5 rounded-lg border border-slate-200/50 shrink-0">
                                  {formatDateRange(targetClass.startDate || targetClass.weekStartDate, targetClass.endDate)}
                                </span>
                              )}
                            </>
                          ) : (
                            "Select Camp..."
                          )}
                        </span>
                        {!shouldDisableCampSelection && (
                          <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${isClassDropdownOpen ? "rotate-180 text-[#1865F2]" : ""}`} />
                        )}
                      </button>
                    </div>

                    {/* Dropdown Menu */}
                    <AnimatePresence>
                      {isClassDropdownOpen && (
                        <>
                          <div className="fixed inset-0 z-30" onClick={() => setIsClassDropdownOpen(false)} />
                          <motion.div
                            initial={{ opacity: 0, y: 12, scale: 0.98 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 8, scale: 0.98 }}
                            transition={{ duration: 0.15 }}
                            className="absolute left-0 w-full mt-2.5 z-40 bg-white border border-slate-200 rounded-2xl shadow-xl p-4 max-h-[350px] overflow-y-auto flex flex-col gap-4"
                          >
                            <div className="relative">
                              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#1865F2]/65">
                                <Search className="w-3.5 h-3.5" />
                              </div>
                              <input
                                type="text"
                                placeholder="Search camps..."
                                value={classSearchQuery}
                                onChange={(e) => setClassSearchQuery(e.target.value)}
                                className="w-full pl-9 pr-4 py-2.5 bg-[#1865F2]/5 hover:bg-[#1865F2]/8 border border-[#1865F2]/15 rounded-xl text-xs font-semibold placeholder-slate-400 focus:bg-white focus:border-[#1865F2]/40 focus:ring-2 focus:ring-[#1865F2]/5 outline-none transition-all"
                              />
                              {classSearchQuery && (
                                <button
                                  type="button"
                                  onClick={() => setClassSearchQuery("")}
                                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-655"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>

                            {/* Active / Live Section */}
                            <div>
                              <button
                                type="button"
                                onClick={() => setIsActiveExpanded(!isActiveExpanded)}
                                className="w-full text-left px-2 pb-1.5 text-[10px] font-black text-emerald-600 uppercase tracking-widest border-b border-emerald-50 mb-2 flex items-center justify-between hover:text-emerald-700 transition-colors"
                              >
                                <span className="flex items-center gap-1.5">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                  Active / Live Camps
                                </span>
                                <ChevronDown className={`w-3 h-3 text-emerald-500 transition-transform ${isActiveExpanded ? "rotate-180" : "-rotate-90"}`} />
                              </button>

                              {isActiveExpanded && (() => {
                                const today = new Date().toISOString().split("T")[0];
                                const activeLive = camps.filter(
                                  (cls) =>
                                    (!cls.endDate || cls.endDate >= today) &&
                                    (!classSearchQuery.trim() || cls.name.toLowerCase().includes(classSearchQuery.toLowerCase()))
                                );
                                if (activeLive.length === 0) {
                                  return (
                                    <p className="px-2 py-2 text-xs text-slate-400 italic font-medium">
                                      No matching active camps
                                    </p>
                                  );
                                }
                                return (
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-1.5">
                                    {activeLive.map((cls) => {
                                      const isSelected = report.className.toLowerCase() === cls.name.toLowerCase();
                                      return (
                                        <button
                                          key={cls.id}
                                          type="button"
                                          onClick={() => {
                                            handleDirectChange("className", cls.name, cls.id);
                                            setIsClassDropdownOpen(false);
                                          }}
                                          className={`text-left px-3.5 py-3 rounded-xl text-xs font-bold transition-all flex items-center justify-between border ${
                                            isSelected
                                              ? "bg-blue-50/70 text-[#1865F2] border-blue-200/50 font-black shadow-2xs"
                                              : "text-slate-600 hover:bg-slate-50 border-slate-100 hover:border-slate-200"
                                          }`}
                                        >
                                          <div className="flex flex-col min-w-0 pr-2">
                                            <span className="truncate text-slate-850 font-black">{cls.name}</span>
                                            {(cls.startDate || cls.weekStartDate) && (
                                              <span className="text-[10px] text-slate-400 font-bold mt-0.5">
                                                {formatDateRange(cls.startDate || cls.weekStartDate, cls.endDate)}
                                              </span>
                                            )}
                                          </div>
                                          {isSelected && (
                                            <span className="w-4 h-4 bg-[#1865F2] text-white rounded-full flex items-center justify-center text-[9px] font-black shrink-0 shadow-xs">
                                              ✓
                                            </span>
                                          )}
                                        </button>
                                      );
                                    })}
                                  </div>
                                );
                              })()}
                            </div>

                            {/* Completed Section */}
                            <div>
                              <button
                                type="button"
                                onClick={() => setIsCompletedExpanded(!isCompletedExpanded)}
                                className="w-full text-left px-2 pb-1.5 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 mb-2 flex items-center justify-between hover:text-slate-655 transition-colors"
                              >
                                <span className="flex items-center gap-1.5">
                                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                                  Finished / Completed
                                </span>
                                <ChevronDown className={`w-3 h-3 text-slate-400 transition-transform ${isCompletedExpanded ? "rotate-180" : "-rotate-90"}`} />
                              </button>

                              {isCompletedExpanded && (() => {
                                const today = new Date().toISOString().split("T")[0];
                                const completed = camps.filter(
                                  (cls) =>
                                    cls.endDate &&
                                    cls.endDate < today &&
                                    (!classSearchQuery.trim() || cls.name.toLowerCase().includes(classSearchQuery.toLowerCase()))
                                );
                                if (completed.length === 0) {
                                  return (
                                    <p className="px-2 py-2 text-xs text-slate-400 italic font-medium">
                                      No matching completed camps
                                    </p>
                                  );
                                }
                                return (
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-1.5">
                                    {completed.map((cls) => {
                                      const isSelected = report.className.toLowerCase() === cls.name.toLowerCase();
                                      return (
                                        <button
                                          key={cls.id}
                                          type="button"
                                          onClick={() => {
                                            handleDirectChange("className", cls.name, cls.id);
                                            setIsClassDropdownOpen(false);
                                          }}
                                          className={`text-left px-3.5 py-3 rounded-xl text-xs font-bold transition-all flex items-center justify-between border ${
                                            isSelected
                                              ? "bg-blue-50/70 text-[#1865F2] border-blue-200/50 font-black shadow-2xs"
                                              : "text-slate-650 hover:bg-slate-50 border-slate-100 hover:border-slate-200"
                                          }`}
                                        >
                                          <div className="flex flex-col min-w-0 pr-2">
                                            <span className="truncate text-slate-750 font-black">{cls.name}</span>
                                            {(cls.startDate || cls.weekStartDate) && (
                                              <span className="text-[10px] text-slate-400 font-bold mt-0.5">
                                                {formatDateRange(cls.startDate || cls.weekStartDate, cls.endDate)}
                                              </span>
                                            )}
                                          </div>
                                          {isSelected && (
                                            <span className="w-4 h-4 bg-[#1865F2] text-white rounded-full flex items-center justify-center text-[9px] font-black shrink-0 shadow-xs">
                                              ✓
                                            </span>
                                          )}
                                        </button>
                                      );
                                    })}
                                  </div>
                                );
                              })()}
                            </div>
                          </motion.div>
                        </>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Subject and Date */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div className="space-y-2">
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
                        Subject <span className="text-red-500 font-black">*</span>
                      </label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                          <FileText className="w-4 h-4" />
                        </div>
                        <input
                          type="text"
                          value={report.subject}
                          onChange={(e) => handleDirectChange("subject", e.target.value)}
                          placeholder="e.g. Science - Photosynthesis Lab"
                          className="w-full pl-10 pr-4 py-3 bg-slate-50/50 border border-slate-200 rounded-2xl text-sm font-semibold text-slate-800 placeholder-slate-400 focus:bg-white focus:border-[#1865F2] focus:ring-4 focus:ring-[#1865F2]/10 outline-none transition-all duration-200 shadow-3xs"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
                        Date <span className="text-red-500 font-black">*</span>
                      </label>
                      <Input
                        type="date"
                        value={report.date}
                        min={targetClass?.startDate || undefined}
                        max={targetClass?.endDate && targetClass.endDate < getLocalDateString() ? targetClass.endDate : getLocalDateString()}
                        onChange={(e) => handleDirectChange("date", e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Start Time and End Time */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div className="space-y-2">
                      <label className="block text-xs font-bold text-slate-505 uppercase tracking-wider">
                        Start Time <span className="text-red-500 font-black">*</span>
                      </label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                          <Clock className="w-4 h-4" />
                        </div>
                        <input
                          type="text"
                          value={report.timeStart}
                          onChange={(e) => handleDirectChange("timeStart", e.target.value)}
                          placeholder="e.g. 09:00 AM"
                          className="w-full pl-10 pr-4 py-3 bg-slate-50/50 border border-slate-200 rounded-2xl text-sm font-semibold text-slate-800 placeholder-slate-400 focus:bg-white focus:border-[#1865F2] focus:ring-4 focus:ring-[#1865F2]/10 outline-none transition-all duration-200 shadow-3xs"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="block text-xs font-bold text-slate-505 uppercase tracking-wider">
                        End Time <span className="text-red-500 font-black">*</span>
                      </label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                          <Clock className="w-4 h-4" />
                        </div>
                        <input
                          type="text"
                          value={report.timeEnd}
                          onChange={(e) => handleDirectChange("timeEnd", e.target.value)}
                          placeholder="e.g. 04:00 PM"
                          className="w-full pl-10 pr-4 py-3 bg-slate-50/50 border border-slate-200 rounded-2xl text-sm font-semibold text-slate-800 placeholder-slate-400 focus:bg-white focus:border-[#1865F2] focus:ring-4 focus:ring-[#1865F2]/10 outline-none transition-all duration-200 shadow-3xs"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Attendance Required Warning Banner - only when camp has enrolled students */}
                  {attendanceStatus?.loaded && attendanceStatus?.hasStudents && attendanceStatus?.totalEnrolled > 0 && !attendanceStatus?.isComplete && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-600 flex items-center justify-center shrink-0">
                          <AlertTriangle className="w-5 h-5 stroke-[2.5]" />
                        </div>
                        <div>
                          <h4 className="text-xs font-black text-amber-900 tracking-tight">
                            Attendance Required for {report.date}
                          </h4>
                          <p className="text-[11px] text-amber-700 font-semibold mt-0.5">
                            Attendance has not been filled for this camp on this date. You must record student attendance before proceeding to create the daily report.
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={onTakeAttendance}
                        className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm hover:scale-[1.02] active:scale-[0.98] cursor-pointer shrink-0 flex items-center gap-1.5"
                      >
                        <UserCheck className="w-4 h-4" />
                        <span>Take Attendance Now →</span>
                      </button>
                    </motion.div>
                  )}

                  {/* Attendance Recorded Success Banner */}
                  {attendanceStatus?.loaded && attendanceStatus?.hasStudents && attendanceStatus?.totalEnrolled > 0 && attendanceStatus?.isComplete && (
                    <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200/60 flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-600 flex items-center justify-center">
                          <CheckCircle className="w-4 h-4 stroke-[2.5]" />
                        </div>
                        <div>
                          <span className="text-xs font-bold text-emerald-800">
                            Attendance Recorded for this Session
                          </span>
                          <span className="text-[10px] text-emerald-600 ml-2 font-semibold">
                            ({attendanceStatus.markedCount} / {attendanceStatus.totalEnrolled || attendanceStatus.markedCount} students marked)
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={onTakeAttendance}
                        className="text-[11px] font-bold text-emerald-700 hover:underline cursor-pointer"
                      >
                        View / Edit Attendance
                      </button>
                    </div>
                  )}
                </div>
              </Card>
            </motion.div>
          )}

          {/* Tab 2: What We Learned */}
          {reportTab === "learned" && (
            <motion.div initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
              <Card className="p-6 md:p-8 space-y-5 bg-white border border-slate-100 shadow-xl shadow-slate-100/30 rounded-3xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full blur-2xl pointer-events-none" />
                <div className="flex items-center gap-3 pb-5 border-b border-slate-100">
                  <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-2xl">
                    <Clipboard className="w-5 h-5" />
                  </div>
                  <div className="text-left">
                    <h3 className="text-lg font-black text-[#102A43]">
                      What We Learned Today
                    </h3>
                    <p className="text-xs text-slate-400 font-medium mt-0.5">
                      Describe the topics, concepts, activities, and learning outcomes discussed.
                    </p>
                  </div>
                </div>

                <div className="space-y-2 text-left">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                      <span>
                        Summary Content <span className="text-red-500 font-black">*</span>
                      </span>
                      <span className={`text-[10px] font-bold bg-slate-100 px-2 py-0.5 rounded ${report.whatWeLearned?.length >= 570 ? "text-red-600 bg-red-50 border border-red-100" : "text-slate-405"}`}>
                        {(report.whatWeLearned || "").length} / 600 chars
                      </span>
                    </label>
                    {renderTextToolbar(null, "whatWeLearned")}
                  </div>
                  <textarea
                    value={report.whatWeLearned}
                    onChange={(e) => handleDirectChange("whatWeLearned", e.target.value)}
                    maxLength={600}
                    rows={8}
                    placeholder="Today students learned about..."
                    className="w-full p-4 bg-slate-50/50 border border-slate-200 rounded-2xl text-sm focus:outline-none focus:bg-white focus:ring-4 focus:ring-[#1865F2]/10 focus:border-[#1865F2] transition-all resize-none font-medium leading-relaxed shadow-3xs"
                  />
                </div>
              </Card>
            </motion.div>
          )}

          {/* Tab 3: Timeline Moments */}
          {reportTab === "timeline" && (
            <motion.div initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
              <Card className="p-6 md:p-8 space-y-5 bg-white border border-slate-100 shadow-xl shadow-slate-100/30 rounded-3xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/5 rounded-full blur-2xl pointer-events-none" />
                <div className="flex items-center justify-between pb-5 border-b border-slate-100">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-amber-50 text-amber-600 rounded-2xl">
                      <TrendingUp className="w-5 h-5" />
                    </div>
                    <div className="text-left">
                      <h3 className="text-lg font-black text-[#102A43]">
                        Camp Highlights & Timeline
                      </h3>
                      <p className="text-xs text-slate-400 font-medium mt-0.5">
                        List key highlights or moments of achievement in timeline order.
                      </p>
                    </div>
                  </div>
                  {!hasEnoughHighlights && (
                    <span className="text-[11px] font-extrabold text-rose-600 bg-rose-50/55 hover:bg-rose-50 border border-rose-150/60 px-3 py-1.5 rounded-2xl shadow-3xs flex items-center gap-2 transition-all duration-300">
                      <AlertTriangle className="w-3.5 h-3.5 text-rose-500 animate-bounce" />
                      <span>Must add 3 highlights ({report.highlights.length}/3)</span>
                    </span>
                  )}
                </div>

                {/* Form to add highlights */}
                <div className="bg-slate-50/60 p-5 rounded-2xl border border-slate-200/50 space-y-4 shadow-3xs">
                  <p className="text-xs font-black text-[#102A43] uppercase tracking-wide flex items-center gap-1.5 text-left">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping" />
                    Create Timeline Moment
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-left">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-0.5">
                        <span>Title</span>
                        <span className="text-red-500 font-black">*</span>
                      </label>
                      <input
                        type="text"
                        placeholder="Moment Title"
                        value={newHighlight.title}
                        onChange={(e) =>
                          setNewHighlight((prev) => ({
                            ...prev,
                            title: e.target.value,
                          }))
                        }
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-550/10 focus:border-blue-500 font-semibold"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-0.5">
                        <span>Start Time</span>
                        <span className="text-red-500 font-black">*</span>
                      </label>
                      <div className="flex items-center bg-white border border-slate-200 rounded-xl px-2 py-1.5 focus-within:ring-2 focus-within:ring-blue-550/10 focus-within:border-blue-500 transition-all w-full h-[38px]">
                        <div className="relative grow flex items-center justify-center">
                          <button
                            type="button"
                            onClick={() => setOpenTimeDropdown(openTimeDropdown === "startHour" ? null : "startHour")}
                            className="w-full flex items-center justify-between bg-transparent text-xs font-semibold focus:outline-none cursor-pointer pr-1 text-slate-700 h-[26px]"
                          >
                            <span>{newHighlight.startHour || "HH"}</span>
                            <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-0.5" />
                          </button>
                          <AnimatePresence>
                            {openTimeDropdown === "startHour" && (
                              <>
                                <div className="fixed inset-0 z-30" onClick={() => setOpenTimeDropdown(null)} />
                                <motion.div
                                  initial={{ opacity: 0, y: 8, scale: 0.95 }}
                                  animate={{ opacity: 1, y: 0, scale: 1 }}
                                  exit={{ opacity: 0, y: 8, scale: 0.95 }}
                                  transition={{ duration: 0.15 }}
                                  className="absolute left-1/2 -translate-x-1/2 mt-2 w-20 z-40 bg-white border border-slate-200 rounded-xl shadow-lg max-h-48 overflow-y-auto p-1 flex flex-col gap-0.5"
                                  style={{ top: "100%" }}
                                >
                                  {Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, "0")).map((h) => (
                                    <button
                                      key={h}
                                      type="button"
                                      onClick={() => {
                                        setNewHighlight((prev) => ({ ...prev, startHour: h }));
                                        setOpenTimeDropdown(null);
                                      }}
                                      className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                        newHighlight.startHour === h ? "bg-blue-50 text-[#1865F2]" : "text-slate-600 hover:bg-slate-50"
                                      }`}
                                    >
                                      {h}
                                    </button>
                                  ))}
                                </motion.div>
                              </>
                            )}
                          </AnimatePresence>
                        </div>
                        <span className="text-slate-400 font-bold text-[11px] px-0.5">:</span>
                        <div className="relative grow flex items-center justify-center">
                          <button
                            type="button"
                            onClick={() => setOpenTimeDropdown(openTimeDropdown === "startMinute" ? null : "startMinute")}
                            className="w-full flex items-center justify-between bg-transparent text-xs font-semibold focus:outline-none cursor-pointer pr-1 text-slate-700 h-[26px]"
                          >
                            <span>{newHighlight.startMinute || "MM"}</span>
                            <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-0.5" />
                          </button>
                          <AnimatePresence>
                            {openTimeDropdown === "startMinute" && (
                              <>
                                <div className="fixed inset-0 z-30" onClick={() => setOpenTimeDropdown(null)} />
                                <motion.div
                                  initial={{ opacity: 0, y: 8, scale: 0.95 }}
                                  animate={{ opacity: 1, y: 0, scale: 1 }}
                                  exit={{ opacity: 0, y: 8, scale: 0.95 }}
                                  transition={{ duration: 0.15 }}
                                  className="absolute left-1/2 -translate-x-1/2 mt-2 w-20 z-40 bg-white border border-slate-200 rounded-xl shadow-lg max-h-48 overflow-y-auto p-1 flex flex-col gap-0.5"
                                  style={{ top: "100%" }}
                                >
                                  {Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0")).map((m) => (
                                    <button
                                      key={m}
                                      type="button"
                                      onClick={() => {
                                        setNewHighlight((prev) => ({ ...prev, startMinute: m }));
                                        setOpenTimeDropdown(null);
                                      }}
                                      className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                        newHighlight.startMinute === m ? "bg-blue-50 text-[#1865F2]" : "text-slate-600 hover:bg-slate-50"
                                      }`}
                                    >
                                      {m}
                                    </button>
                                  ))}
                                </motion.div>
                              </>
                            )}
                          </AnimatePresence>
                        </div>
                        <span className="w-[1px] h-4 bg-slate-200 mx-1.5" />
                        <div className="relative grow flex items-center justify-center">
                          <button
                            type="button"
                            onClick={() => setOpenTimeDropdown(openTimeDropdown === "startPeriod" ? null : "startPeriod")}
                            className="w-full flex items-center justify-between bg-transparent text-xs font-bold text-[#1865F2] focus:outline-none cursor-pointer pr-1 h-[26px]"
                          >
                            <span>{newHighlight.startPeriod || "AM/PM"}</span>
                            <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-0.5" />
                          </button>
                          <AnimatePresence>
                            {openTimeDropdown === "startPeriod" && (
                              <>
                                <div className="fixed inset-0 z-30" onClick={() => setOpenTimeDropdown(null)} />
                                <motion.div
                                  initial={{ opacity: 0, y: 8, scale: 0.95 }}
                                  animate={{ opacity: 1, y: 0, scale: 1 }}
                                  exit={{ opacity: 0, y: 8, scale: 0.95 }}
                                  transition={{ duration: 0.15 }}
                                  className="absolute left-1/2 -translate-x-1/2 mt-2 w-20 z-40 bg-white border border-slate-200 rounded-xl shadow-lg p-1 flex flex-col gap-0.5"
                                  style={{ top: "100%" }}
                                >
                                  {["AM", "PM"].map((p) => (
                                    <button
                                      key={p}
                                      type="button"
                                      onClick={() => {
                                        setNewHighlight((prev) => ({ ...prev, startPeriod: p }));
                                        setOpenTimeDropdown(null);
                                      }}
                                      className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                        newHighlight.startPeriod === p ? "bg-blue-50 text-[#1865F2]" : "text-slate-600 hover:bg-slate-50"
                                      }`}
                                    >
                                      {p}
                                    </button>
                                  ))}
                                </motion.div>
                              </>
                            )}
                          </AnimatePresence>
                        </div>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-0.5">
                        <span>End Time</span>
                        <span className="text-red-500 font-black">*</span>
                      </label>
                      <div className="flex items-center bg-white border border-slate-200 rounded-xl px-2 py-1.5 focus-within:ring-2 focus-within:ring-blue-550/10 focus-within:border-blue-500 transition-all w-full h-[38px]">
                        <div className="relative grow flex items-center justify-center">
                          <button
                            type="button"
                            onClick={() => setOpenTimeDropdown(openTimeDropdown === "endHour" ? null : "endHour")}
                            className="w-full flex items-center justify-between bg-transparent text-xs font-semibold focus:outline-none cursor-pointer pr-1 text-slate-700 h-[26px]"
                          >
                            <span>{newHighlight.endHour || "HH"}</span>
                            <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-0.5" />
                          </button>
                          <AnimatePresence>
                            {openTimeDropdown === "endHour" && (
                              <>
                                <div className="fixed inset-0 z-30" onClick={() => setOpenTimeDropdown(null)} />
                                <motion.div
                                  initial={{ opacity: 0, y: 8, scale: 0.95 }}
                                  animate={{ opacity: 1, y: 0, scale: 1 }}
                                  exit={{ opacity: 0, y: 8, scale: 0.95 }}
                                  transition={{ duration: 0.15 }}
                                  className="absolute left-1/2 -translate-x-1/2 mt-2 w-20 z-40 bg-white border border-slate-200 rounded-xl shadow-lg max-h-48 overflow-y-auto p-1 flex flex-col gap-0.5"
                                  style={{ top: "100%" }}
                                >
                                  {Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, "0")).map((h) => (
                                    <button
                                      key={h}
                                      type="button"
                                      onClick={() => {
                                        setNewHighlight((prev) => ({ ...prev, endHour: h }));
                                        setOpenTimeDropdown(null);
                                      }}
                                      className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                        newHighlight.endHour === h ? "bg-blue-50 text-[#1865F2]" : "text-slate-600 hover:bg-slate-50"
                                      }`}
                                    >
                                      {h}
                                    </button>
                                  ))}
                                </motion.div>
                              </>
                            )}
                          </AnimatePresence>
                        </div>
                        <span className="text-slate-400 font-bold text-[11px] px-0.5">:</span>
                        <div className="relative grow flex items-center justify-center">
                          <button
                            type="button"
                            onClick={() => setOpenTimeDropdown(openTimeDropdown === "endMinute" ? null : "endMinute")}
                            className="w-full flex items-center justify-between bg-transparent text-xs font-semibold focus:outline-none cursor-pointer pr-1 text-slate-700 h-[26px]"
                          >
                            <span>{newHighlight.endMinute || "MM"}</span>
                            <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-0.5" />
                          </button>
                          <AnimatePresence>
                            {openTimeDropdown === "endMinute" && (
                              <>
                                <div className="fixed inset-0 z-30" onClick={() => setOpenTimeDropdown(null)} />
                                <motion.div
                                  initial={{ opacity: 0, y: 8, scale: 0.95 }}
                                  animate={{ opacity: 1, y: 0, scale: 1 }}
                                  exit={{ opacity: 0, y: 8, scale: 0.95 }}
                                  transition={{ duration: 0.15 }}
                                  className="absolute left-1/2 -translate-x-1/2 mt-2 w-20 z-40 bg-white border border-slate-200 rounded-xl shadow-lg max-h-48 overflow-y-auto p-1 flex flex-col gap-0.5"
                                  style={{ top: "100%" }}
                                >
                                  {Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0")).map((m) => (
                                    <button
                                      key={m}
                                      type="button"
                                      onClick={() => {
                                        setNewHighlight((prev) => ({ ...prev, endMinute: m }));
                                        setOpenTimeDropdown(null);
                                      }}
                                      className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                        newHighlight.endMinute === m ? "bg-blue-50 text-[#1865F2]" : "text-slate-600 hover:bg-slate-50"
                                      }`}
                                    >
                                      {m}
                                    </button>
                                  ))}
                                </motion.div>
                              </>
                            )}
                          </AnimatePresence>
                        </div>
                        <span className="w-[1px] h-4 bg-slate-200 mx-1.5" />
                        <div className="relative grow flex items-center justify-center">
                          <button
                            type="button"
                            onClick={() => setOpenTimeDropdown(openTimeDropdown === "endPeriod" ? null : "endPeriod")}
                            className="w-full flex items-center justify-between bg-transparent text-xs font-bold text-[#1865F2] focus:outline-none cursor-pointer pr-1 h-[26px]"
                          >
                            <span>{newHighlight.endPeriod || "AM/PM"}</span>
                            <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-0.5" />
                          </button>
                          <AnimatePresence>
                            {openTimeDropdown === "endPeriod" && (
                              <>
                                <div className="fixed inset-0 z-30" onClick={() => setOpenTimeDropdown(null)} />
                                <motion.div
                                  initial={{ opacity: 0, y: 8, scale: 0.95 }}
                                  animate={{ opacity: 1, y: 0, scale: 1 }}
                                  exit={{ opacity: 0, y: 8, scale: 0.95 }}
                                  transition={{ duration: 0.15 }}
                                  className="absolute left-1/2 -translate-x-1/2 mt-2 w-20 z-40 bg-white border border-slate-200 rounded-xl shadow-lg p-1 flex flex-col gap-0.5"
                                  style={{ top: "100%" }}
                                >
                                  {["AM", "PM"].map((p) => (
                                    <button
                                      key={p}
                                      type="button"
                                      onClick={() => {
                                        setNewHighlight((prev) => ({ ...prev, endPeriod: p }));
                                        setOpenTimeDropdown(null);
                                      }}
                                      className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                        newHighlight.endPeriod === p ? "bg-blue-50 text-[#1865F2]" : "text-slate-600 hover:bg-slate-50"
                                      }`}
                                    >
                                      {p}
                                    </button>
                                  ))}
                                </motion.div>
                              </>
                            )}
                          </AnimatePresence>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {!isTimeRangeValid && (
                  <div className="text-[10px] font-bold text-red-650 bg-red-50 px-3 py-2 rounded-xl border border-red-150 flex items-center gap-1.5 text-left">
                    <span>⚠️</span> Start time must be earlier than End time
                  </div>
                )}

                <div className="space-y-1 text-left">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                    <span>
                      Description <span className="text-red-500 font-black">*</span>{" "}
                      <span className="text-[9px] text-slate-450 normal-case ml-1.5 font-medium">(must be more than 10 words)</span>
                    </span>
                    {newHighlight.description?.trim().split(/\s+/).filter(Boolean).length > 0 && newHighlight.description.trim().split(/\s+/).filter(Boolean).length <= 10 && (
                      <span className="text-[9px] text-red-500 font-bold font-sans">
                        Must be more than 10 words ({newHighlight.description.trim().split(/\s+/).filter(Boolean).length}/11)
                      </span>
                    )}
                  </label>
                  <input
                    type="text"
                    placeholder="Describe the moment / classroom activity..."
                    value={newHighlight.description}
                    onChange={(e) =>
                      setNewHighlight((prev) => ({
                        ...prev,
                        description: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-550/10 focus:border-blue-500 font-semibold"
                  />
                </div>

                <div className="flex items-center gap-2 justify-start">
                  <button
                    type="button"
                    disabled={!isHighlightFormValid}
                    onClick={handleAddHighlight}
                    className="flex items-center gap-1.5 bg-[#102A43] hover:bg-slate-800 text-white font-extrabold text-xs px-4.5 py-2.5 rounded-xl transition-all shadow-sm active:translate-y-0 hover:-translate-y-0.5 disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
                  >
                    {editingHighlightId ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        Save Changes
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" />
                        Insert Moment
                      </>
                    )}
                  </button>
                  {editingHighlightId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingHighlightId(null);
                        setNewHighlight({
                          title: "",
                          description: "",
                          iconType: "sparkles",
                          startHour: "",
                          startMinute: "",
                          startPeriod: "",
                          endHour: "",
                          endMinute: "",
                          endPeriod: "",
                        });
                      }}
                      className="flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs px-4.5 py-2.5 rounded-xl transition-all shadow-sm cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>

                {/* List of current highlights */}
                <div className="space-y-3 pt-2">
                  {sortedHighlights.map((h) => (
                    <div
                      key={h.id}
                      className="flex items-start justify-between p-4 bg-white border border-slate-200/60 rounded-2xl shadow-3xs hover:shadow-xs hover:border-slate-300/60 transition-all group"
                    >
                      <div className="flex gap-3.5">
                        <div className="p-2 bg-slate-50 border border-slate-100 rounded-xl h-fit shadow-3xs">
                          {getHighlightIcon(h.iconType)}
                        </div>
                        <div className="text-left">
                          <p className="font-extrabold text-[#102A43] text-sm flex items-center gap-2">
                            {h.title}
                            <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full shrink-0">
                              {h.time}
                            </span>
                          </p>
                          <p className="text-xs text-slate-500 mt-1 leading-relaxed font-medium">
                            {h.description}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0 ml-4">
                        <button
                          type="button"
                          onClick={() => handleEditHighlight(h)}
                          className={`p-2 hover:bg-blue-50 rounded-xl transition-all border border-slate-200/50 hover:border-blue-200 cursor-pointer ${
                            editingHighlightId === h.id ? "bg-blue-50 text-[#1865F2] border-blue-200" : "text-slate-400 hover:text-[#1865F2]"
                          }`}
                          title="Edit Moment"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteHighlight(h.id)}
                          className="p-2 hover:bg-red-50 text-slate-400 hover:text-red-650 rounded-xl transition-all border border-slate-200/50 hover:border-red-200 cursor-pointer"
                          title="Delete Moment"
                        >
                          <Trash2 className="w-3.5 h-3.5 text-red-500" />
                        </button>
                      </div>
                    </div>
                  ))}
                  {report.highlights.length === 0 && (
                    <div className="text-center py-8 text-slate-400 text-xs italic font-medium bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                      No highlight moments added. Create some above.
                    </div>
                  )}
                </div>
              </Card>
            </motion.div>
          )}

          {/* Tab: Highlights Video */}
          {reportTab === "video" && (
            <motion.div initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
              <Card className="p-6 md:p-8 space-y-6 bg-white border border-slate-100 shadow-xl shadow-slate-100/30 rounded-3xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-48 h-48 bg-gradient-to-br from-red-400/5 to-orange-400/5 rounded-full blur-3xl pointer-events-none" />
                <div className="flex items-center gap-3 pb-5 border-b border-slate-100">
                  <div className="p-2.5 bg-red-50 text-red-600 rounded-2xl">
                    <Video className="w-5 h-5" />
                  </div>
                  <div className="text-left">
                    <h3 className="text-lg font-black text-[#102A43]">
                      Camp Highlights Video
                    </h3>
                    <p className="text-xs text-slate-400 font-medium mt-0.5">
                      Provide an optional YouTube video, Shorts, or Google Drive video URL to highlight camp activities.
                    </p>
                  </div>
                </div>

                <div className="space-y-5 text-left">
                  {(() => {
                    const videoInfo = getVideoInfo(report.youtubeUrl);
                    return (
                      <>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
                              Video URL (YouTube or Google Drive) (Optional)
                            </label>
                            {videoInfo && (
                              <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md ${videoInfo.type === 'drive' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/80' : 'bg-rose-50 text-rose-700 border border-rose-200/80'}`}>
                                {videoInfo.label}
                              </span>
                            )}
                          </div>
                          <div className="relative">
                            <input
                              type="url"
                              value={report.youtubeUrl || ""}
                              onChange={(e) => handleDirectChange("youtubeUrl", e.target.value)}
                              placeholder="https://www.youtube.com/watch?v=... or https://drive.google.com/file/d/.../view"
                              className="w-full p-3.5 bg-slate-50/55 border border-slate-200 rounded-2xl text-xs focus:outline-none focus:bg-white focus:ring-4 focus:ring-blue-500/10 focus:border-blue-550 transition-all shadow-3xs font-semibold"
                            />
                            {report.youtubeUrl && (
                              <button
                                type="button"
                                onClick={() => handleDirectChange("youtubeUrl", "")}
                                className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1.5 hover:bg-slate-100 text-slate-400 hover:text-slate-600 rounded-lg transition-all"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                          {videoInfo?.type === 'drive' && (
                            <p className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1.5 pl-1">
                              <CheckCircle className="w-3.5 h-3.5 shrink-0" />
                              Google Drive video ready! Ensure the file sharing is set to &quot;Anyone with the link can view&quot;.
                            </p>
                          )}
                        </div>

                        <div className="space-y-2">
                          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
                            Video Description (Optional)
                          </label>
                          <textarea
                            rows={3}
                            value={report.youtubeDescription || ""}
                            onChange={(e) => handleDirectChange("youtubeDescription", e.target.value)}
                            placeholder="Add a short caption or explanation about this video..."
                            className="w-full p-3.5 bg-slate-50/55 border border-slate-200 rounded-2xl text-xs focus:outline-none focus:bg-white focus:ring-4 focus:ring-blue-500/10 focus:border-blue-550 transition-all shadow-3xs font-medium resize-none"
                          />
                        </div>

                        {report.youtubeUrl && getVideoEmbedUrl(report.youtubeUrl) ? (
                          <div className="space-y-3">
                            <div className="flex items-center justify-between">
                              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
                                Video Preview
                              </label>
                              {videoInfo && (
                                <span className="text-[11px] font-bold text-slate-500">
                                  {videoInfo.label}
                                </span>
                              )}
                            </div>
                            <div className="relative aspect-video w-full max-w-2xl rounded-2xl overflow-hidden shadow-md border border-slate-200 bg-slate-900">
                              <iframe
                                src={getVideoEmbedUrl(report.youtubeUrl)}
                                title="Preview Video Player"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                                className="absolute inset-0 w-full h-full border-0"
                              />
                            </div>
                          </div>
                        ) : report.youtubeUrl ? (
                          <div className="p-3.5 bg-amber-50 text-amber-700 text-xs font-semibold rounded-2xl border border-amber-200/50 flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4 shrink-0" />
                            Please enter a valid YouTube video/Shorts or Google Drive link (e.g. https://www.youtube.com/watch?v=..., https://youtu.be/..., or https://drive.google.com/file/d/.../view)
                          </div>
                        ) : null}
                      </>
                    );
                  })()}
                </div>
              </Card>
            </motion.div>
          )}

          {/* Tab 4: Photo Gallery */}
          {reportTab === "gallery" && (
            <motion.div initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
              <Card className="p-6 md:p-8 space-y-5 bg-white border border-slate-100 shadow-xl shadow-slate-100/30 rounded-3xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-violet-500/5 rounded-full blur-2xl pointer-events-none" />
                <div className="flex items-center justify-between pb-5 border-b border-slate-100">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-violet-50 text-violet-600 rounded-2xl">
                      <ImageIcon className="w-5 h-5" />
                    </div>
                    <div className="text-left">
                      <h3 className="text-lg font-black text-[#102A43]">
                        Classroom Moments Gallery
                      </h3>
                      <p className="text-xs text-slate-400 font-medium mt-0.5">
                        Add, upload, and label camp photo records to showcase activities.
                      </p>
                    </div>
                  </div>
                  {!hasEnoughGallery && (
                    <span className="text-[11px] font-extrabold text-rose-600 bg-rose-50/50 hover:bg-rose-50 border border-rose-150/60 px-3 py-1.5 rounded-2xl shadow-3xs flex items-center gap-2 transition-all duration-300">
                      <AlertTriangle className="w-3.5 h-3.5 text-rose-500 animate-bounce" />
                      <span>Must add 4 photos ({report.gallery.length}/4)</span>
                    </span>
                  )}
                </div>

                <div className="bg-slate-50/60 p-5 rounded-2xl border border-slate-200/50 space-y-4 shadow-3xs">
                  <p className="text-xs font-black text-[#102A43] uppercase tracking-wide text-left">
                    Add Gallery Photo
                  </p>

                  <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row items-center gap-4 justify-between shadow-3xs hover:border-slate-300 transition-all">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-blue-50 text-[#1865F2] rounded-xl">
                        <ImageIcon className="w-5 h-5" />
                      </div>
                      <div className="text-left">
                        <p className="text-xs font-black text-slate-700">Upload Image Files</p>
                        <p className="text-[10px] text-slate-400 font-medium">
                          PNG, JPG, or GIF up to 1MB (Select up to 8 files)
                        </p>
                      </div>
                    </div>
                    <label className="cursor-pointer bg-[#102A43] hover:bg-slate-800 text-white font-extrabold text-xs px-4 py-2 rounded-xl transition-all shadow-sm flex items-center gap-1 active:translate-y-0 hover:-translate-y-0.5">
                      {isUploadingImage ? "Uploading..." : "Choose Files"}
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={handleImageFileChange}
                        disabled={isUploadingImage}
                      />
                    </label>
                  </div>

                  <div className="text-center text-[10px] font-black text-slate-400 uppercase tracking-widest select-none">
                    Or use a direct link
                  </div>

                  <div className="space-y-3 flex flex-col items-start">
                    <input
                      type="text"
                      placeholder="Or enter direct Image URL (e.g. Unsplash URL)"
                      value={newImageLink}
                      onChange={(e) => setNewImageLink(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500 font-semibold"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newImageLink) {
                          triggerNotification("Please enter an image URL first.");
                          return;
                        }
                        setModalImageLink(newImageLink);
                        setModalImageCaption("Classroom activity");
                        setShowImageModal(true);
                      }}
                      className="flex items-center gap-1.5 bg-[#1865F2] hover:bg-blue-650 text-white font-extrabold text-xs px-4 py-2.5 rounded-xl transition-all shadow-sm active:translate-y-0 hover:-translate-y-0.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Photo
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2">
                  {report.gallery.map((img) => (
                    <div
                      key={img.id}
                      className="relative group rounded-2xl overflow-hidden aspect-square border border-slate-200 bg-slate-50 shadow-sm"
                    >
                      <img src={img.url} alt={img.caption} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                      <button
                        type="button"
                        onClick={() => handleDeleteImage(img.id)}
                        className="absolute top-2 right-2 p-1.5 bg-red-650/90 hover:bg-red-700 text-white rounded-lg shadow-md transition-all z-10 cursor-pointer"
                        title="Delete image"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/95 via-black/80 to-transparent p-2 pt-6">
                        <input
                          type="text"
                          value={img.caption}
                          onChange={(e) => {
                            setIsDirty(true);
                            setReport((prev) => ({
                              ...prev,
                              gallery: (prev.gallery || []).map((g) => (g.id === img.id ? { ...g, caption: e.target.value } : g)),
                            }));
                          }}
                          className="w-full bg-transparent text-[10px] text-white font-extrabold border-b border-transparent hover:border-white/50 focus:border-white focus:outline-none px-0.5 pb-0.5 text-left truncate"
                          title="Click to rename photo"
                          placeholder="Rename photo..."
                        />
                        <div className="flex items-center gap-1.5 mt-1 select-none">
                          <a
                            href={img.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[8px] text-slate-350 hover:text-white hover:underline truncate max-w-[80%]"
                            title={img.url}
                          >
                            {img.url}
                          </a>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(img.url);
                              triggerNotification("Image link copied to clipboard!");
                            }}
                            className="text-[8px] text-blue-400 hover:text-blue-300 font-extrabold shrink-0 cursor-pointer"
                          >
                            Copy
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                  {report.gallery.length === 0 && (
                    <div className="col-span-4 text-center py-8 text-slate-455 text-xs italic font-medium bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                      No gallery photos added.
                    </div>
                  )}
                </div>
              </Card>
            </motion.div>
          )}

          {/* Tab 5: Homework & Notes */}
          {reportTab === "homework" && (
            <motion.div initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
                {/* Homework & Assignments Editor */}
                <Card className="p-6 md:p-8 space-y-4.5 bg-white border border-slate-100 shadow-xl shadow-slate-100/30 rounded-3xl relative overflow-hidden">
                  <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
                    <div className="p-2 bg-pink-50 text-pink-650 rounded-xl">
                      <FileText className="w-4.5 h-4.5" />
                    </div>
                    <div>
                      <h3 className="font-black text-[#102A43] text-sm">Homework & Assignments</h3>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide">Homework Given</label>
                      <input
                        type="text"
                        value={report.homework.title}
                        onChange={(e) => handleInputChange("homework", "title", e.target.value)}
                        placeholder="Homework Title"
                        className="w-full px-3.5 py-2.5 bg-slate-50/50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:bg-white focus:ring-4 focus:ring-blue-500/10 focus:border-blue-550 font-semibold transition-all shadow-3xs"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide">Submission Due Date</label>
                      <Input
                        type="date"
                        value={report.homework.dueDate}
                        onChange={(e) => handleInputChange("homework", "dueDate", e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide">Detailed Instructions</label>
                      <textarea
                        value={report.homework.instructions}
                        onChange={(e) => handleInputChange("homework", "instructions", e.target.value)}
                        rows={4}
                        placeholder="Instructions for home preparation..."
                        className="w-full p-3 bg-slate-50/50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:bg-white focus:ring-4 focus:ring-blue-550/10 focus:border-blue-500 transition-all resize-none shadow-3xs font-medium"
                      />
                    </div>
                  </div>
                </Card>

                {/* Teacher Notes Editor */}
                <Card className="p-6 md:p-8 space-y-4.5 bg-white border border-slate-100 shadow-xl shadow-slate-100/30 rounded-3xl relative overflow-hidden">
                  <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
                    <div className="p-2 bg-rose-50 text-rose-650 rounded-xl">
                      <UserCheck className="w-4.5 h-4.5" />
                    </div>
                    <div>
                      <h3 className="font-black text-[#102A43] text-sm">Teacher Notes & Observations</h3>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        Student Behavior Observations
                      </label>
                      <textarea
                        value={report.teacherNotes.behavior}
                        onChange={(e) => handleInputChange("teacherNotes", "behavior", e.target.value)}
                        rows={2}
                        className="w-full p-2.5 bg-slate-50/50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:bg-white focus:ring-2 focus:ring-blue-550/10 focus:border-blue-500 transition-all resize-none shadow-3xs font-medium"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        Performance & Learning Insights
                      </label>
                      <textarea
                        value={report.teacherNotes.performance}
                        onChange={(e) => handleInputChange("teacherNotes", "performance", e.target.value)}
                        rows={2}
                        className="w-full p-2.5 bg-slate-50/50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:bg-white focus:ring-2 focus:ring-blue-550/10 focus:border-blue-500 transition-all resize-none shadow-3xs font-medium"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        Special Achievements
                      </label>
                      <textarea
                        value={report.teacherNotes.achievements}
                        onChange={(e) => handleInputChange("teacherNotes", "achievements", e.target.value)}
                        rows={2}
                        className="w-full p-2.5 bg-slate-50/50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:bg-white focus:ring-2 focus:ring-blue-550/10 focus:border-blue-500 transition-all resize-none shadow-3xs font-medium"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        Growth Opportunities
                      </label>
                      <textarea
                        value={report.teacherNotes.improvements}
                        onChange={(e) => handleInputChange("teacherNotes", "improvements", e.target.value)}
                        rows={2}
                        className="w-full p-2.5 bg-slate-50/50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:bg-white focus:ring-2 focus:ring-blue-555/10 focus:border-blue-500 transition-all resize-none shadow-3xs font-medium"
                      />
                    </div>
                  </div>
                </Card>
              </div>
            </motion.div>
          )}

          {/* Tab 6: Parent Comms */}
          {reportTab === "parent" && (
            <motion.div initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
              <Card className="p-6 md:p-8 space-y-6 bg-white border border-slate-100 shadow-xl shadow-slate-100/30 rounded-3xl relative overflow-hidden text-left">
                <div className="absolute top-0 right-0 w-48 h-48 bg-sky-500/5 rounded-full blur-3xl pointer-events-none" />

                {/* 4 Communication Cards Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Card 1: Important Announcements */}
                  <div className="p-5 bg-slate-50/60 border border-slate-200/80 rounded-2xl space-y-3.5 shadow-3xs hover:border-slate-300 transition-colors">
                    <div className="flex items-center justify-between flex-wrap gap-2 pb-2 border-b border-slate-200/60">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 bg-amber-100 text-amber-700 rounded-lg">
                          <Bell className="w-4 h-4" />
                        </div>
                        <span className="text-xs font-black text-[#102A43] uppercase tracking-wider">
                          Important Announcements
                        </span>
                      </div>
                      {renderTextToolbar("parentCommunication", "announcement")}
                    </div>
                    <textarea
                      value={report.parentCommunication.announcement}
                      onChange={(e) => handleInputChange("parentCommunication", "announcement", e.target.value)}
                      rows={4}
                      placeholder={`e.g.\n1- Fractal Art - https://sciencevsmagic.net/...\n2- MediBang - https://medibangpaint.com/\n3- Chrome Music Lab - https://musiclab.chromeexperiments.com/`}
                      className="w-full p-3.5 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-550 transition-all resize-none shadow-3xs font-medium leading-relaxed"
                    />
                    {report.parentCommunication.announcement?.trim() && (
                      <div className="p-3 bg-white/80 border border-slate-200/70 rounded-xl space-y-1">
                        <span className="text-[9.5px] font-black text-slate-400 uppercase tracking-wider block">Live Parent Preview:</span>
                        {renderFormattedContent(report.parentCommunication.announcement, "text-xs text-slate-700")}
                      </div>
                    )}
                  </div>

                  {/* Card 2: Upcoming Events / Outings */}
                  <div className="p-5 bg-slate-50/60 border border-slate-200/80 rounded-2xl space-y-3.5 shadow-3xs hover:border-slate-300 transition-colors">
                    <div className="flex items-center justify-between flex-wrap gap-2 pb-2 border-b border-slate-200/60">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 bg-indigo-100 text-indigo-700 rounded-lg">
                          <Calendar className="w-4 h-4" />
                        </div>
                        <span className="text-xs font-black text-[#102A43] uppercase tracking-wider">
                          Upcoming Events / Outings
                        </span>
                      </div>
                      {renderTextToolbar("parentCommunication", "upcomingEvent")}
                    </div>
                    <textarea
                      value={report.parentCommunication.upcomingEvent}
                      onChange={(e) => handleInputChange("parentCommunication", "upcomingEvent", e.target.value)}
                      rows={4}
                      placeholder="e.g. Field trip on Friday! Please bring signed consent forms."
                      className="w-full p-3.5 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-550 transition-all resize-none shadow-3xs font-medium leading-relaxed"
                    />
                    {report.parentCommunication.upcomingEvent?.trim() && (
                      <div className="p-3 bg-white/80 border border-slate-200/70 rounded-xl space-y-1">
                        <span className="text-[9.5px] font-black text-slate-400 uppercase tracking-wider block">Live Parent Preview:</span>
                        {renderFormattedContent(report.parentCommunication.upcomingEvent, "text-xs text-slate-700")}
                      </div>
                    )}
                  </div>

                  {/* Card 3: Materials to Bring Next Camp */}
                  <div className="p-5 bg-slate-50/60 border border-slate-200/80 rounded-2xl space-y-3.5 shadow-3xs hover:border-slate-300 transition-colors">
                    <div className="flex items-center justify-between flex-wrap gap-2 pb-2 border-b border-slate-200/60">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 bg-emerald-100 text-emerald-700 rounded-lg">
                          <Package className="w-4 h-4" />
                        </div>
                        <span className="text-xs font-black text-[#102A43] uppercase tracking-wider">
                          Materials to Bring Next Camp
                        </span>
                      </div>
                      {renderTextToolbar("parentCommunication", "materialsNeeded")}
                    </div>
                    <textarea
                      value={report.parentCommunication.materialsNeeded}
                      onChange={(e) => handleInputChange("parentCommunication", "materialsNeeded", e.target.value)}
                      rows={4}
                      placeholder="e.g. 1- USB Flash Drive&#10;2- Notebook & Pen"
                      className="w-full p-3.5 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-550 transition-all resize-none shadow-3xs font-medium leading-relaxed"
                    />
                    {report.parentCommunication.materialsNeeded?.trim() && (
                      <div className="p-3 bg-white/80 border border-slate-200/70 rounded-xl space-y-1">
                        <span className="text-[9.5px] font-black text-slate-400 uppercase tracking-wider block">Live Parent Preview:</span>
                        {renderFormattedContent(report.parentCommunication.materialsNeeded, "text-xs text-slate-700")}
                      </div>
                    )}
                  </div>

                  {/* Card 4: Exams & Test Reminders */}
                  <div className="p-5 bg-slate-50/60 border border-slate-200/80 rounded-2xl space-y-3.5 shadow-3xs hover:border-slate-300 transition-colors">
                    <div className="flex items-center justify-between flex-wrap gap-2 pb-2 border-b border-slate-200/60">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 bg-purple-100 text-purple-700 rounded-lg">
                          <Award className="w-4 h-4" />
                        </div>
                        <span className="text-xs font-black text-[#102A43] uppercase tracking-wider">
                          Exams & Test Reminders
                        </span>
                      </div>
                      {renderTextToolbar("parentCommunication", "examReminder")}
                    </div>
                    <textarea
                      value={report.parentCommunication.examReminder}
                      onChange={(e) => handleInputChange("parentCommunication", "examReminder", e.target.value)}
                      rows={4}
                      placeholder="e.g. Final project demonstration next Wednesday!"
                      className="w-full p-3.5 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-550 transition-all resize-none shadow-3xs font-medium leading-relaxed"
                    />
                    {report.parentCommunication.examReminder?.trim() && (
                      <div className="p-3 bg-white/80 border border-slate-200/70 rounded-xl space-y-1">
                        <span className="text-[9.5px] font-black text-slate-400 uppercase tracking-wider block">Live Parent Preview:</span>
                        {renderFormattedContent(report.parentCommunication.examReminder, "text-xs text-slate-700")}
                      </div>
                    )}
                  </div>

                  {/* Card 5: Downloadable PDF Files & Resources */}
                  <div className="lg:col-span-2 p-5 bg-[#1865F2]/5 border border-[#1865F2]/20 rounded-2xl space-y-4 shadow-3xs text-left">
                    <div className="flex items-center justify-between flex-wrap gap-2 pb-2 border-b border-[#1865F2]/10">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 bg-[#1865F2] text-white rounded-lg shadow-2xs">
                          <FileText className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="text-xs font-black text-[#102A43] uppercase tracking-wider block">
                            Files
                          </span>
                          <span className="text-[10px] text-slate-500 font-semibold">
                            Upload guides, worksheets, syllabus, or certificates for parents to view and download.
                          </span>
                        </div>
                      </div>
                      <label className="px-3.5 py-2 bg-[#1865F2] hover:bg-blue-600 text-white font-black text-xs rounded-xl shadow-xs transition-all cursor-pointer flex items-center gap-1.5 active:scale-95">
                        <Plus className="w-4 h-4" />
                        <span>Upload Document</span>
                        <input
                          type="file"
                          onChange={async (e) => {
                            const files = Array.from(e.target.files || []);
                            if (files.length === 0) return;
                            for (const file of files) {
                              try {
                                let fileUrl = '';
                                try {
                                  const uploaded = await api.post('/teacher/upload', (() => {
                                    const fd = new FormData();
                                    fd.append('file', file);
                                    return fd;
                                  })(), { headers: { 'Content-Type': 'multipart/form-data' } });
                                  if (uploaded?.data && (uploaded.data.url || uploaded.data.file_url)) {
                                    fileUrl = uploaded.data.url || uploaded.data.file_url;
                                  }
                                } catch (err) {
                                  console.warn("Server upload failed, using local FileReader URL", err);
                                }
                                if (!fileUrl) {
                                  fileUrl = await new Promise((res) => {
                                    const r = new FileReader();
                                    r.onloadend = () => res(r.result);
                                    r.readAsDataURL(file);
                                  });
                                }
                                const newPdfObj = {
                                  id: 'pdf_' + Date.now() + Math.random().toString(36).substring(2, 5),
                                  name: file.name,
                                  url: fileUrl,
                                  size: (file.size / 1024).toFixed(1) + ' KB',
                                  type: file.type || 'application/pdf',
                                };
                                const currentPdfs = report.parentCommunication?.pdf_files || report.pdf_files || [];
                                const updatedList = [...currentPdfs, newPdfObj];
                                handleInputChange("parentCommunication", "pdf_files", updatedList);
                                handleDirectChange("pdf_files", updatedList);
                                setIsDirty(true);
                              } catch (err) {
                                console.error("PDF upload error:", err);
                              }
                            }
                            e.target.value = '';
                          }}
                          className="hidden"
                        />
                      </label>
                    </div>

                    {/* PDF File List */}
                    {(report.parentCommunication?.pdf_files || report.pdf_files || []).length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                        {(report.parentCommunication?.pdf_files || report.pdf_files || []).map((fileObj, idx) => (
                          <div
                            key={fileObj.id || idx}
                            className="p-3 bg-white border border-slate-200/80 rounded-xl flex items-center justify-between gap-3 shadow-3xs group hover:border-[#1865F2]/40 transition-all"
                          >
                            <div className="flex items-center gap-2.5 min-w-0 flex-1">
                              <div className="w-8 h-8 rounded-lg bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center shrink-0 font-black text-[10px]">
                                FILE
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-bold text-slate-800 truncate" title={fileObj.name}>
                                  {fileObj.name || `Resource File ${idx + 1}`}
                                </p>
                                {fileObj.size && (
                                  <span className="text-[9.5px] font-semibold text-slate-400 block">
                                    {fileObj.size}
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <a
                                href={fileObj.url || fileObj}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-1.5 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors text-[10px] font-bold flex items-center gap-1"
                                title="View Document"
                              >
                                <FileText className="w-3.5 h-3.5" />
                                <span>View</span>
                              </a>
                              <button
                                type="button"
                                onClick={() => {
                                  const currentPdfs = report.parentCommunication?.pdf_files || report.pdf_files || [];
                                  const filtered = currentPdfs.filter((_, i) => i !== idx);
                                  handleInputChange("parentCommunication", "pdf_files", filtered);
                                  handleDirectChange("pdf_files", filtered);
                                  setIsDirty(true);
                                }}
                                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                                title="Delete File"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="p-4 bg-white/60 border border-dashed border-slate-200 rounded-xl text-center">
                        <p className="text-xs font-semibold text-slate-400">
                          No resource files attached yet. Click "Upload Document" above to add worksheets, syllabus, or guides.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            </motion.div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
