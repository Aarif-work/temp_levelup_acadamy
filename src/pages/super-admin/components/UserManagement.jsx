import { useState, useMemo, useEffect } from 'react';
import { Card } from '../../../components/ui/Card';
import { Edit, Trash2, User, ChevronLeft, ChevronRight, ArrowLeftRight, MapPin, X } from 'lucide-react';
import { Skeleton } from '../../../components/ui/Skeleton';

export default function UserManagement({
  filteredUsers,
  currentUser,
  campuses,
  getRoleColor,
  handleEdit,
  handleRoleSwitch,
  handleDelete,
  ROLES,
  isLoading,
}) {
  const [currentPage, setCurrentPage] = useState(1);
  const [activePopover, setActivePopover] = useState(null);
  const limit = 50;

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!event.target.closest?.('[data-popover-root]')) {
        setActivePopover(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const totalUsers = filteredUsers ? filteredUsers.length : 0;
  const totalPages = Math.ceil(totalUsers / limit) || 1;

  const paginatedUsers = useMemo(() => {
    if (!filteredUsers) return [];
    return filteredUsers.slice((currentPage - 1) * limit, currentPage * limit);
  }, [filteredUsers, currentPage, limit]);

  const getPageNumbers = () => {
    const pages = [];
    const maxVisible = 5;
    let start = Math.max(1, currentPage - Math.floor(maxVisible / 2));
    let end = Math.min(totalPages, start + maxVisible - 1);
    if (end - start + 1 < maxVisible) {
      start = Math.max(1, end - maxVisible + 1);
    }
    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    return pages;
  };

  if (isLoading) {
    return (
      <Card
        className="overflow-hidden border border-[#1865F2]/12 rounded-2xl bg-white"
        style={{ boxShadow: '0 8px 32px rgba(24, 101, 242, 0.08)' }}
      >
        <div className="flex-1 min-h-0 overflow-auto custom-scrollbar">
          <table className="w-full text-left border-collapse border border-gray-200">
            <thead className="sticky top-0 z-10 shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
              <tr className="border-b border-gray-150/80 text-xs font-bold text-gray-400 uppercase tracking-wider">
                <th className="py-4 px-6 bg-slate-50">Name</th>
                <th className="py-4 px-6 bg-slate-50 text-center">Email Address</th>
                <th className="py-4 px-6 bg-slate-50 text-center">Campuses</th>
                <th className="py-4 px-6 bg-slate-50 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {[...Array(5)].map((_, index) => (
                <tr key={index}>
                  <td className="py-4 px-6">
                    <div className="flex flex-col gap-1.5 items-start">
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="h-3.5 w-20 rounded-md" />
                    </div>
                  </td>
                  <td className="py-4 px-6 text-center">
                    <Skeleton className="h-4 w-40 mx-auto" />
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex justify-center gap-2">
                      <Skeleton className="h-6 w-24 rounded-full" />
                      <Skeleton className="h-6 w-20 rounded-full" />
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex items-center justify-end gap-2">
                      <Skeleton className="w-7 h-7 rounded-md" />
                      <Skeleton className="w-7 h-7 rounded-md" />
                      <Skeleton className="w-7 h-7 rounded-md" />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    );
  }

  if (!filteredUsers || filteredUsers.length === 0) {
    return (
      <div className="flex-1 min-h-[calc(100vh-215px)] flex flex-col items-center justify-center py-20 px-4 text-center bg-white/60 backdrop-blur-xl border border-slate-150 rounded-2xl shadow-3xs my-auto">
        <div className="w-14 h-14 bg-slate-50 border border-slate-100 rounded-full flex items-center justify-center mb-4 text-slate-350">
          <User className="w-7 h-7" />
        </div>
        <h3 className="text-sm font-bold text-slate-800">
          No system accounts found
        </h3>
        <p className="text-xs text-slate-400 mt-1 max-w-[280px]">
          There are no system accounts registered in the database.
        </p>
      </div>
    );
  }

  return (
    <Card
      className="flex-1 min-h-0 overflow-hidden border border-[#1865F2]/12 rounded-2xl bg-white flex flex-col"
      style={{ boxShadow: '0 8px 32px rgba(24, 101, 242, 0.08)' }}
    >
      {/* Integrated Modern Pagination Header */}
      {totalUsers > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between border-b border-gray-150/70 py-2.5 px-4 bg-slate-50/50 gap-3 shrink-0">
          <div className="text-xs text-slate-550 font-bold tracking-wide">
            Showing <span className="text-[#1865F2] font-black">{Math.min(totalUsers, (currentPage - 1) * limit + 1)}</span> – <span className="text-[#1865F2] font-black">{Math.min(totalUsers, currentPage * limit)}</span> of <span className="text-slate-805 font-black">{totalUsers}</span> system accounts
          </div>
          
          <div className="flex items-center gap-1 bg-white border border-slate-200/50 p-1 rounded-xl shadow-2xs">
            <button
              type="button"
              onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className={`w-8 h-8 flex items-center justify-center rounded-lg transition-all ${
                currentPage === 1 ? 'text-slate-200 cursor-not-allowed' : 'text-[#1865F2] hover:bg-slate-50 cursor-pointer'
              }`}
              title="Previous Page"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            
            {getPageNumbers()[0] > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => setCurrentPage(1)}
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
                onClick={() => setCurrentPage(pageNumber)}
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
                  onClick={() => setCurrentPage(totalPages)}
                  className="w-8 h-8 text-xs font-bold rounded-lg transition-all text-slate-550 hover:bg-slate-50 cursor-pointer"
                >
                  {totalPages}
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className={`w-8 h-8 flex items-center justify-center rounded-lg transition-all ${
                currentPage === totalPages ? 'text-slate-200 cursor-not-allowed' : 'text-[#1865F2] hover:bg-slate-50 cursor-pointer'
              }`}
              title="Next Page"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 min-h-0 overflow-auto custom-scrollbar">
        <table className="w-full text-left border-collapse border border-gray-200">
          <thead className="sticky top-0 z-10 shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
            <tr className="border-b border-gray-150/80 text-xs font-bold text-gray-400 uppercase tracking-wider">
              <th className="py-4 px-6 bg-slate-50">Name</th>
              <th className="py-4 px-6 bg-slate-50 text-center">Email Address</th>
              <th className="py-4 px-6 bg-slate-50 text-center">Campuses</th>
              <th className="py-4 px-6 bg-slate-50 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 text-xs">
            {paginatedUsers.map((u, userIndex) => {
              const colors = getRoleColor(u.role);
              const isCurrentUser = u.id === currentUser?.id;
              const rawUserCampusIds = u.campusIds || u.campus_ids || (u.campusId || u.campus_id ? [String(u.campusId || u.campus_id)] : []);
              const hasFullAccess = u.role === ROLES.SUPER_ADMIN || u.role === ROLES.SPECIAL_ADMIN || u.role === 'special_admin' || rawUserCampusIds.map(String).includes("all");

              const assignedCampusesMap = new Map();
              if (Array.isArray(u.assigned_campuses)) {
                u.assigned_campuses.forEach((ac) => {
                  const cid = String(ac.campus_id || ac.id || '');
                  if (cid && !assignedCampusesMap.has(cid)) {
                    assignedCampusesMap.set(cid, {
                      id: cid,
                      campus_id: cid,
                      name: ac.campus_name || ac.name || 'Campus',
                      campus_name: ac.campus_name || ac.name || 'Campus',
                    });
                  }
                });
              }
              rawUserCampusIds.forEach((rawCid) => {
                const cid = String(rawCid || '');
                if (!cid || cid === 'all' || assignedCampusesMap.has(cid)) return;
                const matched = (campuses || []).find((c) => String(c.id || c.campus_id) === cid);
                if (matched) {
                  assignedCampusesMap.set(cid, matched);
                }
              });
              const assignedCampuses = Array.from(assignedCampusesMap.values());

              return (
                <tr key={u.id} className="hover:bg-gray-50/60 transition-all duration-150 group">
                  <td className="py-4 px-6">
                    <div className="flex flex-col gap-1.5 items-start">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-gray-900">
                          {u.name || u.admin_name || u.email || 'Admin User'}
                        </span>
                        {isCurrentUser && (
                          <span className="text-[9px] font-black text-blue-600 bg-blue-50/80 px-1.5 py-0.5 rounded-md border border-blue-100/50 uppercase tracking-wider shrink-0">
                            You
                          </span>
                        )}
                      </div>
                      <span
                        className="inline-flex items-center justify-center px-2 py-0.5 text-[10px] font-extrabold rounded-md border shadow-3xs uppercase tracking-wider whitespace-nowrap"
                        style={{
                          backgroundColor: colors.bg,
                          color: colors.text,
                          borderColor: colors.text + '20',
                        }}
                      >
                        {u.role === ROLES.SPECIAL_ADMIN || u.role === 'special_admin' ? 'SUPER ADMIN' : u.role ? u.role.toUpperCase().replace('_', ' ') : 'ADMIN'}
                      </span>
                    </div>
                  </td>
                  <td className="py-4 px-6 text-center text-gray-500 font-medium font-mono text-[11px]">
                    {u.email || u.admin_email || '-'}
                  </td>
                  <td className="py-4 px-6 text-center">
                    {hasFullAccess ? (
                      <span className="px-2.5 py-1 text-[11px] font-black rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-100/50 shadow-2xs uppercase tracking-wider inline-block text-center">
                        Full Access
                      </span>
                    ) : assignedCampuses.length === 0 ? (
                      <span className="text-gray-300 italic">No campuses assigned</span>
                    ) : (() => {
                      const visibleCampuses = assignedCampuses.slice(0, 2);
                      const remainingCampuses = assignedCampuses.slice(2);
                      const showAbove = userIndex >= 3;
                      const isPinned = activePopover?.type === 'campuses' && activePopover?.id === u.id;

                      return (
                        <div className="flex items-center justify-center gap-1.5 flex-wrap">
                          {visibleCampuses.map((camp) => (
                            <span
                              key={camp.id || camp.campus_id}
                              title={camp.name || camp.campus_name}
                              className="px-2.5 py-1 text-[10.5px] font-bold rounded-md border flex items-center gap-1.5 shadow-2xs"
                              style={{
                                backgroundColor: '#102A4308',
                                color: '#102A43',
                                borderColor: '#102A4315'
                              }}
                            >
                              <MapPin className="w-3.5 h-3.5 text-[#1865F2] shrink-0" />
                              <span className="truncate max-w-[130px]">{camp.name || camp.campus_name}</span>
                            </span>
                          ))}

                          {remainingCampuses.length > 0 && (
                            <div className="relative group/campuses" data-popover-root>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActivePopover(prev => 
                                    prev?.type === 'campuses' && prev?.id === u.id ? null : { type: 'campuses', id: u.id }
                                  );
                                }}
                                className={`px-2 py-1 rounded-md text-[10.5px] font-bold border cursor-pointer transition-all flex items-center justify-center shadow-2xs ${
                                  isPinned
                                    ? 'bg-[#1865F2] text-white border-[#1865F2]'
                                    : 'bg-[#1865F2]/10 hover:bg-[#1865F2]/20 text-[#1865F2] border-[#1865F2]/20'
                                }`}
                                title={`+${remainingCampuses.length} more campuses`}
                              >
                                +{remainingCampuses.length}
                              </button>
                              <div
                                onClick={(e) => e.stopPropagation()}
                                className={`${
                                  isPinned
                                    ? 'visible opacity-100'
                                    : 'invisible opacity-0 group-hover/campuses:visible group-hover/campuses:opacity-100'
                                } transition-all duration-200 absolute left-1/2 -translate-x-1/2 z-50 pointer-events-auto w-56 ${
                                  showAbove
                                    ? 'bottom-full mb-2'
                                    : 'top-full mt-2'
                                }`}
                              >
                                {!showAbove && (
                                  <div className="w-2.5 h-2.5 bg-white rotate-45 mx-auto mb-[-5px] border-l border-t border-slate-200/80 relative z-10"></div>
                                )}
                                <div className="bg-white text-slate-800 rounded-xl p-3 shadow-2xl border border-slate-200/80 relative text-left">
                                  <div className="flex items-center justify-between pb-2 border-b border-slate-100 mb-2">
                                    <div className="flex items-center gap-1.5">
                                      <MapPin className="w-3.5 h-3.5 text-[#1865F2]" />
                                      <span className="text-[11px] font-bold text-slate-700">
                                        All Campuses ({assignedCampuses.length})
                                      </span>
                                    </div>
                                    {isPinned && (
                                      <button
                                        type="button"
                                        onClick={() => setActivePopover(null)}
                                        className="p-0.5 rounded text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                                      >
                                        <X className="w-3 h-3" />
                                      </button>
                                    )}
                                  </div>
                                  <div className="space-y-1 max-h-48 overflow-y-auto custom-scrollbar pr-1">
                                    {assignedCampuses.map((camp, idx) => (
                                      <div key={idx} className="flex items-center gap-2 text-[11px] text-slate-600 py-0.5">
                                        <span className="w-1.5 h-1.5 rounded-full bg-[#1865F2] shrink-0"></span>
                                        <span className="truncate">{camp.name || camp.campus_name}</span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                                {showAbove && (
                                  <div className="w-2.5 h-2.5 bg-white rotate-45 mx-auto -mt-1.5 border-r border-b border-slate-200/80 relative z-10"></div>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </td>



                  <td className="py-4 px-6 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => handleEdit(u)}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-[#1865F2] hover:bg-slate-50 transition-all cursor-pointer"
                        title="Edit Account"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleRoleSwitch && handleRoleSwitch(u)}
                        disabled={isCurrentUser || (currentUser?.role === 'special_admin' && u.role === 'super_admin')}
                        className={`p-1.5 rounded-lg transition-all ${
                          isCurrentUser || (currentUser?.role === 'special_admin' && u.role === 'super_admin')
                            ? 'text-slate-200 cursor-not-allowed bg-transparent'
                            : 'text-gray-400 hover:text-[#1865F2] hover:bg-slate-50 cursor-pointer'
                        }`}
                        title={
                          isCurrentUser
                            ? 'Cannot switch current session role'
                            : (currentUser?.role === 'special_admin' && u.role === 'super_admin')
                              ? 'Cannot switch super admin role'
                              : 'Switch Role'
                        }
                      >
                        <ArrowLeftRight className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(u.id, u.name)}
                        disabled={isCurrentUser || (currentUser?.role === 'special_admin' && u.role === 'super_admin')}
                        className={`p-1.5 rounded-lg transition-all ${
                          isCurrentUser || (currentUser?.role === 'special_admin' && u.role === 'super_admin')
                            ? 'text-slate-200 cursor-not-allowed bg-transparent'
                            : 'text-gray-400 hover:text-red-650 hover:bg-red-50 cursor-pointer'
                        }`}
                        title={isCurrentUser ? 'Cannot delete current session' : (currentUser?.role === 'special_admin' && u.role === 'super_admin') ? 'Cannot delete super admin account' : 'Delete Account'}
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
