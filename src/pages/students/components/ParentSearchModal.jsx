import { useState, useEffect, useMemo } from 'react';
import { Modal } from '../../../components/ui/Modal';
import { Button } from '../../../components/ui/Button';
import { Search, Loader2, Users, User } from 'lucide-react';
import api from '../../../utils/api';

export default function ParentSearchModal({
  showModal,
  setShowModal,
  campusId,
  onSelectParent,
  zIndex = 130,
  size = '2xl'
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [results, setResults] = useState([]);
  const [hasSearched, setHasSearched] = useState(false);
  
  // Debounce logic
  useEffect(() => {
    const timerId = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 500);
    return () => clearTimeout(timerId);
  }, [searchQuery]);

  const searchParents = async (q) => {
    try {
      setIsSearching(true);
      const res = await api.get('/parents/search', {
        params: {
          campus_id: campusId,
          q: q || undefined
        }
      });
      setResults(res.data || []);
      setHasSearched(true);
    } catch (err) {
      console.error('Failed to search parents', err);
      setResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (showModal) {
      searchParents(debouncedQuery);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQuery, campusId, showModal]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const handleClose = () => {
    setShowModal(false);
    setSearchQuery('');
    setResults([]);
    setHasSearched(false);
  };

  const sortedResults = useMemo(() => {
    return [...results].sort((a, b) =>
      (a.parent_name || '').trim().localeCompare((b.parent_name || '').trim(), undefined, { sensitivity: 'base' })
    );
  }, [results]);

  const getStatusBadgeStyle = (status) => {
    if (status === 'Active') {
      return {
        pill: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
        dot: 'bg-emerald-500',
      };
    }
    if (status === 'Past') {
      return {
        pill: 'bg-amber-50 text-amber-700 border-amber-200/80',
        dot: 'bg-amber-500',
      };
    }
    return {
      pill: 'bg-slate-100 text-slate-600 border-slate-200/80',
      dot: 'bg-slate-400',
    };
  };

  return (
    <Modal
      open={showModal}
      onClose={handleClose}
      title="Search Existing Parents"
      subtitle="Find a parent by name, email, phone, or by their enrolled student's name."
      icon={Search}
      size={size}
      zIndex={zIndex}
    >
      <div className="space-y-4">
        {/* Search Bar */}
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-gray-400" />
          </div>
          <input
            type="text"
            autoComplete="off"
            className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-xl leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-[#1865F2] focus:border-[#1865F2] sm:text-sm shadow-sm transition-all"
            placeholder="Search by parent or student name, email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {isSearching && (
            <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
              <Loader2 className="h-4 w-4 text-gray-400 animate-spin" />
            </div>
          )}
        </div>

        {/* Results */}
        <div className={`bg-white border border-slate-200 rounded-xl overflow-y-auto shadow-inner ${size === 'full' ? 'min-h-[calc(100vh-215px)] max-h-[calc(100vh-215px)]' : 'min-h-[320px] max-h-[420px]'}`}>
          {isSearching ? (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/90 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider sticky top-0 z-10">
                  <th className="py-2.5 px-4">Parent</th>
                  <th className="py-2.5 px-4">Email</th>
                  <th className="py-2.5 px-4">Phone</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4">Linked Students</th>
                  <th className="py-2.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[...Array(8)].map((_, idx) => (
                  <tr key={idx} className="animate-pulse">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-full bg-slate-200/80 shrink-0" />
                        <div className="h-3.5 w-32 bg-slate-200/90 rounded-md" />
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="h-3 w-40 bg-slate-100 rounded-md" />
                    </td>
                    <td className="py-3 px-4">
                      <div className="h-3 w-24 bg-slate-100 rounded-md" />
                    </td>
                    <td className="py-3 px-4">
                      <div className="h-5 w-16 bg-slate-200/70 rounded-full" />
                    </td>
                    <td className="py-3 px-4">
                      <div className="h-5 w-24 bg-slate-200/70 rounded-md" />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="h-7 w-16 bg-slate-100 rounded-lg ml-auto" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : sortedResults.length === 0 && hasSearched ? (
            <div className="flex flex-col items-center justify-center h-full text-gray-500 min-h-[300px]">
              <Users className="w-10 h-10 mb-3 text-slate-300" />
              <p className="text-sm font-semibold text-slate-600">No parents found.</p>
              <p className="text-xs text-slate-400 mt-1 max-w-sm text-center">
                Try adjusting your search terms or verify the campus is correct.
              </p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/95 backdrop-blur-xs text-[11px] font-extrabold text-slate-500 uppercase tracking-wider sticky top-0 z-10">
                  <th className="py-2.5 px-4">Parent (A–Z)</th>
                  <th className="py-2.5 px-4">Email</th>
                  <th className="py-2.5 px-4">Phone</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4">Linked Students</th>
                  <th className="py-2.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {sortedResults.map((parent) => {
                  const parentStatus = parent.enrollment_status || 'Not Enrolled';
                  const parentStyle = getStatusBadgeStyle(parentStatus);
                  return (
                  <tr
                    key={parent.parent_id}
                    onClick={() => {
                      onSelectParent(parent);
                      handleClose();
                    }}
                    className="group hover:bg-gradient-to-r hover:from-slate-50/50 hover:via-blue-50/40 hover:to-blue-100/70 transition-all duration-200 cursor-pointer"
                  >
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center shrink-0">
                          <User className="w-3.5 h-3.5 text-blue-600" />
                        </div>
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-bold text-slate-900 group-hover:text-[#1865F2] transition-colors truncate">
                            {parent.parent_name} {parent.parent_first_name_2 ? `& ${parent.parent_first_name_2} ${parent.parent_last_name_2 || ''}` : ''}
                          </span>
                          {parent.is_on_lead_board && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-[#1865F2] border border-blue-200/80 shrink-0">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#1865F2]" />
                              Already in Leads{parent.lead_stage ? ` (${parent.lead_stage})` : ''}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 whitespace-nowrap">
                      {parent.parent_email || '—'}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 whitespace-nowrap">
                      {parent.parent_phone || '—'}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border ${parentStyle.pill}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${parentStyle.dot}`} />
                        {parentStatus}
                      </span>
                    </td>
                    <td className="py-2.5 px-4">
                      {parent.students && parent.students.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {parent.students.map((student) => {
                            const sStatus = student.enrollment_status || 'Not Enrolled';
                            const sStyle = getStatusBadgeStyle(sStatus);
                            return (
                              <span
                                key={student.student_id}
                                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold border whitespace-nowrap ${sStyle.pill}`}
                              >
                                <span className={`w-1.5 h-1.5 rounded-full ${sStyle.dot}`} />
                                <span>{student.first_name} {student.last_name}</span>
                                <span className="opacity-70 font-semibold">• {sStatus}</span>
                              </span>
                            );
                          })}
                        </div>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectParent(parent);
                          handleClose();
                        }}
                        className="px-3 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 group-hover:bg-[#1865F2] group-hover:border-[#1865F2] group-hover:text-white text-[11px] font-bold transition-all shadow-2xs cursor-pointer"
                      >
                        Select
                      </button>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
      
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 mt-2 border-t border-slate-100">
        <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-500">
          <span>
            <strong className="text-slate-800">{sortedResults.length}</strong> {sortedResults.length === 1 ? 'family' : 'families'}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            Active: <strong className="text-slate-700">{sortedResults.filter(p => p.enrollment_status === 'Active').length}</strong>
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            Past: <strong className="text-slate-700">{sortedResults.filter(p => p.enrollment_status === 'Past').length}</strong>
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
            Not Enrolled: <strong className="text-slate-700">{sortedResults.filter(p => !p.enrollment_status || p.enrollment_status === 'Not Enrolled').length}</strong>
          </span>
        </div>
        <Button variant="ghost" onClick={handleClose}>Cancel</Button>
      </div>
    </Modal>
  );
}
