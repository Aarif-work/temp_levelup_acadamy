import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Cog, Calendar, CheckCircle2, AlertCircle, Play, RefreshCw,
  Sliders, Clock
} from 'lucide-react';
import api from '../../../utils/api';
import { useDataStore } from '../../../store/useDataStore';

export default function AutomationsSettingsView() {
  const { campuses: rawCampuses } = useDataStore();
  const campuses = useMemo(() => Array.isArray(rawCampuses) ? rawCampuses : [], [rawCampuses]);

  const [selectedCampusId, setSelectedCampusId] = useState(() => {
    return sessionStorage.getItem('activeCampusId') || campuses?.[0]?.campus_id || campuses?.[0]?.id || '';
  });

  const [automations, setAutomations] = useState([]);
  const [calendarSettings, setCalendarSettings] = useState(null);
  const [calendarIdInput, setCalendarIdInput] = useState('');
  const [calendarSyncEnabled, setCalendarSyncEnabled] = useState(true);
  const [calendarEvents, setCalendarEvents] = useState([]);

  const [isLoading, setIsLoading] = useState(false);
  const [isSavingCal, setIsSavingCal] = useState(false);
  const [isDispatching, setIsDispatching] = useState(false);
  const [dispatchResult, setDispatchResult] = useState(null);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  const loadSettings = useCallback(async () => {
    if (!selectedCampusId) return;
    setIsLoading(true);
    setError(null);
    try {
      const [autoResp, calResp] = await Promise.all([
        api.get(`/automations/settings/${selectedCampusId}`),
        api.get(`/automations/calendar/settings/${selectedCampusId}`)
      ]);

      setAutomations(autoResp.data.automations || []);
      setCalendarSettings(calResp.data);
      setCalendarIdInput(calResp.data.calendar_id || '');
      setCalendarSyncEnabled(calResp.data.is_sync_enabled ?? true);
    } catch (err) {
      console.error('Failed to load automation settings:', err);
      setError(err.response?.data?.detail || err.message || 'Failed to load settings.');
    } finally {
      setIsLoading(false);
    }
  }, [selectedCampusId]);

  const loadCalendarEvents = useCallback(async () => {
    if (!selectedCampusId) return;
    try {
      const resp = await api.get('/automations/calendar/events', {
        params: { campus_id: selectedCampusId }
      });
      const eventsList = Array.isArray(resp.data?.events)
        ? resp.data.events
        : Array.isArray(resp.data)
          ? resp.data
          : [];
      setCalendarEvents(eventsList);
    } catch (err) {
      console.error('Failed to load calendar events:', err);
      setCalendarEvents([]);
    }
  }, [selectedCampusId]);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    if (!selectedCampusId && campuses.length > 0) {
      setSelectedCampusId(campuses[0].campus_id || campuses[0].id);
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [campuses, selectedCampusId]);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    if (selectedCampusId) {
      loadSettings();
      loadCalendarEvents();
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [selectedCampusId, loadSettings, loadCalendarEvents]);

  const handleToggleAutomation = async (automationKey, currentVal) => {
    try {
      const newVal = !currentVal;
      setAutomations(prev =>
        prev.map(item =>
          item.automation_key === automationKey ? { ...item, is_enabled: newVal } : item
        )
      );

      await api.put(`/automations/settings/${selectedCampusId}`, {
        automation_key: automationKey,
        is_enabled: newVal
      });

      setSuccessMsg(`Updated automation rule setting for site.`);
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err) {
      console.error('Failed to update automation toggle:', err);
      setError(err.response?.data?.detail || err.message || 'Failed to update automation.');
      loadSettings();
    }
  };

  const handleSaveCalendarSettings = async (e) => {
    e.preventDefault();
    setIsSavingCal(true);
    setError(null);

    try {
      await api.put(`/automations/calendar/settings/${selectedCampusId}`, {
        calendar_id: calendarIdInput.trim() || null,
        is_sync_enabled: calendarSyncEnabled
      });

      setSuccessMsg('Google Calendar connection saved for this campus.');
      setTimeout(() => setSuccessMsg(null), 3000);
      loadSettings();
      loadCalendarEvents();
    } catch (err) {
      console.error('Failed to save calendar settings:', err);
      setError(err.response?.data?.detail || err.message || 'Failed to save calendar settings.');
    } finally {
      setIsSavingCal(false);
    }
  };

  const handleDispatchDueJobs = async () => {
    setIsDispatching(true);
    setDispatchResult(null);
    setError(null);

    try {
      const resp = await api.post('/automations/jobs/dispatch-due');
      setDispatchResult(resp.data?.summary);
      setSuccessMsg('Due automations queue dispatched successfully.');
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err) {
      console.error('Failed to dispatch automation jobs:', err);
      setError(err.response?.data?.detail || err.message || 'Failed to dispatch automations.');
    } finally {
      setIsDispatching(false);
    }
  };

  const selectedCampus = campuses.find(c => (c.campus_id || c.id) === selectedCampusId);

  return (
    <div className="space-y-4 font-sans">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-1">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-amber-50 text-amber-600 rounded-2xl border border-amber-200/60 shadow-2xs">
            <Cog className="w-5 h-5 text-amber-600" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900 tracking-tight">Site Automations & Calendar Integrations</h3>
            <p className="text-xs text-slate-500 font-medium">
              Configure site-specific automation rules, notification policies, and Google Calendar synchronizations independently.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleDispatchDueJobs}
            disabled={isDispatching}
            className="flex items-center gap-1.5 h-9 px-3.5 rounded-xl text-xs font-bold transition-all bg-[#1865F2] hover:bg-[#1557d0] text-white shadow-2xs cursor-pointer"
          >
            <Play className={`w-3.5 h-3.5 ${isDispatching ? 'animate-spin' : ''}`} />
            {isDispatching ? 'Running Queue...' : 'Trigger Due Automations'}
          </button>

          <button
            type="button"
            onClick={() => {
              loadSettings();
              loadCalendarEvents();
            }}
            disabled={isLoading}
            className="flex items-center gap-1.5 h-9 px-3.5 rounded-xl text-xs font-bold transition-all border bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50 shadow-2xs cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#1865F2] ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Notifications / Alerts */}
      {successMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-2 text-xs text-emerald-700 font-medium">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      )}

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-2xl flex items-center gap-2 text-xs text-red-600 font-medium">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {dispatchResult && (
        <div className="p-3.5 bg-blue-50/80 border border-blue-200/80 rounded-2xl text-xs space-y-1">
          <span className="font-bold text-blue-900 block">
            Queue Execution Result:
          </span>
          <p className="text-blue-700 font-medium">
            Processed: {dispatchResult.processed_count} jobs • Succeeded: {dispatchResult.succeeded_count} • Failed: {dispatchResult.failed_count}
          </p>
        </div>
      )}

      {/* Campus Selector Bar */}
      <div className="p-3 bg-white rounded-2xl border border-slate-200/80 shadow-2xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Select Active Campus:
          </span>
          <select
            value={selectedCampusId}
            onChange={(e) => setSelectedCampusId(e.target.value)}
            className="text-xs px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold text-slate-900 hover:border-slate-300 focus:border-[#1865F2]/40 focus:ring-2 focus:ring-[#1865F2]/10 focus:outline-none transition-all cursor-pointer"
          >
            {campuses.map((c) => (
              <option key={c.campus_id || c.id} value={c.campus_id || c.id}>
                {c.campus_name || c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="text-xs text-slate-500">
          <span className="font-semibold text-slate-800">
            {selectedCampus?.campus_name || 'Selected Campus'}
          </span>
          <span className="ml-2 px-2 py-0.5 rounded-lg text-[10px] bg-slate-100 font-mono text-slate-600 border border-slate-200">
            {selectedCampusId}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Left Column: Automation Rules Toggle Matrix */}
        <div className="p-5 bg-white rounded-2xl border border-slate-200/80 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-sm text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <Sliders className="w-4 h-4 text-[#1865F2]" />
                Site-Level Automation Rules
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 font-medium">
                Each campus can independently enable or disable automated routine workflows.
              </p>
            </div>
          </div>

          {isLoading ? (
            <div className="divide-y divide-slate-100 animate-pulse">
              {[...Array(5)].map((_, idx) => (
                <div key={idx} className="py-3.5 flex items-start justify-between gap-4">
                  <div className="space-y-2 flex-1">
                    <div
                      className="h-4 bg-slate-200/80 rounded"
                      style={{ width: `${140 + (idx % 3) * 35}px` }}
                    />
                    <div className="space-y-1">
                      <div className="h-3 w-full bg-slate-100 rounded" />
                      <div className="h-3 w-4/5 bg-slate-100/80 rounded" />
                    </div>
                    <div className="h-4 w-28 bg-slate-200/60 rounded-full" />
                  </div>
                  <div className="h-6 w-11 bg-slate-200 rounded-full flex-shrink-0" />
                </div>
              ))}
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {automations.map((rule) => (
                <div key={rule.automation_key} className="py-3.5 flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <span className="font-bold text-xs text-slate-900 block">
                      {rule.label}
                    </span>
                    <p className="text-xs text-slate-500 font-medium leading-relaxed">
                      {rule.description}
                    </p>
                    <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                      rule.is_enabled
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                        : 'bg-slate-100 text-slate-600 border-slate-200'
                    }`}>
                      {rule.is_enabled ? 'Active for this site' : 'Disabled for this site'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleToggleAutomation(rule.automation_key, rule.is_enabled)}
                    className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      rule.is_enabled ? 'bg-[#1865F2]' : 'bg-slate-200'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs ring-0 transition duration-200 ease-in-out ${
                        rule.is_enabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Google Calendar Settings & Live Feed */}
        <div className="space-y-4">
          {/* Calendar Settings Card */}
          <div className="p-5 bg-white rounded-2xl border border-slate-200/80 shadow-2xs space-y-4">
            <div>
              <h3 className="font-bold text-sm text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <Calendar className="w-4 h-4 text-purple-600" />
                Google Calendar Connection
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 font-medium">
                Sync belt classes, trial appointments, and room schedules directly with the campus Google Calendar.
              </p>
            </div>

            <form onSubmit={handleSaveCalendarSettings} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Google Calendar ID / Group Email
                </label>
                <input
                  type="text"
                  value={calendarIdInput}
                  onChange={(e) => setCalendarIdInput(e.target.value)}
                  placeholder="e.g. bothell_classes@group.calendar.google.com"
                  className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-50 focus:bg-white text-slate-800 placeholder-slate-400 focus:border-[#1865F2]/40 focus:ring-2 focus:ring-[#1865F2]/10 focus:outline-none transition-all"
                />
                <span className="text-[11px] text-slate-400 mt-1 block">
                  Find this under Calendar Settings → Integrate calendar → Calendar ID in Google Calendar.
                </span>
              </div>

              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200/70">
                <div className="text-xs">
                  <span className="font-bold text-slate-900 block">
                    Bi-directional Sync Status
                  </span>
                  <span className="text-slate-500 font-medium">
                    Status: <strong className={calendarSettings?.sync_status === 'connected' ? 'text-emerald-600' : 'text-amber-600'}>
                      {calendarSettings?.sync_status || 'unconfigured'}
                    </strong>
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={isSavingCal}
                  className="px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all bg-purple-600 hover:bg-purple-700 text-white shadow-2xs cursor-pointer"
                >
                  {isSavingCal ? 'Saving...' : 'Save Calendar Link'}
                </button>
              </div>
            </form>
          </div>

          {/* Synchronized Calendar Events Preview */}
          <div className="p-5 bg-white rounded-2xl border border-slate-200/80 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-xs uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                Synchronized Calendar Events Feed
              </h4>
              <span className="text-[11px] text-slate-400 font-medium">
                {Array.isArray(calendarEvents) ? calendarEvents.length : 0} events loaded
              </span>
            </div>

            {(!Array.isArray(calendarEvents) || calendarEvents.length === 0) ? (
              <p className="text-xs text-slate-400 italic text-center py-6">
                No events currently synchronized for this calendar.
              </p>
            ) : (
              <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                {(Array.isArray(calendarEvents) ? calendarEvents : []).slice(0, 10).map((ev, idx) => (
                  <div
                    key={ev.id || idx}
                    className="p-2.5 bg-slate-50 rounded-xl border border-slate-200/80 text-xs flex items-center justify-between"
                  >
                    <div>
                      <span className="font-bold text-slate-900 block">
                        {ev.summary || ev.title || 'Class / Trial'}
                      </span>
                      <span className="text-slate-500 text-[11px] font-medium">
                        {ev.start?.dateTime ? new Date(ev.start.dateTime).toLocaleString() : 'Scheduled'}
                      </span>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200/60">
                      Google Calendar
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
