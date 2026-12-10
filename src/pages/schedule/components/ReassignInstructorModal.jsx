import { useState, useMemo } from 'react';
import { 
  AlertTriangle, 
  Calendar, 
  Clock, 
  Plus, 
  ArrowLeftRight,
  Search,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { Modal } from '../../../components/ui/Modal';
import { 
  getTimesForClass, 
  format24to12, 
  formatMinutesTo12 
} from '../utils/scheduleUtils';

/**
 * ReassignInstructorModal
 * Allows selecting an available instructor to substitute for an unavailable instructor.
 * The substituted class is rendered in Vibrant Orange on the substitute's schedule,
 * while the original instructor's slot is rendered in Gray (Unavailable).
 */
export default function ReassignInstructorModal({
  isOpen,
  onClose,
  reassignData,
  visibleInstructors = [],
  allStaffList = [],
  instructorAvailability = {},
  schedules = [],
  onSave,
  activeCampusName = ''
}) {
  const [searchQuery, setSearchQuery] = useState('');

  const assignment = reassignData?.assignment || null;
  const day = reassignData?.day || null;
  const originalInstructor = reassignData?.originalInstructor || null;

  const daySlots = useMemo(() => {
    return reassignData?.daySlots || [];
  }, [reassignData?.daySlots]);

  const times = useMemo(() => {
    return assignment ? getTimesForClass(assignment) : { start: null, end: null };
  }, [assignment]);

  let sTime = assignment ? format24to12(assignment.start_time) : '';
  let eTime = assignment ? format24to12(assignment.end_time) : '';
  if (!sTime && times.start !== null) sTime = formatMinutesTo12(times.start);
  if (!eTime && times.end !== null) eTime = formatMinutesTo12(times.end);
  const timeLabel = sTime ? `${sTime}${eTime ? ` - ${eTime}` : ''}` : 'Class Time';

  // Build candidate instructor list excluding the original instructor
  const candidates = useMemo(() => {
    if (!assignment || !day) return [];
    const origId = String(originalInstructor?.id || '');
    
    // Combine visible instructors first, then any other staff
    const staffMap = new Map();
    visibleInstructors.forEach(inst => {
      const id = String(inst.id);
      if (id !== origId) {
        staffMap.set(id, {
          id,
          name: inst.name,
          role: inst.role || 'Teacher',
          tags: inst.tags || [],
          raw: inst.raw || inst
        });
      }
    });

    allStaffList.forEach(staff => {
      const id = String(staff.teacher_id || staff.admin_id || staff.id);
      if (id !== origId && !staffMap.has(id)) {
        staffMap.set(id, {
          id,
          name: staff.name,
          role: staff.role || (staff.is_admin ? 'Admin' : 'Teacher'),
          tags: [{ label: staff.role || 'Staff', color: 'bg-slate-100 text-slate-700' }],
          raw: staff
        });
      }
    });

    const list = Array.from(staffMap.values());

    // Evaluate availability and conflict for each candidate during the class window
    const evaluated = list.map(cand => {
      // 1. Check for overlapping classes on this day
      let conflictClassName = null;
      if (times.start !== null && times.end !== null) {
        const candClasses = schedules.filter(item => {
          const cid = String(item.class_id || item.id);
          if (cid === String(assignment.class_id || assignment.id)) return false;
          const hasTeacher = (item.teachers || []).some(t => String(t.teacher_id || t.admin_id || t.id) === cand.id) ||
            (item.teacher_ids || []).map(String).includes(cand.id);
          if (!hasTeacher) return false;

          // Day match
          const itemDay = (item.day || item.day_of_week || '').toLowerCase();
          const targetDay = (day.dayName || '').toLowerCase();
          if (itemDay && targetDay && !itemDay.includes(targetDay) && !targetDay.includes(itemDay)) {
            return false;
          }

          const cTimes = getTimesForClass(item);
          if (cTimes.start === null || cTimes.end === null) return false;
          return Math.max(times.start, cTimes.start) < Math.min(times.end, cTimes.end);
        });

        if (candClasses.length > 0) {
          conflictClassName = candClasses[0].name || candClasses[0].title;
        }
      }

      // 2. Check stamped availability (A, U, etc.)
      let isAvailableStamped = false;
      let isUnavailableStamped = false;

      daySlots.forEach(slot => {
        const isOverlapping = (times.start === null || times.end === null)
          ? true
          : Math.max(times.start, slot.startMin) < Math.min(times.end, slot.endMin);

        if (isOverlapping) {
          const availKey = `${cand.id}_${day.dateString}_${slot.id}`;
          const val = instructorAvailability[availKey];
          if (val === 'available' || val === true) isAvailableStamped = true;
          if (val === 'unavailable') isUnavailableStamped = true;
        }
      });

      // Classification:
      // status: 'recommended' | 'free' | 'busy' | 'unavailable'
      let status = 'free';
      if (conflictClassName) {
        status = 'busy';
      } else if (isUnavailableStamped) {
        status = 'unavailable';
      } else if (isAvailableStamped) {
        status = 'recommended';
      }

      return {
        ...cand,
        status,
        conflictClassName,
        isAvailableStamped,
        isUnavailableStamped
      };
    });

    // Sort order: Recommended (Available A) > Free > Busy > Unavailable
    const rankMap = { recommended: 0, free: 1, busy: 2, unavailable: 3 };
    evaluated.sort((a, b) => {
      const rankDiff = rankMap[a.status] - rankMap[b.status];
      if (rankDiff !== 0) return rankDiff;
      return a.name.localeCompare(b.name);
    });

    return evaluated;
  }, [visibleInstructors, allStaffList, originalInstructor, times, day, daySlots, schedules, instructorAvailability, assignment]);

  // Filtered by search query
  const filteredCandidates = useMemo(() => {
    if (!searchQuery.trim()) return candidates;
    const q = searchQuery.toLowerCase();
    return candidates.filter(c => c.name.toLowerCase().includes(q));
  }, [candidates, searchQuery]);

  if (!isOpen || !reassignData || !assignment || !day) return null;

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      title="Reassign Class to Substitute Instructor"
      subtitle={`Select an available instructor to substitute for ${originalInstructor?.name || 'Instructor'}`}
      icon={ArrowLeftRight}
      size="2xl"
      headerRight={
        activeCampusName && (
          <span className="text-[10px] font-extrabold px-2.5 py-1 bg-blue-50 text-blue-800 border border-blue-200 rounded-md">
            {activeCampusName}
          </span>
        )
      }
    >
      <div className="p-4 space-y-4">
        {/* Class Details Banner */}
        <div className="p-3 bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200/90 rounded-2xl shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-amber-200/60">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-orange-500 animate-pulse" />
                <h4 className="font-extrabold text-sm text-slate-900">
                  {assignment.name || assignment.title}
                </h4>
              </div>
              <div className="flex items-center gap-2 mt-1 text-xs text-slate-600 font-semibold">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  {day.dayName}, {day.dateString}
                </span>
                <span>•</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  {timeLabel}
                </span>
              </div>
            </div>

            {/* Visual Color Flow Badge */}
            <div className="flex items-center gap-1.5 px-2.5 py-1 bg-white border border-orange-200 rounded-xl shadow-2xs shrink-0">
              <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider">Result:</span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-black bg-orange-500 text-white shadow-2xs">
                Orange Card
              </span>
            </div>
          </div>

          {/* Original Instructor Notice */}
          <div className="pt-2 flex items-center justify-between text-xs">
            <div className="flex items-center gap-1.5 text-slate-700">
              <AlertCircle className="w-4 h-4 text-slate-500 shrink-0" />
              <span>Original Instructor: <strong>{originalInstructor?.name || 'Instructor'}</strong></span>
              <span className="px-1.5 py-0.2 bg-slate-200 text-slate-800 rounded text-[10px] font-bold">
                Unavailable (Will Show Gray)
              </span>
            </div>
          </div>
        </div>

        {/* Search & Instructions */}
        <div className="flex items-center justify-between gap-3">
          <div className="text-xs font-bold text-slate-700 tracking-tight">
            Choose Available Instructor ({filteredCandidates.length}):
          </div>

          <div className="relative w-56">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search instructor..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-blue-500 font-medium"
            />
          </div>
        </div>

        {/* Candidate List */}
        <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
          {filteredCandidates.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
              No matching instructors found.
            </div>
          ) : (
            filteredCandidates.map(cand => {
              const isRecommended = cand.status === 'recommended';
              const isFree = cand.status === 'free';
              const isBusy = cand.status === 'busy';
              const isUnavailable = cand.status === 'unavailable';
              const canAssign = isRecommended || isFree;

              return (
                <div
                  key={cand.id}
                  className={`p-3 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                    isRecommended
                      ? 'bg-emerald-50/50 border-emerald-300 ring-1 ring-emerald-400/30'
                      : isFree
                      ? 'bg-white border-slate-200/90 hover:border-blue-300'
                      : 'bg-slate-50/60 border-slate-200/70 opacity-60'
                  }`}
                >
                  {/* Left: Instructor Info */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-xs text-slate-900 truncate">
                        {cand.name}
                      </span>
                      {cand.tags.map((t, idx) => (
                        <span key={idx} className={`text-[8.5px] font-extrabold px-1.5 py-0.2 rounded ${t.color}`}>
                          {t.label}
                        </span>
                      ))}
                    </div>

                    {/* Status Note */}
                    <div className="mt-1 flex items-center gap-1.5 text-[11px]">
                      {isRecommended && (
                        <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          Marked Available (Stamped A) — Ready for class
                        </span>
                      )}
                      {isFree && (
                        <span className="font-semibold text-slate-500">
                          Open schedule (No conflict detected at this time)
                        </span>
                      )}
                      {isBusy && (
                        <span className="inline-flex items-center gap-1 font-bold text-amber-700">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                          Busy: Overlaps with "{cand.conflictClassName}"
                        </span>
                      )}
                      {isUnavailable && (
                        <span className="inline-flex items-center gap-1 font-bold text-slate-500">
                          <AlertCircle className="w-3.5 h-3.5 text-slate-400" />
                          Marked Unavailable during this slot
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Right: Action Button */}
                  <div>
                    {canAssign ? (
                      <button
                        type="button"
                        onClick={() => {
                          onSave({
                            classId: String(assignment.class_id || assignment.id),
                            className: assignment.name || assignment.title,
                            dateString: day.dateString,
                            originalInstructorId: String(originalInstructor?.id),
                            originalInstructorName: originalInstructor?.name || 'Instructor',
                            substituteInstructorId: String(cand.id),
                            substituteInstructorName: cand.name,
                            reassignedAt: new Date().toISOString()
                          });
                        }}
                        className={`px-3 py-1.5 rounded-xl font-black text-xs shadow-xs hover:shadow-md transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
                          isRecommended
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                            : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        }`}
                      >
                        <Plus className="w-3.5 h-3.5 stroke-[3]" />
                        <span>+ Assign as Sub</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          onSave({
                            classId: String(assignment.class_id || assignment.id),
                            className: assignment.name || assignment.title,
                            dateString: day.dateString,
                            originalInstructorId: String(originalInstructor?.id),
                            originalInstructorName: originalInstructor?.name || 'Instructor',
                            substituteInstructorId: String(cand.id),
                            substituteInstructorName: cand.name,
                            reassignedAt: new Date().toISOString()
                          });
                        }}
                        title="Force assignment despite conflict/unavailability"
                        className="px-2.5 py-1 text-[10.5px] font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 rounded-lg transition-colors cursor-pointer"
                      >
                        Assign Anyway
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Modal Footer */}
        <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
          <div className="text-[11px] text-slate-500">
            Assigned substitute will show in <strong className="text-orange-600">Orange</strong>; original instructor will show in <strong className="text-slate-600">Gray</strong>.
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </div>
    </Modal>
  );
}

