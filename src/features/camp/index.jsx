import { useState, useMemo } from "react";
import { Clock, Edit, Trash, Plus, Calendar, Users, BarChart2, ChevronDown, ChevronUp, Layers } from "lucide-react";
import { useDataStore } from "@store/useDataStore";
import { useAuthStore } from "@store/auth/useAuthStore";
import noCampsImg from "../../assets/no-data.png";

export default function CampList({
  selectedCampusId,
  groupedClasses,
  searchQuery,
  // eslint-disable-next-line no-unused-vars
  camps,
  activeCampTab,
  loadingGrouped,
  currentUser,
  teachers,
  bouncedEmails,
  mappedCamps,
  fromDate,
  toDate,
  setFromDate,
  setToDate,
  navigate,
  setSelectedClassId,
  setEditingClass,
  setShowClassModal,
  setDialogState,
  deleteCamp,
  setCampsRefreshTrigger,
  setAutoOpenTeacherSelect,
  formatDateRange,
}) {
  const campsDataSource = useMemo(() => {
    return groupedClasses
      .map((g) => {
        const list = g.camps || [];
        const filtered = list.filter((cls) => {
          if (currentUser?.role === 'teacher') {
            const teacherIds = (cls.teacher_ids || cls.teacherIds || []).map(String);
            const teacherId = String(cls.teacher_id || cls.teacherId || '');
            const myId = String(currentUser.id || '');
            const isAssigned = teacherId === myId || teacherIds.includes(myId);
            if (!isAssigned) return false;
          }
          const name = cls.camp_name || cls.class_name || cls.name || "";
          return !searchQuery || name.toLowerCase().includes(searchQuery.toLowerCase());
        });
        return {
          ...g,
          camps: filtered.map((cls) => {
            const name = cls.camp_name || cls.class_name || cls.name;
            // Prioritize the camp_id from the API response (cls.camp_id) as the authoritative ID
            const apiCampId = cls.camp_id || cls.id || cls.class_id;
            return {
              ...cls,
              id: String(apiCampId),
              camp_id: String(apiCampId),
              name: name,
              camp_name: name,
            };
          }),
        };
      })
      .filter((g) => g.camps.length > 0);
  }, [groupedClasses, searchQuery, currentUser]);

  const liveGroups = campsDataSource;
  const futureGroups = campsDataSource;
  const endedGroups = useMemo(() => {
    return [...campsDataSource].sort((a, b) => {
      const dateA = new Date(a.end_date || a.start_date || 0);
      const dateB = new Date(b.end_date || b.start_date || 0);
      return dateB - dateA;
    });
  }, [campsDataSource]);

  const activeGroup = activeCampTab === "live" ? liveGroups : activeCampTab === "future" ? futureGroups : endedGroups;

  const currentFilterKey = `${activeCampTab}_${selectedCampusId || ''}_${searchQuery || ''}_${fromDate || ''}_${toDate || ''}`;
  const [prevFilterKey, setPrevFilterKey] = useState(currentFilterKey);
  const [visibleCount, setVisibleCount] = useState(6);

  if (prevFilterKey !== currentFilterKey) {
    setPrevFilterKey(currentFilterKey);
    setVisibleCount(6);
  }

  const displayedGroups = useMemo(() => {
    return activeGroup.slice(0, visibleCount);
  }, [activeGroup, visibleCount]);

  const getWeekLabel = (startDateStr, endDateStr) => {
    if (!startDateStr || !endDateStr) return "Custom Camp Dates";
    const parse = (dStr) => {
      const parts = dStr.split("-");
      return new Date(parts[0], parts[1] - 1, parts[2]);
    };
    try {
      const start = parse(startDateStr);
      const end = parse(endDateStr);
      const months = [
        "Jan", "Feb", "Mar", "Apr", "May", "Jun",
        "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
      ];
      if (start.getMonth() === end.getMonth()) {
        return `${months[start.getMonth()]} ${start.getDate()} - ${end.getDate()}, ${start.getFullYear()}`;
      }
      return `${months[start.getMonth()]} ${start.getDate()} - ${months[end.getMonth()]} ${end.getDate()}, ${start.getFullYear()}`;
    } catch {
      return `${startDateStr} - ${endDateStr}`;
    }
  };

  if (loadingGrouped) {
    return (
      <div className="space-y-6 animate-pulse pt-2">
        {[1, 2].map((weekIdx) => (
          <div key={weekIdx} className="space-y-4 pb-4 border-b border-slate-100/60 last:border-b-0">
            {/* Week Label Placeholder */}
            <div className="flex items-center">
              <div className="h-6 w-32 bg-blue-50/70 border border-blue-100 rounded-lg" />
            </div>
            {/* Camp Card Skeletons Grid */}
            <div className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4 sm:gap-5">
              {[1, 2, 3].map((cardIdx) => (
                <div
                  key={cardIdx}
                  className="w-full min-h-[195px] bg-white border border-slate-100 p-5 rounded-2xl flex flex-col justify-between shadow-sm"
                >
                  <div className="space-y-3.5">
                    {/* Camp Name Title */}
                    <div className="h-4.5 bg-slate-200 rounded-md w-1/3" />
                    
                    <div className="space-y-2 pt-1">
                      {/* Camp Date */}
                      <div className="h-3 bg-slate-200 rounded-md w-1/4" />
                      {/* Instructor / Teacher status */}
                      <div className="h-3.5 bg-slate-200 rounded-md w-2/5" />
                      {/* Description placeholder */}
                      <div className="h-3 bg-slate-100 rounded-md w-5/6 pt-0.5" />
                    </div>
                  </div>

                  {/* Actions / Info Bottom Bar */}
                  <div className="pt-3 border-t border-slate-50 flex items-center justify-between mt-4">
                    <div className="flex items-center gap-2">
                      <div className="h-7 w-20 bg-slate-100 rounded-lg" />
                      <div className="h-7 w-10 bg-slate-100 rounded-lg" />
                      <div className="h-7 w-10 bg-slate-100 rounded-lg" />
                    </div>
                    <div className="h-3.5 w-16 bg-slate-100 rounded-md" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (activeGroup.length === 0) {
    const isLiveTab = activeCampTab === "live";
    const isCompletedTab = activeCampTab === "finished" || activeCampTab === "completed";

    return (
      <div className="w-full min-h-[calc(100vh-185px)] bg-white rounded-3xl sm:rounded-[36px] border border-slate-200/80 shadow-xs flex flex-col items-center justify-between p-6 sm:p-8 lg:p-9 text-center relative overflow-hidden animate-in fade-in duration-200 mb-2">
        {/* Ambient background decoration */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] bg-gradient-to-tr from-[#1865F2]/5 via-indigo-400/5 to-cyan-300/5 rounded-full blur-3xl pointer-events-none" />

        {/* Center Main Content */}
        <div className="relative z-10 w-full flex flex-col items-center justify-center my-auto py-2">
          {/* Illustration Image */}
          <div className="w-full max-w-[320px] sm:max-w-[380px] mb-4 sm:mb-5 flex items-center justify-center">
            <img 
              src={noCampsImg} 
              alt={isLiveTab ? "No active camps" : "No completed camps"} 
              className="w-full h-auto max-h-[160px] sm:max-h-[185px] lg:max-h-[210px] object-contain pointer-events-none select-none drop-shadow-xs transition-transform duration-300 hover:scale-[1.02]"
            />
          </div>

          {/* Title */}
          <h3 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-slate-900 mb-2 tracking-tight">
            {searchQuery 
              ? `No Camps Matching "${searchQuery}"`
              : (fromDate || toDate)
                ? "No Camps in Selected Date Range"
                : isLiveTab 
                  ? "No Active Camps Yet" 
                  : isCompletedTab 
                    ? "No Completed Camps Yet" 
                    : "No Scheduled Camps Yet"}
          </h3>

          {/* Subtitle / Description */}
          <p className="text-xs sm:text-sm text-slate-500 max-w-lg mx-auto mb-6 leading-relaxed font-normal">
            {searchQuery
              ? "We couldn't find any camps matching your search criteria. Try a different keyword or clear your search."
              : (fromDate || toDate)
                ? `No ${isLiveTab ? "active" : isCompletedTab ? "completed" : ""} camps found between ${fromDate || "any start"} and ${toDate || "any end"}. Try adjusting or clearing your date range.`
                : isLiveTab
                  ? (
                    <>
                      There are currently no active camps running in this campus.<br className="hidden sm:inline" />
                      Get started by creating your first camp to manage students, schedules and activities.
                    </>
                  )
                  : isCompletedTab
                    ? "There are currently no completed camps recorded in this campus. Camps will appear here once their scheduled duration has ended."
                    : "There are currently no scheduled camps upcoming in this campus. Plan ahead and schedule your next camp session."}
          </p>

          {/* Action buttons */}
          <div className="flex items-center gap-3">
            {(fromDate || toDate) && (
              <button
                type="button"
                onClick={() => {
                  setFromDate?.("");
                  setToDate?.("");
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs sm:text-sm transition-all cursor-pointer shadow-2xs"
              >
                Clear Date Filter
              </button>
            )}
            {currentUser?.role !== "teacher" && setShowClassModal && (
              <button
                type="button"
                onClick={() => {
                  if (setSelectedClassId) setSelectedClassId(null);
                  if (setEditingClass) setEditingClass(null);
                  setShowClassModal(true);
                }}
                className="inline-flex items-center gap-2 px-6 sm:px-7 py-3 rounded-2xl bg-[#1865F2] hover:bg-blue-600 active:scale-[0.98] text-white font-bold text-xs sm:text-sm shadow-lg shadow-blue-500/25 hover:shadow-blue-500/35 transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                Create New Camp
              </button>
            )}
          </div>
        </div>

        {/* Bottom Feature Highlights Section */}
        <div className="relative z-10 w-full flex flex-col items-center shrink-0">
          <div className="w-full max-w-3xl border-t border-slate-100/90 mb-4 sm:mb-5" />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 sm:gap-8 w-full max-w-3xl text-left">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-blue-50/80 border border-blue-100 flex items-center justify-center text-[#1865F2] shrink-0 shadow-2xs">
                <Calendar className="w-5 h-5 text-[#1865F2]" />
              </div>
              <div className="min-w-0">
                <h4 className="text-xs sm:text-sm font-bold text-slate-900 leading-snug truncate">Set Schedule</h4>
                <p className="text-[11px] sm:text-xs text-slate-400 font-medium truncate">Configure dates and timings</p>
              </div>
            </div>

            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-blue-50/80 border border-blue-100 flex items-center justify-center text-[#1865F2] shrink-0 shadow-2xs">
                <Users className="w-5 h-5 text-[#1865F2]" />
              </div>
              <div className="min-w-0">
                <h4 className="text-xs sm:text-sm font-bold text-slate-900 leading-snug truncate">Add Students</h4>
                <p className="text-[11px] sm:text-xs text-slate-400 font-medium truncate">Enroll and manage participants</p>
              </div>
            </div>

            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-blue-50/80 border border-blue-100 flex items-center justify-center text-[#1865F2] shrink-0 shadow-2xs">
                <BarChart2 className="w-5 h-5 text-[#1865F2]" />
              </div>
              <div className="min-w-0">
                <h4 className="text-xs sm:text-sm font-bold text-slate-900 leading-snug truncate">Track Progress</h4>
                <p className="text-[11px] sm:text-xs text-slate-400 font-medium truncate">Monitor attendance & performance</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {displayedGroups.map((group, groupIdx) => {
        const weekLabel = getWeekLabel(group.start_date, group.end_date);
        return (
          <div key={groupIdx} className="space-y-2.5 pb-2 border-b border-slate-100/60 last:border-b-0">
            <div className="flex items-center pt-0">
              <div className="px-3 py-1.5 bg-blue-50 text-blue-600 text-xs font-black rounded-lg border border-blue-100/50 shadow-2xs">
                {weekLabel}
              </div>
            </div>
            {/* Camp Card Grid: 4 columns on 2xl big screens, 3 on xl laptops, 2 on sm/lg tablets */}
            <div className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4 sm:gap-5 pb-2.5">
              {group.camps &&
                group.camps.map((cls) => {
                  const hasClassBounced = cls.has_bounced_emails !== undefined 
                    ? cls.has_bounced_emails 
                    : (Array.isArray(bouncedEmails) && bouncedEmails.some(
                        (b) => String(b.camp_id) === String(cls.camp_id || cls.id)
                      ));

                  return (
                    <div
                      key={cls.camp_id || cls.id}
                      onClick={() => {
                        sessionStorage.setItem("activeCampName", cls.camp_name || cls.name || "");
                        sessionStorage.setItem("activeCampStartDate", cls.start_date || "");
                        sessionStorage.setItem("activeCampEndDate", cls.end_date || "");
                        if (activeCampTab) {
                          sessionStorage.setItem("activeCampTab", activeCampTab);
                        }
                        setSelectedClassId(cls.camp_id || cls.id);
                      }}
                      className={`relative w-full min-h-[200px] bg-white/90 backdrop-blur-md border ${hasClassBounced ? "border-red-200" : "border-slate-200/80"} p-5 rounded-3xl ${hasClassBounced ? "hover:shadow-lg hover:shadow-red-500/10 hover:border-red-300" : "hover:shadow-lg hover:shadow-blue-500/10 hover:border-[#1865F2]/30"} hover:-translate-y-0.5 transition-all duration-300 cursor-pointer group flex flex-col justify-between overflow-visible text-left`}
                    >
                      <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5 z-20">
                        {hasClassBounced && (
                          <div className="relative inline-flex shrink-0">
                            <span
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(`/bounced-emails?campus_id=${selectedCampusId}&camp_id=${cls.camp_id || cls.id}`);
                              }}
                              className="shrink-0 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[8px] font-black text-white shadow-3xs cursor-pointer z-25"
                            >
                              !
                            </span>
                          </div>
                        )}
                      </div>

                      <div>
                        <div className="flex items-start justify-between gap-1.5">
                          <h4 className="text-xs font-black text-slate-800 group-hover:text-[#1865F2] transition-colors leading-tight">
                            {cls.camp_name || cls.name}
                          </h4>
                        </div>
                        <div className="flex items-center gap-2 mt-2 flex-wrap">
                          <span className="text-[10px] text-slate-600 font-bold">
                            {(() => {
                              const activeClass = (mappedCamps || []).find(
                                (c) => String(c.id) === String(cls.class_id || cls.id)
                              );
                              return formatDateRange(
                                activeClass?.startDate || cls.start_date || cls.startDate,
                                activeClass?.endDate || cls.end_date || cls.endDate
                              );
                            })()}
                          </span>
                          {cls.start_time && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-slate-100/90 text-[9px] font-extrabold text-slate-600 border border-slate-200/60 shadow-2xs">
                              <Clock className="w-2.5 h-2.5 text-slate-400" />
                              {cls.start_time?.slice(0, 5)} - {cls.end_time?.slice(0, 5)}
                            </span>
                          )}
                        </div>
                        <div className="mt-2 text-[10px] flex items-center gap-1.5">
                          <span className="font-semibold text-slate-400">Teacher:</span>
                          {(() => {
                            const storeUsers = useAuthStore.getState().users || [];
                            const teacherNames = cls.teacher_names || (() => {
                              const tList = cls.teachers || [];
                              if (tList.length > 0) {
                                const names = tList.map(t => t.admin_name || t.name || t.email).filter(Boolean);
                                if (names.length > 0) return names.join(", ");
                              }
                              const fullClass = mappedCamps.find(
                                (c) => String(c.id) === String(cls.camp_id || cls.id)
                              );
                              if (fullClass?.teachers && fullClass.teachers.length > 0) {
                                const names = fullClass.teachers.map(t => t.admin_name || t.name || t.email).filter(Boolean);
                                if (names.length > 0) return names.join(", ");
                              }
                              const tIds = (fullClass?.teacherIds || cls.teacherIds || cls.teacher_ids || []).map(String);
                              const allStaff = [...(teachers || []), ...storeUsers];
                              const assigned = allStaff.filter(t => tIds.includes(String(t.id || t.admin_id)));
                              if (assigned.length > 0) {
                                const uniqueNames = Array.from(new Set(assigned.map(t => t.name || t.admin_name || t.email).filter(Boolean)));
                                return uniqueNames.join(", ");
                              }
                              return "";
                            })();

                            if (teacherNames) {
                              return (
                                <span className="font-bold text-[#1865F2] truncate max-w-[180px]">
                                  {teacherNames}
                                </span>
                              );
                            }

                            return (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditingClass(cls);
                                  setAutoOpenTeacherSelect(true);
                                  setShowClassModal(true);
                                }}
                                className="text-red-500 hover:text-red-750 hover:underline font-black cursor-pointer border-none bg-transparent p-0 inline-flex items-center text-[10px]"
                                title="Click to assign teacher"
                              >
                                Not Assigned
                              </button>
                            );
                          })()}
                        </div>

                        <p className="text-[10px] text-slate-500 mt-2.5 line-clamp-3 leading-relaxed">
                          {cls.camp_description ||
                            cls.class_description ||
                            cls.description ||
                            "No description provided."}
                        </p>
                      </div>
                      {currentUser?.role !== "teacher" && (
                        <div className="mt-3 flex items-center justify-start">
                          <div className="flex items-center gap-1 bg-white/65 backdrop-blur-md p-1 rounded-xl border border-white/90 shadow-2xs">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingClass(cls);
                                setAutoOpenTeacherSelect(true);
                                setShowClassModal(true);
                              }}
                              className="text-[9px] font-bold text-[#1865F2] hover:text-blue-700 bg-blue-50/50 hover:bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100/40 cursor-pointer transition-colors"
                              title={`Manage Teacher for ${cls.camp_name || cls.name}`}
                            >
                              Manage Teacher
                            </button>
                            <button
                              type="button"
                              title="Edit Camp"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingClass(cls);
                                setShowClassModal(true);
                              }}
                              className="p-1 px-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-all cursor-pointer flex items-center gap-1 text-[9px] font-bold"
                            >
                              <Edit className="w-3 h-3" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              title="Delete Camp"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDialogState({
                                  open: true,
                                  title: "Delete Camp",
                                  message: `Are you sure you want to delete camp "${cls.camp_name || cls.name}"?`,
                                  type: "confirm",
                                  confirmText: "Delete",
                                  cancelText: "Cancel",
                                  isDanger: true,
                                  onConfirm: async () => {
                                    try {
                                      await deleteCamp(cls.camp_id || cls.id);
                                      setCampsRefreshTrigger((prev) => prev + 1);
                                      useDataStore.getState().fetchCamps();
                                      setDialogState((prev) => ({
                                        ...prev,
                                        open: false,
                                      }));
                                    } catch (err) {
                                      alert(err.message || "Failed to delete camp");
                                    }
                                  },
                                });
                              }}
                              className="p-1 px-1.5 rounded-md text-slate-400 hover:text-red-650 hover:bg-red-50 transition-all cursor-pointer flex items-center gap-1 text-[9px] font-bold"
                            >
                              <Trash className="w-3 h-3" />
                              <span>Delete</span>
                            </button>
                          </div>
                        </div>
                      )}                    </div>
                  );
                })}
            </div>
          </div>
        );
      })}

      {/* Show More Pagination / Expansion Controls */}
      {activeGroup.length > 6 && (
        <div className="pt-6 pb-6 flex flex-col items-center justify-center gap-3">
          {visibleCount < activeGroup.length ? (
            <div className="flex flex-col sm:flex-row items-center gap-2.5">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => Math.min(prev + 6, activeGroup.length))}
                className="group relative inline-flex items-center gap-2.5 px-6 py-2.5 rounded-2xl bg-gradient-to-r from-[#1865F2] to-blue-600 hover:from-blue-600 hover:to-indigo-600 text-white font-bold text-xs shadow-md shadow-blue-500/20 hover:shadow-lg hover:shadow-blue-500/30 active:scale-[0.98] transition-all duration-200 cursor-pointer"
              >
                <ChevronDown className="w-4 h-4 transition-transform duration-200 group-hover:translate-y-0.5" />
                <span>Show More Date Periods</span>
                <span className="px-2 py-0.5 rounded-full bg-white/20 text-white text-[10px] font-black tracking-wide">
                  +{Math.min(6, activeGroup.length - visibleCount)}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setVisibleCount(activeGroup.length)}
                className="px-4 py-2.5 rounded-2xl border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 font-bold text-xs shadow-2xs active:scale-[0.98] transition-all cursor-pointer"
              >
                Show All ({activeGroup.length})
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-slate-400">All {activeGroup.length} date periods displayed</span>
              <button
                type="button"
                onClick={() => setVisibleCount(6)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 hover:text-slate-800 text-[11px] font-bold transition-all cursor-pointer shadow-2xs"
              >
                <ChevronUp className="w-3.5 h-3.5" />
                <span>Collapse</span>
              </button>
            </div>
          )}

          {/* Subtitle count indicator */}
          <div className="text-[11px] font-semibold text-slate-400 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-[#1865F2]" />
            <span>
              Showing <strong className="text-slate-700 font-bold">{Math.min(visibleCount, activeGroup.length)}</strong> of{" "}
              <strong className="text-slate-700 font-bold">{activeGroup.length}</strong> date groups ({activeGroup.slice(0, visibleCount).reduce((acc, g) => acc + (g.camps?.length || 0), 0)} camps)
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
