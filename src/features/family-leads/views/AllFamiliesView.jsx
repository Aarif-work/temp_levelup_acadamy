import { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import {
  Users, Search, Sparkles, CheckCircle2, AlertCircle,
  RefreshCw, ChevronLeft, ChevronRight, Phone, Mail,
  GraduationCap, Tent, ExternalLink, UserCheck,
  Check, Clock
} from 'lucide-react';
import api from '../../../utils/api';
import { useDataStore } from '../../../store/useDataStore';
import FamilyProfileModal from '../components/FamilyProfileModal';

export default function AllFamiliesView({ embedded = false, onFamilyAdded, onCountChange }) {
  const { campusId: urlCampusId } = useParams();
  const campusFilter = urlCampusId || sessionStorage.getItem('activeCampusId') || 'all';

  const { campuses: rawCampuses } = useDataStore();
  const campuses = useMemo(() => (Array.isArray(rawCampuses) ? rawCampuses : []), [rawCampuses]);

  const [families, setFamilies] = useState([]);
  const [summaryStats, setSummaryStats] = useState({
    total: 0,
    camp_families_count: 0,
    not_on_board_count: 0
  });

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [filterType, setFilterType] = useState('all'); // 'all' | 'camp' | 'not_on_board' | 'on_board'
  const [page, setPage] = useState(1);
  const [limit] = useState(25);

  // Reactivation in-flight & success tracking
  const [reactivatingParentId, setReactivatingParentId] = useState(null);
  const [justAddedMap, setJustAddedMap] = useState({}); // { [parentId]: timestamp }
  const [actionSuccessNotice, setActionSuccessNotice] = useState(null);

  // Dossier modal state
  const [selectedParentId, setSelectedParentId] = useState(null);
  const [isDossierOpen, setIsDossierOpen] = useState(false);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchFamilies = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params = {
        campus_id: campusFilter !== 'all' ? campusFilter : undefined,
        search: debouncedSearch.trim() || undefined,
        only_camp_families: filterType === 'camp' ? true : undefined,
        only_not_on_board: filterType === 'not_on_board' ? true : undefined,
        page,
        limit
      };

      const res = await api.get('/leads/all-families', { params });
      let dataFamilies = res.data?.families || [];

      // If filterType is 'on_board', do a client-side filter if needed
      if (filterType === 'on_board') {
        dataFamilies = dataFamilies.filter(f => f.is_on_board);
      }

      setFamilies(dataFamilies);
      const total = res.data?.total ?? 0;
      setSummaryStats({
        total,
        camp_families_count: res.data?.camp_families_count ?? 0,
        not_on_board_count: res.data?.not_on_board_count ?? 0
      });
      onCountChange?.(total);
    } catch (err) {
      console.error('Failed to fetch all families:', err);
      setError(err?.response?.data?.detail || 'Unable to load families. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [campusFilter, debouncedSearch, filterType, page, limit, onCountChange]);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    fetchFamilies();
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [fetchFamilies]);

  // Handle single-click "Add to Lead Board"
  const handleAddToLeadBoard = async (family) => {
    if (!family?.parent_id || reactivatingParentId) return;

    setReactivatingParentId(family.parent_id);
    setActionSuccessNotice(null);

    try {
      const res = await api.post(`/leads/reactivate-family/${family.parent_id}?target_stage=Contact Required`);
      if (res.data?.success) {
        // Mark as recently added locally
        setJustAddedMap(prev => ({ ...prev, [family.parent_id]: Date.now() }));
        
        // Optimistically update the family record in the list
        setFamilies(prev => prev.map(f => {
          if (f.parent_id === family.parent_id) {
            return {
              ...f,
              is_on_board: true,
              lead_stage: 'Contact Required'
            };
          }
          return f;
        }));

        setSummaryStats(prev => ({
          ...prev,
          not_on_board_count: Math.max(0, prev.not_on_board_count - 1)
        }));

        setActionSuccessNotice({
          parentName: family.parent_name,
          stage: 'Contact Required'
        });

        onFamilyAdded?.();

        // Clear success notification after 5 seconds
        setTimeout(() => {
          setActionSuccessNotice(null);
        }, 5000);
      }
    } catch (err) {
      console.error('Failed to reactivate family:', err);
      alert(err?.response?.data?.detail || 'Could not add family to lead board. Please try again.');
    } finally {
      setReactivatingParentId(null);
    }
  };

  const handleOpenDossier = (parentId) => {
    setSelectedParentId(parentId);
    setIsDossierOpen(true);
  };

  const totalPages = Math.ceil((summaryStats.total || 0) / limit) || 1;

  // Selected campus label
  const activeCampusName = useMemo(() => {
    if (campusFilter === 'all') return 'All Campuses';
    const found = campuses.find(c => String(c.campus_id) === String(campusFilter));
    return found ? (found.campus_name || found.name) : 'Selected Campus';
  }, [campusFilter, campuses]);

  return (
    <div className="space-y-4 font-sans pb-12">
      {/* Header Banner (embedded vs full) */}
      {embedded ? (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-indigo-50/70 border border-indigo-100 rounded-2xl p-3 px-4">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-700">
              CAMP & REGISTERED FAMILIES
            </span>
            <span className="text-xs text-slate-600 font-medium">
              Click &quot;Add to Lead Board&quot; to follow up with any family without creating duplicate accounts.
            </span>
          </div>
          <div className="flex items-center gap-4 text-xs font-semibold">
            <span className="text-slate-600">Total: <strong className="text-slate-900">{summaryStats.total}</strong></span>
            <span className="text-amber-700 flex items-center gap-1">
              <Tent className="w-3.5 h-3.5" />
              Camp Alumni: <strong>{summaryStats.camp_families_count}</strong>
            </span>
            <span className="text-blue-700 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              Off Board: <strong>{summaryStats.not_on_board_count}</strong>
            </span>
            <button
              onClick={() => fetchFamilies()}
              disabled={isLoading}
              className="p-1 rounded-lg hover:bg-slate-200 text-slate-500 transition-all cursor-pointer"
              title="Refresh"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-6 shadow-sm border border-slate-800">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  Unified Family Directory
                </span>
                <span className="text-xs text-slate-400 font-medium">
                  {activeCampusName}
                </span>
              </div>
              <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
                All Families & Camp Alumni
              </h2>
              <p className="text-sm text-slate-300 max-w-3xl">
                Since camps are one-off seasonal programs, you can put any past family back onto the main
                Lead Board with one click for seasonal follow-up without creating duplicate accounts.
              </p>
            </div>

            <button
              onClick={() => fetchFamilies()}
              disabled={isLoading}
              className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/15 border border-white/20 rounded-xl text-xs font-semibold text-white transition-all cursor-pointer self-start md:self-auto"
              title="Refresh family directory"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>

          {/* Metric Badges */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-5 border-t border-slate-800">
            <div className="bg-white/5 rounded-xl p-3 border border-white/10">
              <div className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">Registered Families</div>
              <div className="text-xl font-extrabold text-white mt-0.5">{summaryStats.total}</div>
            </div>
            <div className="bg-white/5 rounded-xl p-3 border border-white/10">
              <div className="text-[11px] font-medium text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <Tent className="w-3.5 h-3.5 text-amber-400" />
                Camp Alumni Families
              </div>
              <div className="text-xl font-extrabold text-amber-400 mt-0.5">{summaryStats.camp_families_count}</div>
            </div>
            <div className="bg-white/5 rounded-xl p-3 border border-white/10">
              <div className="text-[11px] font-medium text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                Off-Board Prospects
              </div>
              <div className="text-xl font-extrabold text-blue-400 mt-0.5">{summaryStats.not_on_board_count}</div>
            </div>
            <div className="bg-white/5 rounded-xl p-3 border border-white/10">
              <div className="text-[11px] font-medium text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                Active On Board
              </div>
              <div className="text-xl font-extrabold text-emerald-400 mt-0.5">
                {Math.max(0, summaryStats.total - summaryStats.not_on_board_count)}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Action Notification Toast */}
      {actionSuccessNotice && (
        <div className="flex items-center justify-between p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900 text-xs shadow-xs animate-in fade-in duration-200">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              <strong>{actionSuccessNotice.parentName}</strong> has been added to the Lead Board in stage{' '}
              <span className="font-semibold px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-md">
                {actionSuccessNotice.stage}
              </span>
              . You can now track calls, book trials, and complete tasks for them!
            </span>
          </div>
          <button
            onClick={() => setActionSuccessNotice(null)}
            className="text-emerald-700 hover:text-emerald-900 font-bold ml-3 text-sm"
          >
            ×
          </button>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by parent name, student name, email, or phone number..."
              className="w-full pl-10 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#1865F2]/20 focus:border-[#1865F2] transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-semibold"
              >
                Clear
              </button>
            )}
          </div>

          {/* Quick Filter Segmented Buttons */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200/80 shrink-0 overflow-x-auto">
            <button
              onClick={() => { setFilterType('all'); setPage(1); }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                filterType === 'all'
                  ? 'bg-white text-slate-900 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Families
            </button>
            <button
              onClick={() => { setFilterType('camp'); setPage(1); }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                filterType === 'camp'
                  ? 'bg-white text-amber-900 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Tent className="w-3.5 h-3.5 text-amber-500" />
              Camp Alumni Only
            </button>
            <button
              onClick={() => { setFilterType('not_on_board'); setPage(1); }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                filterType === 'not_on_board'
                  ? 'bg-white text-blue-900 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-blue-500" />
              Not on Lead Board
            </button>
            <button
              onClick={() => { setFilterType('on_board'); setPage(1); }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                filterType === 'on_board'
                  ? 'bg-white text-emerald-900 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5 text-emerald-500" />
              Currently on Board
            </button>
          </div>
        </div>
      </div>

      {/* Main Table View */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-4">Parent / Family</th>
                  <th className="py-3.5 px-4">Students</th>
                  <th className="py-3.5 px-4">Program History</th>
                  <th className="py-3.5 px-4">Lead Board Status</th>
                  <th className="py-3.5 px-4 text-right">Outreach Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[...Array(6)].map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    {/* Parent */}
                    <td className="py-3.5 px-4 align-top">
                      <div className="space-y-2">
                        <div
                          className="h-4 bg-slate-200/80 rounded"
                          style={{ width: `${120 + (i % 3) * 25}px` }}
                        />
                        <div className="space-y-1">
                          <div className="h-3 w-36 bg-slate-100 rounded" />
                          <div className="h-3 w-24 bg-slate-100 rounded" />
                        </div>
                      </div>
                    </td>

                    {/* Students */}
                    <td className="py-3.5 px-4 align-top">
                      <div className="flex flex-wrap gap-1.5">
                        <div
                          className="h-6 bg-slate-200/70 rounded-lg"
                          style={{ width: `${80 + (i % 2) * 20}px` }}
                        />
                        {i % 2 === 0 && (
                          <div className="h-6 w-20 bg-slate-100 rounded-lg" />
                        )}
                      </div>
                    </td>

                    {/* Program History */}
                    <td className="py-3.5 px-4 align-top">
                      <div className="flex flex-wrap gap-1.5">
                        <div
                          className="h-6 bg-slate-200/60 rounded-lg"
                          style={{ width: `${110 + (i % 3) * 15}px` }}
                        />
                        {i % 3 === 0 && (
                          <div className="h-6 w-24 bg-slate-100 rounded-lg" />
                        )}
                      </div>
                    </td>

                    {/* Board Status */}
                    <td className="py-3.5 px-4 align-top">
                      <div
                        className="h-6 bg-slate-200/70 rounded-full"
                        style={{ width: `${100 + (i % 2) * 20}px` }}
                      />
                    </td>

                    {/* Outreach Action */}
                    <td className="py-3.5 px-4 align-top text-right">
                      <div className="flex justify-end">
                        <div className="h-8 w-36 bg-slate-200/80 rounded-xl" />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-16 px-4 text-center space-y-3">
            <AlertCircle className="w-8 h-8 text-rose-500" />
            <p className="text-sm font-semibold text-slate-800">{error}</p>
            <button
              onClick={fetchFamilies}
              className="px-4 py-1.5 bg-[#1865F2] text-white rounded-xl text-xs font-semibold hover:bg-blue-600 transition-all cursor-pointer"
            >
              Try Again
            </button>
          </div>
        ) : families.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 px-4 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400">
              <Users className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-slate-800">No families found</h3>
              <p className="text-xs text-slate-500 max-w-sm">
                {debouncedSearch
                  ? `No families matched "${debouncedSearch}". Try a different name or number.`
                  : 'No family accounts match the selected filters.'}
              </p>
            </div>
            {(debouncedSearch || filterType !== 'all') && (
              <button
                onClick={() => { setSearchQuery(''); setFilterType('all'); }}
                className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-all cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-4">Parent / Family</th>
                  <th className="py-3.5 px-4">Students</th>
                  <th className="py-3.5 px-4">Program History</th>
                  <th className="py-3.5 px-4">Lead Board Status</th>
                  <th className="py-3.5 px-4 text-right">Outreach Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                {families.map((fam) => {
                  const isRecentlyAdded = !!justAddedMap[fam.parent_id];
                  const isProcessing = reactivatingParentId === fam.parent_id;

                  return (
                    <tr
                      key={fam.parent_id}
                      className="hover:bg-slate-50/60 transition-colors group"
                    >
                      {/* Parent Column */}
                      <td className="py-3.5 px-4 align-top">
                        <div className="space-y-1">
                          <button
                            onClick={() => handleOpenDossier(fam.parent_id)}
                            className="font-bold text-slate-900 hover:text-[#1865F2] flex items-center gap-1.5 transition-colors text-left cursor-pointer group-hover:underline"
                          >
                            <span>{fam.parent_name}</span>
                            <ExternalLink className="w-3 h-3 text-slate-400 group-hover:text-[#1865F2] shrink-0" />
                          </button>
                          <div className="flex flex-col gap-0.5 text-[11px] text-slate-500">
                            {fam.parent_email && (
                              <a
                                href={`mailto:${fam.parent_email}`}
                                className="flex items-center gap-1 hover:text-slate-800 transition-colors"
                              >
                                <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                                <span className="truncate max-w-[200px]">{fam.parent_email}</span>
                              </a>
                            )}
                            {fam.parent_phone && (
                              <a
                                href={`tel:${fam.parent_phone}`}
                                className="flex items-center gap-1 hover:text-slate-800 transition-colors"
                              >
                                <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                                <span>{fam.parent_phone}</span>
                              </a>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Students Column */}
                      <td className="py-3.5 px-4 align-top">
                        <div className="flex flex-wrap gap-1.5 max-w-xs">
                          {fam.students && fam.students.length > 0 ? (
                            fam.students.map((st) => (
                              <div
                                key={st.student_id}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200/80 text-[11px] text-slate-800 font-medium"
                              >
                                <GraduationCap className="w-3 h-3 text-slate-500" />
                                <span className="font-semibold">{st.name}</span>
                                {st.age && (
                                  <span className="text-[10px] text-slate-500">({st.age}y)</span>
                                )}
                              </div>
                            ))
                          ) : (
                            <span className="text-slate-400 text-xs">No active students</span>
                          )}
                        </div>
                      </td>

                      {/* Program History Column */}
                      <td className="py-3.5 px-4 align-top">
                        <div className="space-y-1.5 max-w-sm">
                          {fam.has_camp && (
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200/80">
                                <Tent className="w-3 h-3 text-amber-600" />
                                Camp Alumni ({fam.camps_count})
                              </span>
                              {fam.camps_summary && fam.camps_summary.length > 0 && (
                                <span className="text-[11px] text-slate-600 truncate max-w-[190px]" title={fam.camps_summary.join(', ')}>
                                  {fam.camps_summary[0]}
                                  {fam.camps_count > 1 ? ` +${fam.camps_count - 1} more` : ''}
                                </span>
                              )}
                            </div>
                          )}

                          {fam.has_belt && (
                            <div>
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-purple-50 text-purple-800 border border-purple-200/80">
                                🥋 Belt Program
                              </span>
                            </div>
                          )}

                          {!fam.has_camp && !fam.has_belt && (
                            <span className="text-slate-400 text-[11px]">Direct Registration</span>
                          )}
                        </div>
                      </td>

                      {/* Lead Board Status Column */}
                      <td className="py-3.5 px-4 align-top">
                        {fam.is_on_board ? (
                          <div className="space-y-1">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-purple-50 text-purple-700 border border-purple-200/80 shadow-2xs">
                              <span className="w-1.5 h-1.5 rounded-full bg-purple-600 animate-pulse" />
                              On Board: {fam.lead_stage || 'Active'}
                            </span>
                            {fam.reactivated_at && (
                              <div className="text-[10px] text-slate-400 flex items-center gap-1">
                                <Clock className="w-2.5 h-2.5" />
                                Reactivated recently
                              </div>
                            )}
                          </div>
                        ) : (
                          <div>
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-500 border border-slate-200">
                              Off Board / Inactive
                            </span>
                          </div>
                        )}
                      </td>

                      {/* Outreach Action Button Column */}
                      <td className="py-3.5 px-4 align-top text-right">
                        <div className="flex items-center justify-end gap-2">
                          {!fam.is_on_board ? (
                            <button
                              onClick={() => handleAddToLeadBoard(fam)}
                              disabled={isProcessing}
                              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs ${
                                isRecentlyAdded
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-[#1865F2] hover:bg-[#1455cc] text-white shadow-blue-500/20 active:scale-95'
                              }`}
                              title="Puts this family back onto the main lead board in 'Contact Required' stage for follow-up"
                            >
                              {isProcessing ? (
                                <>
                                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                  <span>Adding...</span>
                                </>
                              ) : isRecentlyAdded ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-white" />
                                  <span>Added ✓</span>
                                </>
                              ) : (
                                <>
                                  <Sparkles className="w-3.5 h-3.5 text-blue-100" />
                                  <span>Add to Lead Board</span>
                                </>
                              )}
                            </button>
                          ) : (
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => handleOpenDossier(fam.parent_id)}
                                className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-all cursor-pointer"
                                title="Open full dossier to view communications, notes, and trial booking"
                              >
                                <UserCheck className="w-3.5 h-3.5 text-slate-500" />
                                <span>Open Dossier</span>
                              </button>
                              <button
                                onClick={() => handleAddToLeadBoard(fam)}
                                disabled={isProcessing}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-all cursor-pointer"
                                title="Re-push to 'Contact Required' stage on the Status Board"
                              >
                                <RefreshCw className={`w-3.5 h-3.5 ${isProcessing ? 'animate-spin' : ''}`} />
                              </button>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        {!isLoading && families.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 bg-slate-50 border-t border-slate-200/80 text-xs text-slate-600">
            <div>
              Showing <span className="font-bold text-slate-900">{(page - 1) * limit + 1}</span> to{' '}
              <span className="font-bold text-slate-900">{Math.min(page * limit, summaryStats.total)}</span> of{' '}
              <span className="font-bold text-slate-900">{summaryStats.total}</span> families
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Previous
              </button>
              <span className="text-xs font-semibold text-slate-700 px-2">
                Page {page} of {totalPages}
              </span>
              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
              >
                Next
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Family Dossier Modal */}
      {isDossierOpen && selectedParentId && (
        <FamilyProfileModal
          isOpen={isDossierOpen}
          onClose={() => {
            setIsDossierOpen(false);
            setSelectedParentId(null);
          }}
          parentId={selectedParentId}
          onUpdated={fetchFamilies}
        />
      )}
    </div>
  );
}
