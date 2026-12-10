import { useState, useEffect, useCallback } from 'react';
import {
  FileText, TrendingUp, AlertCircle, Download, RefreshCw
} from 'lucide-react';
import api from '../../../utils/api';
import { useDataStore } from '../../../store/useDataStore';

export default function WeeklyReportsView() {
  const { campuses: rawCampuses } = useDataStore();
  const campuses = Array.isArray(rawCampuses) ? rawCampuses : [];

  const [campusId, setCampusId] = useState(() => sessionStorage.getItem('activeCampusId') || 'all');
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Monday
    const monday = new Date(d.setDate(diff));
    return monday.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => {
    const d = new Date();
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? 0 : 7); // Sunday
    const sunday = new Date(d.setDate(diff));
    return sunday.toISOString().split('T')[0];
  });

  const [report, setReport] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchReport = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params = {
        campus_id: campusId !== 'all' ? campusId : undefined,
        start_date: startDate || undefined,
        end_date: endDate || undefined
      };
      const resp = await api.get('/lead-reports/weekly', { params });
      const raw = resp.data || {};
      const m = raw.metrics || raw;
      const prev = raw.previous_period_comparison || {};
      const trialsAttended = m.trials_attended ?? 0;
      const feedbackCompleted = m.trial_feedback_completed ?? 0;
      const feedbackRate = m.trial_feedback_rate ?? (
        trialsAttended > 0 ? Math.round((feedbackCompleted / trialsAttended) * 100) : 100
      );

      setReport({
        campus_name: raw.campus_name || 'All School Sites',
        period_start: raw.period_start || raw.start_date || startDate,
        period_end: raw.period_end || raw.end_date || endDate,
        metrics: {
          new_leads: m.new_leads ?? 0,
          leads_contacted: m.leads_contacted ?? 0,
          follow_ups_completed: m.follow_ups_completed ?? m.follow_up_tasks_completed ?? 0,
          overdue_follow_ups: m.overdue_follow_ups ?? m.overdue_tasks_count ?? 0,
          trials_booked: m.trials_booked ?? 0,
          trials_attended: trialsAttended,
          trials_cancelled: m.trials_cancelled ?? m.trial_cancellations ?? 0,
          trials_no_show: m.trials_no_show ?? m.trial_no_shows ?? 0,
          trial_feedback_completed: feedbackCompleted,
          trial_feedback_rate: feedbackRate,
          enrollment_emails_sent: m.enrollment_emails_sent ?? 0,
          new_enrollments: m.new_enrollments ?? 0,
          inactive_leads: m.inactive_leads ?? 0,
          dead_leads: m.dead_leads ?? 0,
          conversion_rate: m.conversion_rate ?? m.conversion_rate_percentage ?? 0
        },
        previous_period_comparison: {
          new_leads: prev.previous_new_leads ?? prev.new_leads ?? 0,
          trials_attended: prev.previous_trials_attended ?? prev.trials_attended ?? 0,
          new_enrollments: prev.previous_enrollments ?? prev.new_enrollments ?? 0,
          new_leads_change_pct: prev.new_leads_change_pct ?? 0,
          enrollments_change_pct: prev.enrollments_change_pct ?? 0
        },
        pipeline_stage_counts: raw.pipeline_stage_counts || {},
        urgent_operational_actions: raw.urgent_operational_actions || []
      });
    } catch (err) {
      console.error('Failed to load weekly report:', err);
      setError(err.response?.data?.detail || err.message || 'Failed to generate weekly report.');
    } finally {
      setIsLoading(false);
    }
  }, [campusId, startDate, endDate]);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    fetchReport();
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [fetchReport]);

  const handleExportCSV = () => {
    if (!report) return;

    const r = report;
    const m = r.metrics || {};
    const prev = r.previous_period_comparison || {};

    const rows = [
      ['Metric', 'Current Period', 'Previous Period'],
      ['Campus', r.campus_name || 'All', ''],
      ['Reporting Period', `${r.period_start || ''} to ${r.period_end || ''}`, ''],
      ['New Leads', m.new_leads ?? 0, prev.new_leads ?? ''],
      ['Leads Contacted', m.leads_contacted ?? 0, ''],
      ['Follow-ups Completed', m.follow_ups_completed ?? 0, ''],
      ['Overdue Tasks', m.overdue_follow_ups ?? 0, ''],
      ['Trials Booked', m.trials_booked ?? 0, ''],
      ['Trials Attended', m.trials_attended ?? 0, prev.trials_attended ?? ''],
      ['Trial Cancellations', m.trials_cancelled ?? 0, ''],
      ['Trial No-Shows', m.trials_no_show ?? 0, ''],
      ['Feedback Completed', m.trial_feedback_completed ?? 0, ''],
      ['Feedback Completion Rate', `${m.trial_feedback_rate ?? 0}%`, ''],
      ['Enrollment Emails Sent', m.enrollment_emails_sent ?? 0, ''],
      ['New Enrollments', m.new_enrollments ?? 0, prev.new_enrollments ?? ''],
      ['Conversion Rate', `${m.conversion_rate ?? 0}%`, '']
    ];

    const csvContent = 'data:text/csv;charset=utf-8,' + rows.map(e => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `lead_report_${r.period_start || startDate}_to_${r.period_end || endDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-4 font-sans">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-1">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-2xl border border-emerald-200/60 shadow-2xs">
            <FileText className="w-5 h-5 text-emerald-600" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900 tracking-tight">Weekly Enrollment Reports & Analytics</h3>
            <p className="text-xs text-slate-500 font-medium">
              Standardized operational progress reporting for assistant directors and site managers.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchReport}
            disabled={isLoading}
            className="flex items-center gap-1.5 h-9 px-3.5 rounded-xl text-xs font-bold transition-all border bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50 shadow-2xs cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#1865F2] ${isLoading ? 'animate-spin' : ''}`} />
            Refresh Report
          </button>
          <button
            type="button"
            onClick={handleExportCSV}
            disabled={!report || isLoading}
            className="flex items-center gap-1.5 h-9 px-3.5 rounded-xl text-xs font-bold transition-all bg-[#1865F2] hover:bg-[#1557d0] text-white shadow-2xs cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Date & Campus Selector Controls */}
      <div className="p-3 bg-white rounded-2xl border border-slate-200/80 shadow-2xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Campus Site
            </label>
            <select
              value={campusId}
              onChange={(e) => setCampusId(e.target.value)}
              className="text-xs px-3 py-2 rounded-xl border border-slate-200 bg-white font-medium text-slate-700 hover:border-slate-300 focus:border-[#1865F2]/40 focus:ring-2 focus:ring-[#1865F2]/10 focus:outline-none transition-all cursor-pointer"
            >
              <option value="all">All School Sites</option>
              {campuses.map((c) => (
                <option key={c.campus_id || c.id} value={c.campus_id || c.id}>
                  {c.campus_name || c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Start Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="text-xs px-3 py-2 rounded-xl border border-slate-200 bg-white font-medium text-slate-700 hover:border-slate-300 focus:border-[#1865F2]/40 focus:ring-2 focus:ring-[#1865F2]/10 focus:outline-none transition-all cursor-pointer"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              End Date
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="text-xs px-3 py-2 rounded-xl border border-slate-200 bg-white font-medium text-slate-700 hover:border-slate-300 focus:border-[#1865F2]/40 focus:ring-2 focus:ring-[#1865F2]/10 focus:outline-none transition-all cursor-pointer"
            />
          </div>
        </div>

        {report && (
          <div className="text-right text-xs text-slate-500">
            <span className="font-bold text-slate-900 block">
              {report.campus_name}
            </span>
            <span className="text-[11px] text-slate-400 font-medium">
              Period: {report.period_start} to {report.period_end}
            </span>
          </div>
        )}
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-2xl flex items-center gap-3 text-xs text-red-600 font-medium">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {isLoading && (
        <div className="space-y-4 animate-pulse">
          {/* Key Metric Highlights Skeletons */}
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs space-y-2">
                <div className="h-3 w-24 bg-slate-200/80 rounded" />
                <div className="flex items-baseline justify-between mt-2">
                  <div className="h-7 w-16 bg-slate-200 rounded" />
                  <div className="h-3 w-14 bg-slate-100 rounded" />
                </div>
              </div>
            ))}
          </div>

          {/* Operational Metrics Breakdown Skeleton */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Left Box Skeleton */}
            <div className="p-5 bg-white rounded-2xl border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-slate-200 rounded" />
                <div className="h-4 w-44 bg-slate-200 rounded" />
              </div>
              <div className="divide-y divide-slate-100">
                {[...Array(6)].map((_, idx) => (
                  <div key={idx} className="py-2.5 flex justify-between items-center">
                    <div className="h-3.5 bg-slate-200/70 rounded" style={{ width: `${110 + (idx % 3) * 25}px` }} />
                    <div className="h-4 w-10 bg-slate-200/80 rounded" />
                  </div>
                ))}
              </div>
            </div>

            {/* Right Box Skeleton */}
            <div className="p-5 bg-white rounded-2xl border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-slate-200 rounded" />
                <div className="h-4 w-48 bg-slate-200 rounded" />
              </div>
              <div className="space-y-3">
                {[...Array(3)].map((_, idx) => (
                  <div key={idx} className="p-3.5 bg-slate-50 border border-slate-100 rounded-xl space-y-2">
                    <div className="h-3.5 w-40 bg-slate-200/80 rounded" />
                    <div className="h-3 w-full bg-slate-100 rounded" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {report && !isLoading && (
        <div className="space-y-4">
          {/* Key Metric Highlights */}
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {/* 1. New Leads */}
            <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                New Inquiries
              </span>
              <div className="flex items-baseline justify-between mt-1.5">
                <span className="text-2xl font-black text-slate-900">
                  {report?.metrics?.new_leads ?? 0}
                </span>
                <span className="text-xs text-slate-400 font-semibold">
                  Prev: {report?.previous_period_comparison?.new_leads ?? 0}
                </span>
              </div>
            </div>

            {/* 2. Trials Booked & Attended */}
            <div className="p-4 rounded-2xl bg-white border border-purple-200/80 shadow-2xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-purple-700 block">
                Trials Attended / Booked
              </span>
              <div className="flex items-baseline justify-between mt-1.5">
                <span className="text-2xl font-black text-purple-600">
                  {report?.metrics?.trials_attended ?? 0} / {report?.metrics?.trials_booked ?? 0}
                </span>
                <span className="text-xs text-purple-500 font-semibold">
                  Prev: {report?.previous_period_comparison?.trials_attended ?? 0}
                </span>
              </div>
            </div>

            {/* 3. New Enrollments */}
            <div className="p-4 rounded-2xl bg-white border border-emerald-200/80 shadow-2xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 block">
                New Enrollments
              </span>
              <div className="flex items-baseline justify-between mt-1.5">
                <span className="text-2xl font-black text-emerald-600">
                  {report?.metrics?.new_enrollments ?? 0}
                </span>
                <span className="text-xs text-emerald-500 font-semibold">
                  Prev: {report?.previous_period_comparison?.new_enrollments ?? 0}
                </span>
              </div>
            </div>

            {/* 4. Conversion Rate */}
            <div className="p-4 rounded-2xl bg-white border border-blue-200/80 shadow-2xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-blue-700 block">
                Conversion Rate
              </span>
              <div className="flex items-baseline justify-between mt-1.5">
                <span className="text-2xl font-black text-[#1865F2]">
                  {report?.metrics?.conversion_rate ?? 0}%
                </span>
                <span className="text-xs text-blue-500 font-semibold">Leads → Enrolled</span>
              </div>
            </div>
          </div>

          {/* Operational Funnel and Pipeline Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Left: Operational Metrics Detail Table */}
            <div className="p-5 bg-white rounded-2xl border border-slate-200/80 shadow-2xs space-y-4">
              <h3 className="font-bold text-sm text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#1865F2]" />
                Enrollment Lifecycle Metrics
              </h3>

              <div className="divide-y divide-slate-100 text-xs">
                <div className="py-2.5 flex justify-between items-center">
                  <span className="text-slate-600 font-medium">Leads Contacted</span>
                  <span className="font-bold text-slate-900">{report?.metrics?.leads_contacted ?? 0}</span>
                </div>
                <div className="py-2.5 flex justify-between items-center">
                  <span className="text-slate-600 font-medium">Follow-up Tasks Completed</span>
                  <span className="font-bold text-emerald-600">{report?.metrics?.follow_ups_completed ?? 0}</span>
                </div>
                <div className="py-2.5 flex justify-between items-center">
                  <span className="text-slate-600 font-medium">Overdue Follow-up Tasks</span>
                  <span className="font-bold text-rose-600">{report?.metrics?.overdue_follow_ups ?? 0}</span>
                </div>
                <div className="py-2.5 flex justify-between items-center">
                  <span className="text-slate-600 font-medium">Trial Cancellations</span>
                  <span className="font-bold text-slate-700">{report?.metrics?.trials_cancelled ?? 0}</span>
                </div>
                <div className="py-2.5 flex justify-between items-center">
                  <span className="text-slate-600 font-medium">Trial No-Shows</span>
                  <span className="font-bold text-amber-600">{report?.metrics?.trials_no_show ?? 0}</span>
                </div>
                <div className="py-2.5 flex justify-between items-center">
                  <span className="text-slate-600 font-medium">Trial Feedback Completed</span>
                  <span className="font-bold text-purple-600">
                    {report?.metrics?.trial_feedback_completed ?? 0} ({report?.metrics?.trial_feedback_rate ?? 100}%)
                  </span>
                </div>
                <div className="py-2.5 flex justify-between items-center">
                  <span className="text-slate-600 font-medium">Enrollment Emails Dispatched</span>
                  <span className="font-bold text-indigo-600">{report?.metrics?.enrollment_emails_sent ?? 0}</span>
                </div>
                <div className="py-2.5 flex justify-between items-center">
                  <span className="text-slate-600 font-medium">Inactive / Archived Leads</span>
                  <span className="font-bold text-slate-500">{report?.metrics?.inactive_leads ?? 0}</span>
                </div>
                <div className="py-2.5 flex justify-between items-center">
                  <span className="text-slate-600 font-medium">Dead Leads (With Reasons)</span>
                  <span className="font-bold text-slate-500">{report?.metrics?.dead_leads ?? 0}</span>
                </div>
              </div>
            </div>

            {/* Right: Operational Concerns & Check-in Highlights */}
            <div className="p-5 bg-white rounded-2xl border border-slate-200/80 shadow-2xs space-y-4">
              <h3 className="font-bold text-sm text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600" />
                Assistant Director Check-in Items
              </h3>

              <div className="space-y-3">
                {(report?.metrics?.overdue_follow_ups ?? 0) > 0 && (
                  <div className="p-3.5 bg-rose-50/80 border border-rose-200/80 rounded-xl text-xs space-y-1">
                    <span className="font-bold text-rose-800 block">
                      ⚠ {report?.metrics?.overdue_follow_ups} Overdue Follow-up Actions
                    </span>
                    <p className="text-rose-700 font-medium">
                      Family outreach tasks past their due date need immediate follow-up to prevent stalled leads.
                    </p>
                  </div>
                )}

                {(report?.metrics?.trials_no_show ?? 0) > 0 && (
                  <div className="p-3.5 bg-amber-50/80 border border-amber-200/80 rounded-xl text-xs space-y-1">
                    <span className="font-bold text-amber-800 block">
                      ⚠ {report?.metrics?.trials_no_show} Trial No-Shows Recorded
                    </span>
                    <p className="text-amber-700 font-medium">
                      Check in with families to reschedule their trial sessions.
                    </p>
                  </div>
                )}

                {(report?.metrics?.trial_feedback_rate ?? 100) < 100 && (report?.metrics?.trials_attended ?? 0) > 0 && (
                  <div className="p-3.5 bg-purple-50/80 border border-purple-200/80 rounded-xl text-xs space-y-1">
                    <span className="font-bold text-purple-800 block">
                      ℹ Trial Feedback at {report?.metrics?.trial_feedback_rate}%
                    </span>
                    <p className="text-purple-700 font-medium">
                      Ensure instructors submit their 8-question trial evaluation form so automated enrollment drafts can be reviewed and sent.
                    </p>
                  </div>
                )}

                <div className="p-3.5 bg-blue-50/80 border border-blue-200/80 rounded-xl text-xs space-y-1">
                  <span className="font-bold text-blue-800 block">
                    ✓ Conversion Performance
                  </span>
                  <p className="text-blue-700 font-medium">
                    Campus achieved {report?.metrics?.new_enrollments ?? 0} new enrollments with a {report?.metrics?.conversion_rate ?? 0}% conversion rate this period.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
