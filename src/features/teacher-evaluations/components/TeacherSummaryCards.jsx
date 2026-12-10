import { ChevronRight } from 'lucide-react';

export default function TeacherSummaryCards({ teacherSummaries, onSelectTeacher }) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      {teacherSummaries.map((t) => {
        const scoreNum = t.avgScore != null ? Number(t.avgScore) : null;
        const ringColor =
          scoreNum == null
            ? '#cbd5e1'
            : scoreNum >= 85
            ? '#10b981'
            : scoreNum >= 70
            ? '#1865F2'
            : '#ea580c';
        const radius = 22;
        const circumference = 2 * Math.PI * radius;
        const offset = circumference - ((scoreNum || 0) / 100) * circumference;

        return (
          <div
            key={t.teacher_id || t.teacher_name}
            onClick={() => onSelectTeacher(t)}
            className="group cursor-pointer overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all hover:border-blue-200 hover:shadow-md"
          >
            <div className="p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <h3 className="truncate text-base font-bold text-slate-900">{t.teacher_name}</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    {t.completed} of {t.total} {t.total === 1 ? 'recording' : 'recordings'} completed
                  </p>
                  <p className="mt-2 text-xs text-slate-400">
                    Latest:{' '}
                    {t.latest_at
                      ? new Date(t.latest_at).toLocaleString([], {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })
                      : '—'}
                  </p>
                </div>

                <div className="flex shrink-0 flex-col items-center">
                  <div className="relative inline-flex h-14 w-14 items-center justify-center">
                    <svg width="56" height="56" className="-rotate-90">
                      <circle
                        cx="28"
                        cy="28"
                        r={radius}
                        fill="transparent"
                        stroke="#e2e8f0"
                        strokeWidth="4.5"
                      />
                      <circle
                        cx="28"
                        cy="28"
                        r={radius}
                        fill="transparent"
                        stroke={ringColor}
                        strokeWidth="4.5"
                        strokeDasharray={circumference}
                        strokeDashoffset={offset}
                        strokeLinecap="round"
                      />
                    </svg>
                    <span className="absolute text-xs font-bold text-slate-900">
                      {scoreNum != null ? `${Math.round(scoreNum)}%` : '—'}
                    </span>
                  </div>
                  <span className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Quality
                  </span>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-3 divide-x divide-slate-100 border-t border-slate-100 pt-4 text-center">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Completed
                  </p>
                  <p className="mt-1 text-sm font-bold text-slate-900">
                    {t.completed}/{t.total}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Coverage
                  </p>
                  <p className="mt-1 text-sm font-bold text-slate-900">
                    {t.avgCoverage != null ? `${t.avgCoverage}%` : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Uploads
                  </p>
                  <p className="mt-1 inline-flex items-center justify-center rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700">
                    {t.total}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-5 py-3 text-xs font-semibold text-slate-700 group-hover:text-[#1865F2]">
              <span>View Recordings</span>
              <ChevronRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#1865F2]" />
            </div>
          </div>
        );
      })}
    </div>
  );
}

