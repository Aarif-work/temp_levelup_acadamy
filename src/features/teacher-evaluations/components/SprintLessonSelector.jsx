import { Check } from 'lucide-react';

export default function SprintLessonSelector({
  sprints = [],
  selectedLessonIds = [],
  onChange,
  required = false,
}) {
  if (!sprints.length) {
    return (
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 bg-slate-50/80 px-4 py-2.5">
          <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Lessons Taught {required && <span className="text-red-500">*</span>}
          </label>
        </div>
        <p className="p-4 text-center text-xs text-slate-400 italic">
          No sprints or lessons available for this class.
        </p>
      </div>
    );
  }

  const toggleLesson = (lessonId, sprintId) => {
    const exists = selectedLessonIds.some((item) => String(item.lessonId) === String(lessonId));
    if (exists) {
      onChange(selectedLessonIds.filter((item) => String(item.lessonId) !== String(lessonId)));
    } else {
      onChange([...selectedLessonIds, { lessonId: String(lessonId), sprintId: String(sprintId) }]);
    }
  };

  const toggleSprintAll = (sprint) => {
    const sId = String(sprint.sprint_id || sprint.id);
    const lessons = sprint.lessons || [];
    if (!lessons.length) return;

    const lessonIdsInSprint = lessons.map((l) => String(l.lesson_id || l.id));
    const allSelected = lessonIdsInSprint.every((lId) =>
      selectedLessonIds.some((item) => String(item.lessonId) === lId)
    );

    if (allSelected) {
      onChange(selectedLessonIds.filter((item) => !lessonIdsInSprint.includes(String(item.lessonId))));
    } else {
      const remaining = selectedLessonIds.filter(
        (item) => !lessonIdsInSprint.includes(String(item.lessonId))
      );
      const added = lessonIdsInSprint.map((lId) => ({ lessonId: lId, sprintId: sId }));
      onChange([...remaining, ...added]);
    }
  };

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-4 py-2.5">
        <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
          Lessons Taught {required && <span className="text-red-500">*</span>}
        </label>
        {selectedLessonIds.length > 0 && (
          <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-[#1865F2]">
            {selectedLessonIds.length} selected
          </span>
        )}
      </div>

      <div className="max-h-64 space-y-3 overflow-y-auto p-3">
        {sprints.map((sprint, sIdx) => {
          const sId = String(sprint.sprint_id || sprint.id);
          const sNum = sprint.sprint_number || sprint.sequence || sIdx + 1;
          const sName = sprint.sprint_name || sprint.title || sprint.name || `Sprint ${sNum}`;
          const lessons = sprint.lessons || [];
          const lessonIdsInSprint = lessons.map((l) => String(l.lesson_id || l.id));
          const allSelected =
            lessons.length > 0 &&
            lessonIdsInSprint.every((lId) =>
              selectedLessonIds.some((item) => String(item.lessonId) === lId)
            );

          return (
            <div key={sId} className="space-y-1.5">
              {/* Sprint Row */}
              <label
                onClick={() => toggleSprintAll(sprint)}
                className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-900 hover:bg-slate-50"
              >
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                    allSelected
                      ? 'border-[#1865F2] bg-[#1865F2] text-white'
                      : 'border-slate-300 bg-white'
                  }`}
                >
                  {allSelected && <Check className="h-3 w-3" />}
                </span>
                <span className="truncate">
                  {`Sprint ${sNum}: ${sName}`}
                </span>
              </label>

              {/* Indented Lessons with Tree Connector */}
              {lessons.length > 0 && (
                <div className="ml-5 space-y-1 border-l border-slate-200 pl-4">
                  {lessons.map((lesson, lIdx) => {
                    const lId = String(lesson.lesson_id || lesson.id);
                    const lNum = lesson.lesson_number || lesson.sequence || lIdx + 1;
                    const lName =
                      lesson.lesson_title || lesson.title || lesson.name || `Lesson ${lNum}`;
                    const checked = selectedLessonIds.some((item) => String(item.lessonId) === lId);
                    return (
                      <label
                        key={lId}
                        onClick={() => toggleLesson(lId, sId)}
                        className="flex cursor-pointer items-center gap-2.5 py-1.5 text-xs text-slate-700 hover:text-slate-900"
                      >
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                            checked
                              ? 'border-[#1865F2] bg-[#1865F2] text-white'
                              : 'border-slate-300 bg-white'
                          }`}
                        >
                          {checked && <Check className="h-3 w-3" />}
                        </span>
                        <span className="truncate">
                          {`Lesson ${lNum}: ${lName}`}
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
