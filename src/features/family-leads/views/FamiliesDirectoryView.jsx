import { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { Search, Users, RefreshCw, ArrowUpDown } from 'lucide-react';
import api from '../../../utils/api';
import FamilyProfileModal from '../components/FamilyProfileModal';

const DIRECTORY_CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'new', label: 'New Lead' },
  { id: 'contacted', label: 'Contacted' },
  { id: 'trial_booked', label: 'Trial Booked' },
  { id: 'trial_attended', label: 'Trial Attended' },
  { id: 'no_show', label: 'No Show' },
  { id: 'attempting_recontact', label: 'Follow-up Required' },
  { id: 'enrollment_pending', label: 'Enrollment Pending' },
  { id: 'enrolled', label: 'Enrolled' },
  { id: 'lost', label: 'Lost' },
];

const classifyFamily = (fam) => {
  const stage = (fam.lead_stage || fam.current_stage || fam.lead_status || fam.status || '').trim();
  const stageLower = stage.toLowerCase();
  const hasEnrollment = Boolean(
    stageLower === 'enrolled' ||
    fam.enrollment_status === 'Enrolled'
  );

  if (stageLower === 'enrolled') return 'enrolled';
  if (['lost', 'inactive', 'dead lead'].includes(stageLower)) return 'lost';
  if (['enrollment recommended', 'enrollment pending'].includes(stageLower)) return 'enrollment_pending';
  if (['no show', 'trial feedback pending'].includes(stageLower)) return 'no_show';
  if (stageLower === 'trial attended') return 'trial_attended';
  if (stageLower === 'trial booked') return 'trial_booked';
  if (['needs follow-up', 'follow-up required', 'attempting to recontact'].includes(stageLower)) return 'attempting_recontact';
  if (['contacted', 'contact required'].includes(stageLower)) return 'contacted';
  if (['new lead', 'not contacted', 'new'].includes(stageLower)) return 'new';
  if (hasEnrollment) return 'enrolled';
  return 'new';
};

const ROW_HOVER_GRADIENT = {
  enrolled: 'hover:bg-gradient-to-r hover:from-slate-50/40 hover:via-emerald-50/45 hover:to-emerald-200/80',
  lost: 'hover:bg-gradient-to-r hover:from-slate-50/40 hover:via-rose-50/45 hover:to-rose-200/80',
  no_show: 'hover:bg-gradient-to-r hover:from-slate-50/40 hover:via-rose-50/45 hover:to-rose-200/80',
  trial_booked: 'hover:bg-gradient-to-r hover:from-slate-50/40 hover:via-purple-50/45 hover:to-purple-200/80',
  trial_attended: 'hover:bg-gradient-to-r hover:from-slate-50/40 hover:via-teal-50/45 hover:to-teal-200/80',
  attempting_recontact: 'hover:bg-gradient-to-r hover:from-slate-50/40 hover:via-amber-50/45 hover:to-amber-200/80',
  enrollment_pending: 'hover:bg-gradient-to-r hover:from-slate-50/40 hover:via-cyan-50/45 hover:to-cyan-200/80',
  contacted: 'hover:bg-gradient-to-r hover:from-slate-50/40 hover:via-indigo-50/45 hover:to-indigo-200/80',
  new: 'hover:bg-gradient-to-r hover:from-slate-50/40 hover:via-blue-50/45 hover:to-blue-200/80',
};

const formatStatusLabel = (fam) => {
  const cat = classifyFamily(fam);
  const stage = (fam.lead_stage || fam.current_stage || fam.lead_status || fam.status || '').trim();
  if (stage) return stage;
  const matched = DIRECTORY_CATEGORIES.find(c => c.id === cat);
  return matched ? matched.label : 'New Lead';
};

export default function FamiliesDirectoryView() {
  const { campusId: urlCampusId } = useParams();
  const campusFilter = urlCampusId || sessionStorage.getItem('activeCampusId') || 'all';

  const [families, setFamilies] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeCategory, setActiveCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortAsc, setSortAsc] = useState(true);

  const [selectedParentId, setSelectedParentId] = useState(null);
  const [isDossierOpen, setIsDossierOpen] = useState(false);

  const fetchFamilies = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await api.get('/status-board', {
        params: {
          campus_id: campusFilter !== 'all' ? campusFilter : undefined,
        },
      });
      const rawItems = res.data?.items || [];
      setFamilies(rawItems);
    } catch (err) {
      console.error('Failed to fetch families directory:', err);
      setError(err?.response?.data?.detail || 'Unable to load families.');
    } finally {
      setIsLoading(false);
    }
  }, [campusFilter]);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    fetchFamilies();
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [fetchFamilies]);

  useEffect(() => {
    const handleRefresh = () => fetchFamilies();
    window.addEventListener('status-board:refresh', handleRefresh);
    return () => window.removeEventListener('status-board:refresh', handleRefresh);
  }, [fetchFamilies]);

  const counts = useMemo(() => {
    const tally = {
      all: families.length,
      new: 0,
      contacted: 0,
      trial_booked: 0,
      trial_attended: 0,
      no_show: 0,
      attempting_recontact: 0,
      enrollment_pending: 0,
      enrolled: 0,
      lost: 0,
    };
    families.forEach(fam => {
      const cat = classifyFamily(fam);
      if (tally[cat] !== undefined) tally[cat] += 1;
    });
    return tally;
  }, [families]);

  const rows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = families.filter(fam => {
      if (activeCategory !== 'all' && classifyFamily(fam) !== activeCategory) {
        return false;
      }
      if (!q) return true;
      const studentNames = (fam.students || [])
        .map(s => `${s.first_name || ''} ${s.last_name || ''} ${s.name || ''}`.trim())
        .join(' ')
        .toLowerCase();
      return (
        (fam.parent_name || '').toLowerCase().includes(q) ||
        (fam.parent_email || '').toLowerCase().includes(q) ||
        (fam.parent_phone || '').toLowerCase().includes(q) ||
        studentNames.includes(q)
      );
    });

    return [...filtered].sort((a, b) => {
      const aName = (a.students?.[0]?.first_name || a.students?.[0]?.name || a.parent_name || '').toLowerCase();
      const bName = (b.students?.[0]?.first_name || b.students?.[0]?.name || b.parent_name || '').toLowerCase();
      return sortAsc ? aName.localeCompare(bName) : bName.localeCompare(aName);
    });
  }, [families, activeCategory, searchQuery, sortAsc]);

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden flex flex-col lg:flex-row min-h-[calc(100vh-145px)]">
      {/* Left Sidebar Categories */}
      <aside className="w-full lg:w-56 border-b lg:border-b-0 lg:border-r border-slate-200/80 bg-slate-50/60 p-3 shrink-0">
        <div className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible pb-1 lg:pb-0">
          {DIRECTORY_CATEGORIES.map(cat => {
            const isActive = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-[#1865F2] text-white shadow-2xs'
                    : 'text-slate-600 hover:bg-white hover:text-slate-900'
                }`}
              >
                <span>{cat.label}</span>
                <span className={`text-[11px] font-extrabold px-1.5 py-0.5 rounded-md ${
                  isActive ? 'bg-white/20 text-white' : 'text-slate-400'
                }`}>
                  {counts[cat.id] ?? 0}
                </span>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Search & Info Bar */}
        <div className="p-4 border-b border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              placeholder="Search name, email, phone, class"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50/60 text-xs font-semibold text-slate-800 focus:outline-none focus:bg-white focus:border-[#1865F2] focus:ring-2 focus:ring-[#1865F2]/10 transition-all placeholder:text-slate-400"
            />
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-500 font-medium">
            <span>
              <strong className="text-slate-800">{rows.length}</strong> families. Pick one to open its card.
            </span>
            <button
              type="button"
              onClick={fetchFamilies}
              title="Refresh families"
              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {error && (
          <div className="m-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        {/* Families Table */}
        <div className="flex-1 overflow-auto">
          {isLoading ? (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 bg-slate-50/70 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                  <th className="py-2.5 px-4">Student</th>
                  <th className="py-2.5 px-4">Age</th>
                  <th className="py-2.5 px-4">Parent</th>
                  <th className="py-2.5 px-4">Email</th>
                  <th className="py-2.5 px-4">Phone</th>
                  <th className="py-2.5 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[...Array(8)].map((_, idx) => (
                  <tr key={idx} className="animate-pulse">
                    <td className="py-3.5 px-4">
                      <div className="h-3.5 w-28 bg-slate-200/80 rounded-md" />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="h-3.5 w-8 bg-slate-100 rounded-md" />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="h-3.5 w-28 bg-slate-200/70 rounded-md" />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="h-3.5 w-44 bg-slate-100 rounded-md" />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="h-3.5 w-24 bg-slate-100 rounded-md" />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="h-5 w-20 bg-slate-200/70 rounded-full ml-auto" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : rows.length === 0 ? (
            <div className="p-12 text-center">
              <Users className="w-9 h-9 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-700">No families found</p>
              <p className="text-xs text-slate-400 mt-1">Try switching category or adjusting your search.</p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 bg-slate-50/70 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                  <th className="py-2.5 px-4">
                    <button
                      type="button"
                      onClick={() => setSortAsc(prev => !prev)}
                      className="inline-flex items-center gap-1 hover:text-slate-800 cursor-pointer"
                    >
                      <span>Student</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-2.5 px-4">Age</th>
                  <th className="py-2.5 px-4">Parent</th>
                  <th className="py-2.5 px-4">Email</th>
                  <th className="py-2.5 px-4">Phone</th>
                  <th className="py-2.5 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {rows.map(fam => {
                  const firstStudent = fam.students?.[0];
                  const studentName = firstStudent
                    ? (firstStudent.name || `${firstStudent.first_name || ''} ${firstStudent.last_name || ''}`.trim())
                    : (fam.student_names || '—');
                  const studentAge = firstStudent?.age ?? fam.student_ages ?? '—';
                  const cat = classifyFamily(fam);
                  const statusLabel = formatStatusLabel(fam);
                  const isEnrolled = statusLabel.startsWith('Enrolled');
                  const isInactive = statusLabel.includes('Lost') || statusLabel.includes('Inactive') || statusLabel.includes('Dead');
                  const hoverClass = ROW_HOVER_GRADIENT[cat] || ROW_HOVER_GRADIENT.new;

                  return (
                    <tr
                      key={fam.parent_id || fam.lead_id || fam.family_id}
                      onClick={() => {
                        setSelectedParentId(fam.parent_id);
                        setIsDossierOpen(true);
                      }}
                      className={`${hoverClass} transition-all duration-300 cursor-pointer`}
                    >
                      <td className="py-3 px-4 font-bold text-slate-900 whitespace-nowrap">
                        {studentName}
                        {fam.students?.length > 1 && (
                          <span className="ml-1.5 text-[10px] font-bold text-slate-400">
                            +{fam.students.length - 1}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-600 font-medium whitespace-nowrap">{studentAge}</td>
                      <td className="py-3 px-4 font-semibold text-slate-800 whitespace-nowrap">{fam.parent_name || '—'}</td>
                      <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{fam.parent_email || '—'}</td>
                      <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{fam.parent_phone || '—'}</td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                          isEnrolled
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : isInactive
                              ? 'bg-slate-100 text-slate-600 border-slate-200'
                              : 'bg-blue-50 text-[#1865F2] border-blue-200'
                        }`}>
                          {statusLabel}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {isDossierOpen && selectedParentId && (
        <FamilyProfileModal
          isOpen={isDossierOpen}
          onClose={() => {
            setIsDossierOpen(false);
            setSelectedParentId(null);
          }}
          parentId={selectedParentId}
          onUpdated={() => {
            fetchFamilies();
            window.dispatchEvent(new CustomEvent('status-board:refresh'));
          }}
        />
      )}
    </div>
  );
}
