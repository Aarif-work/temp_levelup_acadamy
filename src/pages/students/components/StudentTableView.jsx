import { useRef, useLayoutEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Edit, Trash2, ChevronLeft, ChevronRight, Laptop, Award, Layers, MinusCircle, ArrowRightLeft, Handshake, PhoneOff } from 'lucide-react';
import { Card } from '../../../components/ui/Card';

export default function StudentTableView({
  filteredStudents,
  parents,
  handleEdit,
  handleDelete,
  handleTransferCamp,
  totalStudents,
  currentPage,
  setCurrentPage,
  totalPages,
  limit,
  getPageNumbers,
  scrollStorageKey,
}) {
  const scrollContainerRef = useRef(null);
  const hasRestoredRef = useRef(false);

  useLayoutEffect(() => {
    const el = scrollContainerRef.current;
    if (!el || !scrollStorageKey || filteredStudents.length === 0) return;

    try {
      const saved = parseInt(sessionStorage.getItem(scrollStorageKey) || '', 10);
      if (Number.isFinite(saved) && saved > 0) {
        el.scrollTop = saved;
        requestAnimationFrame(() => {
          if (scrollContainerRef.current) {
            scrollContainerRef.current.scrollTop = saved;
          }
          hasRestoredRef.current = true;
        });
        return;
      }
    } catch {
      // ignore sessionStorage errors
    }
    hasRestoredRef.current = true;
  }, [scrollStorageKey, filteredStudents.length]);

  const handleScroll = useCallback((e) => {
    if (!scrollStorageKey || !hasRestoredRef.current) return;
    try {
      sessionStorage.setItem(scrollStorageKey, String(Math.round(e.currentTarget.scrollTop)));
    } catch {
      // ignore sessionStorage errors
    }
  }, [scrollStorageKey]);

  const handlePageSelect = (pageOrUpdater) => {
    const nextPage = typeof pageOrUpdater === 'function' ? pageOrUpdater(currentPage) : pageOrUpdater;
    if (scrollStorageKey) {
      const baseKey = scrollStorageKey.replace(/_p\d+$/, '');
      try {
        sessionStorage.removeItem(`${baseKey}_p${nextPage}`);
      } catch {
        // ignore
      }
    }
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
    setCurrentPage(nextPage);
  };
  return (
    <Card
      padding="pt-6 px-6 pb-2"
      className="overflow-hidden border border-[#1865F2]/12 rounded-2xl bg-white"
      style={{ boxShadow: '0 8px 32px rgba(24, 101, 242, 0.08)' }}
    >
      {/* Integrated Modern Pagination Header */}
      {totalStudents > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between border-b border-gray-150/70 py-2 px-3 bg-slate-50/50 gap-3">
          <div className="text-xs text-slate-550 font-bold tracking-wide">
            Showing <span className="text-[#1865F2] font-black">{Math.min(totalStudents, (currentPage - 1) * limit + 1)}</span> – <span className="text-[#1865F2] font-black">{Math.min(totalStudents, currentPage * limit)}</span> of <span className="text-slate-805 font-black">{totalStudents}</span> students
          </div>
          
          <div className="flex items-center gap-1 bg-white border border-slate-200/50 p-1 rounded-xl shadow-2xs">
            <button
              type="button"
              onClick={() => handlePageSelect((prev) => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className={`w-8 h-8 flex items-center justify-center rounded-lg transition-all ${
                currentPage === 1 ? 'text-slate-200 cursor-not-allowed' : 'text-[#1865F2] hover:bg-slate-50 cursor-pointer'
              }`}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            
            {getPageNumbers()[0] > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => handlePageSelect(1)}
                  className="w-8 h-8 text-xs font-bold rounded-lg transition-all text-slate-550 hover:bg-slate-50 cursor-pointer"
                >
                  1
                </button>
                {getPageNumbers()[0] > 2 && <span className="text-slate-350 text-xs px-0.5 select-none">...</span>}
              </>
            )}

            {getPageNumbers().map((pageNumber) => (
              <button
                key={pageNumber}
                type="button"
                onClick={() => handlePageSelect(pageNumber)}
                className={`w-8 h-8 text-xs font-black rounded-lg transition-all cursor-pointer ${
                  pageNumber === currentPage
                    ? 'bg-[#1865F2] text-white shadow-2xs'
                    : 'text-slate-650 hover:bg-slate-50'
                }`}
              >
                {pageNumber}
              </button>
            ))}

            {getPageNumbers()[getPageNumbers().length - 1] < totalPages && (
              <>
                {getPageNumbers()[getPageNumbers().length - 1] < totalPages - 1 && (
                  <span className="text-slate-350 text-xs px-0.5 select-none">...</span>
                )}
                <button
                  type="button"
                  onClick={() => handlePageSelect(totalPages)}
                  className="w-8 h-8 text-xs font-bold rounded-lg transition-all text-slate-550 hover:bg-slate-50 cursor-pointer"
                >
                  {totalPages}
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => handlePageSelect((prev) => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className={`w-8 h-8 flex items-center justify-center rounded-lg transition-all ${
                currentPage === totalPages ? 'text-slate-200 cursor-not-allowed' : 'text-[#1865F2] hover:bg-slate-50 cursor-pointer'
              }`}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="overflow-auto max-h-[calc(100vh-220px)] custom-scrollbar"
      >
        <table className="w-full text-left border-collapse border border-gray-200">
          <thead className="sticky top-0 z-10 shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
            <tr className="border-b border-gray-150/80 text-xs font-bold text-gray-450 uppercase tracking-wider">
              <th className="py-4 px-6 bg-slate-50">Student</th>
              <th className="py-4 px-6 bg-slate-50">Parent Name</th>
              <th className="py-4 px-6 bg-slate-50">Parent Email</th>
              <th className="py-4 px-6 bg-slate-50">Parent Phone</th>
              <th className="py-4 px-6 bg-slate-50 text-center">Program & Status</th>
              <th className="py-4 px-6 bg-slate-50 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 text-xs">
            {filteredStudents.map((student) => {
               const parent = parents.find((p) => p.id === student.parentId);
               const pName = student.parentName || (parent ? parent.name : '');
               const pEmail = student.parentEmail || (parent ? parent.email : '');
               const pPhone = student.parentPhone || (parent ? parent.phone : '');

              return (
                <tr key={student.id} className="hover:bg-gray-50/60 transition-all duration-150 group">
                  <td className="py-4 px-6">
                    <Link to={`/students/${student.id}`} className="flex items-center gap-2 group/link">
                      <span className="font-semibold text-gray-900 group-hover/link:text-primary group-hover/link:underline transition-all">
                        {student.name}
                      </span>
                      {student.age !== undefined && student.age !== null && (
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200/70 whitespace-nowrap shrink-0">
                          {student.age} yrs
                        </span>
                      )}
                    </Link>
                  </td>
                  <td className="py-4 px-6 text-gray-900 font-semibold">
                    {pName || <span className="text-gray-300 italic font-normal">No parent linked</span>}
                  </td>
                  <td className="py-4 px-6 text-gray-500 font-medium font-mono text-[11px]">
                    {pEmail || <span className="text-gray-300">-</span>}
                  </td>
                  <td className="py-4 px-6 text-gray-500">
                    {pPhone ? (
                      <span className="whitespace-nowrap font-medium">{pPhone}</span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium border border-dashed border-slate-300 text-slate-400 bg-slate-50/60 whitespace-nowrap">
                        <PhoneOff className="w-3 h-3 text-slate-400 shrink-0" /> No Phone
                      </span>
                    )}
                  </td>
                  <td className="py-4 px-6 text-center">
                    <div className="flex items-center justify-center gap-1.5 flex-wrap">
                      {(() => {
                        let types = student.programTypes || [];
                        if (!types || types.length === 0) {
                          if (student.programType === 'both') {
                            types = ['camp', 'belt'];
                          } else if (student.programType && student.programType !== 'not_assigned') {
                            types = [student.programType];
                          }
                        }
                        const uniqueTypes = [...new Set(types)].filter(Boolean);
                        if (uniqueTypes.length === 0) {
                          return (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium border border-dashed border-slate-300 text-slate-400 bg-slate-50/50">
                              <MinusCircle className="w-3 h-3 text-slate-350" /> N/A
                            </span>
                          );
                        }
                        return uniqueTypes.map((type) => {
                          if (type === 'partnership') {
                            return (
                              <span key="partnership" className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider bg-slate-100/90 text-slate-700 border border-slate-200/90 shadow-2xs">
                                <Handshake className="w-3 h-3 text-amber-600 shrink-0" /> Partnership
                              </span>
                            );
                          }
                          if (type === 'belt') {
                            return (
                              <span key="belt" className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider bg-slate-100/90 text-slate-700 border border-slate-200/90 shadow-2xs">
                                <Award className="w-3 h-3 text-[#1865F2] shrink-0" /> Belt
                              </span>
                            );
                          }
                          if (type === 'camp') {
                            return (
                              <span key="camp" className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider bg-slate-100/90 text-slate-700 border border-slate-200/90 shadow-2xs">
                                <Laptop className="w-3 h-3 text-slate-500 shrink-0" /> Camp
                              </span>
                            );
                          }
                          return (
                            <span key={type} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider bg-slate-100/90 text-slate-700 border border-slate-200/90 shadow-2xs">
                              <Layers className="w-3 h-3 text-slate-500 shrink-0" /> {type}
                            </span>
                          );
                        });
                      })()}
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider shadow-2xs ${
                        student.enrollmentStatus === 'live'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-100/50'
                          : student.enrollmentStatus === 'future'
                            ? 'bg-blue-50 text-blue-700 border border-blue-100/50'
                            : student.enrollmentStatus === 'past_only'
                              ? 'bg-amber-50 text-amber-750 border border-amber-200/50'
                              : 'bg-red-50 text-red-600 border border-red-100/50'
                      }`}>
                        {student.enrollmentStatus === 'live'
                          ? 'Current'
                          : student.enrollmentStatus === 'past_only'
                            ? 'Past'
                            : student.enrollmentStatus === 'future'
                              ? 'Future'
                              : student.enrollmentStatus === 'never_assigned' || !student.enrollmentStatus
                                ? 'Not Enrolled'
                                : student.enrollmentStatus.replace('_', ' ')}
                      </span>
                    </div>
                  </td>
                  <td className="py-4 px-6 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => handleTransferCamp && handleTransferCamp(student)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-[#1865F2] hover:bg-blue-50 transition-all cursor-pointer"
                        title="Change Camp / Transfer Student"
                      >
                        <ArrowRightLeft className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleEdit(student)}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-gray-900 hover:bg-gray-100/80 transition-all"
                        title="Edit Record"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(student.id, student.name)}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-red-650 hover:bg-red-50 transition-all"
                        title="Delete Student"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
