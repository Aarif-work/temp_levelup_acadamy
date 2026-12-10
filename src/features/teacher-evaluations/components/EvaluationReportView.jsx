import { useRef, useState } from 'react';
import {
  ArrowLeft,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Clock,
  Play,
  Sparkles,
  BookOpen,
  AlertTriangle,
  Loader2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useEvaluationDetail } from '../hooks/useTeacherEvaluations';

function formatTimestamp(seconds) {
  if (typeof seconds !== 'number' || Number.isNaN(seconds)) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

function getScoreBadge(score) {
  if (score >= 85) {
    return { label: 'Excellent', color: '#10b981', badgeClass: 'bg-emerald-100 text-emerald-700 border-emerald-200' };
  }
  if (score >= 70) {
    return { label: 'Good', color: '#2563eb', badgeClass: 'bg-blue-100 text-blue-700 border-blue-200' };
  }
  return { label: 'Needs Coaching', color: '#ea580c', badgeClass: 'bg-orange-100 text-orange-700 border-orange-200' };
}

function CircularRing({ percentage = 0, size = 112, strokeWidth = 10, color = '#2563eb' }) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, Number(percentage) || 0));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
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
          className="transition-all duration-700"
        />
      </svg>
      <span className="absolute text-xl font-bold text-slate-900">{Math.round(clamped)}%</span>
    </div>
  );
}

export default function EvaluationReportView({ evaluationId, onBack, compact = false }) {
  const { data: evaluation, isLoading, isError, isFetching, refetch } = useEvaluationDetail(evaluationId);
  const audioRef = useRef(null);
  const [expandedTopics, setExpandedTopics] = useState({});

  const seekTo = (seconds) => {
    if (!audioRef.current || typeof seconds !== 'number') return;
    audioRef.current.currentTime = seconds;
    audioRef.current.play().catch(() => {});
  };

  const toggleTopic = (idx) => {
    setExpandedTopics((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (isError || !evaluation) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
        <p className="text-sm font-medium text-red-700">Failed to load evaluation report.</p>
        <button
          type="button"
          onClick={onBack}
          className="mt-3 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm"
        >
          Back to List
        </button>
      </div>
    );
  }

  const isProcessing = evaluation.status === 'queued' || evaluation.status === 'processing';
  const isFailed = evaluation.status === 'failed';
  const scoreMeta = getScoreBadge(evaluation.overall_score ?? 0);
  const apiBase = import.meta.env.VITE_API_BASE_URL || '';
  const audioSrc = evaluation.audio_file_url?.startsWith('http')
    ? evaluation.audio_file_url
    : `${apiBase}${evaluation.audio_file_url || ''}`;

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      {!compact && (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>
            <div>
              <h1 className="text-xl font-bold text-slate-900">
                {evaluation.session_title || evaluation.audio_filename || 'AI Evaluation Report'}
              </h1>
              <p className="text-xs text-slate-500">
                {evaluation.teacher_name || 'Teacher'} • {evaluation.campus_name || 'Campus'} •{' '}
                {formatTimestamp(evaluation.audio_duration_seconds)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
            {isFetching ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
      )}

      {/* Processing Banner */}
      {isProcessing && (
        <div className="flex items-center gap-3 rounded-2xl border border-blue-200 bg-blue-50 p-5 text-blue-800">
          <Loader2 className="h-5 w-5 animate-spin shrink-0" />
          <div>
            <p className="text-sm font-semibold">
              AI Evaluation is {evaluation.status === 'queued' ? 'queued' : 'in progress'}...
            </p>
            <p className="text-xs text-blue-600">
              This page automatically refreshes every 6 seconds until the report is ready.
            </p>
          </div>
        </div>
      )}

      {isFailed && (
        <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 text-red-800">
          <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold">Evaluation failed during processing. Please try uploading again.</p>
            {evaluation.error_message && (
              <p className="mt-1 text-xs font-mono text-red-700 break-all">{evaluation.error_message}</p>
            )}
          </div>
        </div>
      )}

      {/* Audio Player */}
      {evaluation.audio_file_url && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Classroom Recording
          </p>
          <audio ref={audioRef} controls src={audioSrc} className="w-full" />
        </div>
      )}

      {/* Score Cards */}
      {evaluation.status === 'completed' && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className={`flex items-center rounded-2xl border border-slate-200 bg-white shadow-sm ${compact ? 'gap-4 p-4' : 'gap-6 p-6'}`}>
              <div className="shrink-0">
                <CircularRing
                  percentage={evaluation.overall_score ?? 0}
                  color={scoreMeta.color}
                  size={compact ? 80 : 112}
                  strokeWidth={compact ? 8 : 10}
                />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Teaching Quality
                </p>
                <div className="mt-1.5 flex items-center gap-2">
                  <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${scoreMeta.badgeClass}`}>
                    {evaluation.rating || scoreMeta.label}
                  </span>
                </div>
              </div>
            </div>

            {(() => {
              const topicsList = evaluation.curriculum_coverage?.topics || [];
              const coveredCount =
                evaluation.curriculum_coverage?.covered_topics_count ??
                topicsList.filter((t) => t.status === 'covered').length;
              const totalCount =
                evaluation.curriculum_coverage?.total_topics_count || topicsList.length || 0;
              const coveragePct =
                evaluation.coverage_percentage ||
                evaluation.curriculum_coverage?.coverage_percentage ||
                (totalCount > 0 ? Math.round((coveredCount / totalCount) * 100) : 0);

              return (
                <div className={`flex items-center rounded-2xl border border-slate-200 bg-white shadow-sm ${compact ? 'gap-4 p-4' : 'gap-6 p-6'}`}>
                  <div className="shrink-0">
                    <CircularRing
                      percentage={coveragePct}
                      color="#0ea5e9"
                      size={compact ? 80 : 112}
                      strokeWidth={compact ? 8 : 10}
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Curriculum Coverage
                    </p>
                    <p className="mt-1.5 text-sm font-semibold text-slate-800">
                      {coveredCount} of {totalCount} topics
                    </p>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Rubric Breakdown Cards */}
          {Array.isArray(evaluation.rubrics) && evaluation.rubrics.length > 0 && (
            <div className="space-y-3">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <Sparkles className="h-4 w-4 text-blue-600" />
                Rubric Breakdown
              </h2>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {evaluation.rubrics.map((rubric, idx) => {
                  const rMeta = getScoreBadge(rubric.score ?? 0);
                  return (
                    <div
                      key={idx}
                      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-semibold text-slate-900">{rubric.name}</h3>
                        <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${rMeta.badgeClass}`}>
                          {rubric.score}%
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-slate-600">{rubric.feedback}</p>
                      {Array.isArray(rubric.evidence) && rubric.evidence.length > 0 && (
                        <div className="mt-3 space-y-2">
                          {rubric.evidence.map((ev, eIdx) => (
                            <button
                              key={eIdx}
                              type="button"
                              onClick={() => seekTo(ev.start_time ?? ev.start ?? 0)}
                              className="flex w-full items-start gap-2 rounded-xl border border-slate-100 bg-slate-50 p-2.5 text-left text-xs text-slate-700 hover:border-blue-200 hover:bg-blue-50"
                            >
                              <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-blue-100 px-1.5 py-0.5 font-mono font-semibold text-blue-700">
                                <Play className="h-3 w-3" />
                                {formatTimestamp(ev.start_time ?? ev.start ?? 0)}
                              </span>
                              <span className="italic">&ldquo;{ev.quote}&rdquo;</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Curriculum Coverage Checklist */}
          {Array.isArray(evaluation.curriculum_coverage?.topics) &&
            evaluation.curriculum_coverage.topics.length > 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-slate-900">
                  <BookOpen className="h-4 w-4 text-sky-600" />
                  Curriculum Coverage Checklist
                </h2>
                <div className="space-y-3">
                  {evaluation.curriculum_coverage.topics.map((topic, idx) => {
                    const isCovered = topic.status === 'covered';
                    const isExpanded = Boolean(expandedTopics[idx]);
                    return (
                      <div
                        key={idx}
                        className="rounded-xl border border-slate-200 bg-slate-50/60 p-4"
                      >
                        <div
                          onClick={() => toggleTopic(idx)}
                          className="flex cursor-pointer items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3">
                            {isCovered ? (
                              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                            ) : (
                              <XCircle className="h-5 w-5 shrink-0 text-red-500" />
                            )}
                            <div>
                              <p className="text-sm font-semibold text-slate-900">
                                {topic.topic || topic.title || topic.name || topic.objective || 'Topic'}
                              </p>
                              {(topic.explanation || topic.reason || topic.feedback || topic.summary) && (
                                <p className="text-xs text-slate-500">
                                  {topic.explanation || topic.reason || topic.feedback || topic.summary}
                                </p>
                              )}
                            </div>
                          </div>
                          {Array.isArray(topic.evidence) && topic.evidence.length > 0 && (
                            isExpanded ? (
                              <ChevronUp className="h-4 w-4 text-slate-400" />
                            ) : (
                              <ChevronDown className="h-4 w-4 text-slate-400" />
                            )
                          )}
                        </div>

                        {isExpanded && Array.isArray(topic.evidence) && topic.evidence.length > 0 && (
                          <div className="mt-3 space-y-2 border-t border-slate-200 pt-3">
                            {topic.evidence.map((ev, eIdx) => (
                              <button
                                key={eIdx}
                                type="button"
                                onClick={() => seekTo(ev.start_time ?? ev.start ?? 0)}
                                className="flex w-full items-start gap-2 rounded-lg bg-white p-2.5 text-left text-xs text-slate-700 shadow-sm hover:bg-blue-50"
                              >
                                <span className="inline-flex shrink-0 items-center gap-1 rounded bg-blue-100 px-1.5 py-0.5 font-mono font-semibold text-blue-700">
                                  <Clock className="h-3 w-3" />
                                  {formatTimestamp(ev.start_time ?? ev.start ?? 0)}
                                </span>
                                <span className="italic">&ldquo;{ev.quote}&rdquo;</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

        </>
      )}
    </div>
  );
}

