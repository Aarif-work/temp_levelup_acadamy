import { Eye, Trash2 } from 'lucide-react';
import { getCoveragePercentage } from '../utils/coverage';

export default function RecordingsTable({
  evaluations,
  isGlobalView,
  activeCampusId,
  isTeacher,
  isAdmin,
  statusBadges,
  classTypeLabels,
  onSelectEvaluation,
  onDeleteEvaluation,
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
            <tr>
              <th className="px-5 py-3.5">Date</th>
              {isGlobalView && <th className="px-5 py-3.5">Teacher</th>}
              {isGlobalView && <th className="px-5 py-3.5">Type</th>}
              {isGlobalView && <th className="px-5 py-3.5">Class</th>}
              {isGlobalView && !activeCampusId && <th className="px-5 py-3.5">Campus</th>}
              {!isTeacher && <th className="px-5 py-3.5">Quality Score</th>}
              {!isTeacher && <th className="px-5 py-3.5">Coverage</th>}
              <th className="px-5 py-3.5">Status</th>
              {!isTeacher && <th className="px-5 py-3.5 text-right">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {evaluations.map((item) => {
              const badge = statusBadges[item.status] || statusBadges.queued;
              const BadgeIcon = badge.icon;
              return (
                <tr
                  key={item.evaluation_id}
                  onClick={() => {
                    if (!isTeacher) onSelectEvaluation(item.evaluation_id);
                  }}
                  className={`${!isTeacher ? 'cursor-pointer hover:bg-slate-50/70' : ''}`}
                >
                  <td className="px-5 py-4 font-medium text-slate-900 whitespace-nowrap">
                    {item.created_at
                      ? new Date(item.created_at).toLocaleString([], {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })
                      : '—'}
                  </td>
                  {isGlobalView && (
                    <td className="px-5 py-4 font-medium text-slate-800 whitespace-nowrap">
                      {item.teacher_name || '—'}
                    </td>
                  )}
                  {isGlobalView && (
                    <td className="px-5 py-4 whitespace-nowrap">
                      <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                        {classTypeLabels[item.class_type] || item.class_type || '—'}
                      </span>
                    </td>
                  )}
                  {isGlobalView && (
                    <td className="px-5 py-4 text-slate-700 whitespace-nowrap">
                      {item.class_name || '—'}
                    </td>
                  )}
                  {isGlobalView && !activeCampusId && (
                    <td className="px-5 py-4 text-slate-600 whitespace-nowrap">
                      {item.campus_name || '—'}
                    </td>
                  )}
                  {!isTeacher && (
                    <td className="px-5 py-4 font-semibold text-slate-900">
                      {item.overall_score != null ? `${item.overall_score}%` : '—'}
                    </td>
                  )}
                  {!isTeacher && (
                    <td className="px-5 py-4 font-semibold text-slate-900">
                      {(() => {
                        const pct = getCoveragePercentage(item);
                        return pct != null ? `${pct}%` : '—';
                      })()}
                    </td>
                  )}
                  <td className="px-5 py-4">
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${badge.className}`}>
                      <BadgeIcon className={`h-3.5 w-3.5 ${badge.spin ? 'animate-spin' : ''}`} />
                      {badge.label}
                    </span>
                  </td>
                  {!isTeacher && (
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectEvaluation(item.evaluation_id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </button>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteEvaluation(item.evaluation_id);
                            }}
                            className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                            title="Delete evaluation"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

