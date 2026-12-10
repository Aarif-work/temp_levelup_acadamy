import { ArrowLeft, RefreshCw, ChevronRight, Trash2 } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import CampusBadge from '../../../components/ui/CampusBadge';
import EvaluationReportView from './EvaluationReportView';

const CLASS_TYPE_COLORS = {
  belt_class: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  camp: 'bg-amber-50 text-amber-700 border-amber-200',
  partner_class: 'bg-teal-50 text-teal-700 border-teal-200',
  general: 'bg-slate-100 text-slate-700 border-slate-200',
};

function MiniRing({ percentage = 0, color = '#10b981', label = '—' }) {
  const size = 44;
  const strokeWidth = 4;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, Number(percentage) || 0));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative inline-flex h-11 w-11 items-center justify-center">
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke="#e2e8f0"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <span className="absolute text-[11px] font-bold text-slate-900">{label}</span>
    </div>
  );
}

export default function TeacherDetailView({
  teacher,
  evaluations,
  selectedEvaluationId,
  onSelectEvaluation,
  onDeleteEvaluation,
  isAdmin,
  onBack,
  onRefresh,
  isFetching,
  statusBadges,
  classTypeLabels,
}) {
  const teacherRecordings = evaluations.filter(
    (item) => (item.teacher_name || 'Unknown Teacher') === teacher.teacher_name
  );
  const activeRec =
    teacherRecordings.find((r) => r.evaluation_id === selectedEvaluationId) ||
    teacherRecordings.find((r) => r.status === 'completed') ||
    teacherRecordings[0];

  const classTypeCounts = Object.entries(
    teacherRecordings.reduce((acc, r) => {
      const key = classTypeLabels[r.class_type] || r.class_type || 'General';
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {})
  );

  const avgScoreNum = teacher.avgScore != null ? Number(teacher.avgScore) : 0;
  const avgCovNum = teacher.avgCoverage != null ? Number(teacher.avgCoverage) : 0;

  return (
    <div className="space-y-5">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            title="Back"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <CampusBadge className="mb-0" />
        </div>

        <Button
          variant="outline"
          onClick={onRefresh}
          disabled={isFetching}
          icon={RefreshCw}
        >
          {isFetching ? 'Refreshing...' : 'Refresh'}
        </Button>
      </div>

      {/* 2-Column Layout */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        {/* Left Column: Profile Banner + 3 KPI Cards + Recordings List */}
        <div className="space-y-4 lg:col-span-5 lg:sticky lg:top-4">
          <div className="flex items-center justify-between gap-4 rounded-2xl border border-blue-100 bg-blue-50/70 p-5">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-base font-bold text-[#1865F2] shadow-sm">
                {(teacher.teacher_name || 'T').charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <h2 className="truncate text-base font-bold text-slate-900">
                  {teacher.teacher_name}
                </h2>
                <p className="text-xs text-slate-500">
                  {teacher.total} {teacher.total === 1 ? 'Session' : 'Sessions'}
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#1865F2] shadow-sm">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Active
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-3 text-center shadow-sm">
              <MiniRing
                percentage={teacher.avgScore != null ? avgScoreNum : 0}
                color="#10b981"
                label={teacher.avgScore != null ? `${Math.round(avgScoreNum)}%` : '—'}
              />
              <p className="mt-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Quality
              </p>
              <p className="text-xs font-bold text-slate-800">Avg Score</p>
            </div>

            <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-3 text-center shadow-sm">
              <MiniRing
                percentage={teacher.avgCoverage != null ? avgCovNum : 0}
                color="#0ea5e9"
                label={teacher.avgCoverage != null ? `${Math.round(avgCovNum)}%` : '—'}
              />
              <p className="mt-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Coverage
              </p>
              <p className="text-xs font-bold text-slate-800">Topics</p>
            </div>

            <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-3 text-center shadow-sm">
              <div className="flex h-10 w-10 items-center justify-center rounded-full border-[3px] border-indigo-500 text-xs font-bold text-slate-900">
                {teacher.total}
              </div>
              <p className="mt-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Types
              </p>
              <div className="mt-0.5 flex flex-wrap justify-center gap-1">
                {classTypeCounts.length > 0 ? (
                  classTypeCounts.map(([label, count]) => (
                    <span
                      key={label}
                      className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700"
                    >
                      {label} ({count})
                    </span>
                  ))
                ) : (
                  <span className="text-xs font-bold text-slate-400">—</span>
                )}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Recordings</h3>
              <span className="text-xs font-medium text-slate-400">
                {teacherRecordings.length} total
              </span>
            </div>

            <div className="space-y-2.5">
              {teacherRecordings.map((item) => {
                const badge = statusBadges[item.status] || statusBadges.queued;
                const isSelected = activeRec?.evaluation_id === item.evaluation_id;
                return (
                  <div
                    key={item.evaluation_id}
                    onClick={() => onSelectEvaluation(item.evaluation_id)}
                    className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-3 transition-all ${
                      isSelected
                        ? 'border-[#1865F2] bg-blue-50/50'
                        : 'border-slate-100 bg-slate-50/60 hover:border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-semibold ${CLASS_TYPE_COLORS[item.class_type] || CLASS_TYPE_COLORS.general}`}>
                          {classTypeLabels[item.class_type] || item.class_type || 'General'}
                        </span>
                        {item.class_name && (
                          <span className="truncate text-[11px] font-semibold text-slate-700">
                            {item.class_name}
                          </span>
                        )}
                        {item.audio_duration_seconds ? (
                          <span className="text-[11px] font-medium text-slate-400">
                            {Math.floor(item.audio_duration_seconds / 60)}:
                            {String(Math.floor(item.audio_duration_seconds % 60)).padStart(2, '0')}
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 text-xs font-semibold text-slate-800">
                        {item.created_at
                          ? new Date(item.created_at).toLocaleString([], {
                              dateStyle: 'medium',
                              timeStyle: 'short',
                            })
                          : '—'}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {item.overall_score != null && (
                        <span className="text-xs font-bold text-slate-800">
                          {Math.round(item.overall_score)}%
                        </span>
                      )}
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${badge.className}`}>
                        {badge.label}
                      </span>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteEvaluation(item.evaluation_id);
                          }}
                          className="rounded-lg p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          title="Delete evaluation"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <ChevronRight className="h-4 w-4 text-slate-400" />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Active Recording Full Report (Scrollable) */}
        <div className="lg:col-span-7 lg:max-h-[calc(100vh-140px)] lg:overflow-y-auto lg:pr-1">
          {activeRec ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <EvaluationReportView evaluationId={activeRec.evaluation_id} compact />
            </div>
          ) : (
            <div className="flex min-h-[300px] items-center justify-center rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
              Select a recording to view its evaluation report.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

