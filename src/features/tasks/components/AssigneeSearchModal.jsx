import { useState, useEffect } from 'react';
import { Modal } from '../../../components/ui/Modal';
import { Button } from '../../../components/ui/Button';
import { Search, Loader2, Users, Mail, User, Phone } from 'lucide-react';
import api from '../../../utils/api';
import { useAuthStore } from '../../../store/useAuthStore';

export default function AssigneeSearchModal({
  showModal,
  setShowModal,
  onSelectAssignee,
  isMultiSelect = false,
  selectedAssignees = []
}) {
  const { user: currentUser } = useAuthStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [results, setResults] = useState([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [activeTab, setActiveTab] = useState('All');

  const baseFilteredResults = results.filter(user => {
    if (['super_admin', 'special_admin', 'director', 'sub_director', 'owner'].includes(currentUser?.role)) {
      return true;
    }
    return !['super_admin', 'special_admin'].includes(user.role);
  });

  const availableRoles = [...new Set(baseFilteredResults.map(u => u.role))].filter(Boolean);
  const tabs = ['All', ...availableRoles];

  const displayResults = baseFilteredResults.filter(user => 
    activeTab === 'All' || user.role === activeTab || !tabs.includes(activeTab)
  );

  const formatRoleTab = (role) => {
    if (role === 'All') return 'All';
    return role.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ') + 's';
  };
  
  // Debounce logic
  useEffect(() => {
    const timerId = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 500);
    return () => clearTimeout(timerId);
  }, [searchQuery]);

  const searchUsers = async (q) => {
    try {
      setIsSearching(true);
      const res = await api.get('/admin-users', {
        params: {
          search: q || undefined
        }
      });
      setResults(res.data || []);
      setHasSearched(true);
    } catch (err) {
      console.error('Failed to search users', err);
      setResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (showModal) {
      searchUsers(debouncedQuery);
    }
  }, [debouncedQuery, showModal]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const handleClose = () => {
    setShowModal(false);
    setSearchQuery('');
    setResults([]);
    setActiveTab('All');
    setHasSearched(false);
  };


  return (
    <Modal
      open={showModal}
      onClose={handleClose}
      title="Select Assignee"
      subtitle="Search for a director or teacher to assign this task."
      icon={Search}
      size="full"
      className="h-[96vh]"
      contentClassName="pt-4 px-5 pb-4 sm:px-7 sm:pt-5 sm:pb-5 flex-1 min-h-0 flex flex-col overflow-hidden"
    >
      <div className="flex-1 min-h-0 flex flex-col gap-4">
        {/* Search Bar */}
        <div className="relative shrink-0">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-gray-400" />
          </div>
          <input
            type="text"
            className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-xl leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-[#1865F2] focus:border-[#1865F2] sm:text-sm shadow-sm transition-all"
            placeholder="Search by name or email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {isSearching && (
            <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
              <Loader2 className="h-4 w-4 text-gray-400 animate-spin" />
            </div>
          )}
        </div>

        {/* Tabs */}
        {hasSearched && tabs.length > 1 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar border-b border-slate-100 shrink-0">
            {tabs.map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-3 py-2 text-[13px] font-bold whitespace-nowrap border-b-2 transition-colors ${
                  (activeTab === tab || (activeTab !== 'All' && !tabs.includes(activeTab) && tab === 'All'))
                    ? 'border-[#1865F2] text-[#1865F2]'
                    : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
                }`}
              >
                {formatRoleTab(tab)}
              </button>
            ))}
          </div>
        )}

        {/* Results */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl flex-1 min-h-0 overflow-y-auto p-3 shadow-inner custom-scrollbar">
          {isSearching ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 p-1">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                <div
                  key={i}
                  className="bg-white border border-slate-200/80 p-3.5 rounded-xl shadow-sm flex flex-col justify-between gap-3 animate-pulse"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-slate-200/90 shrink-0" />
                    <div className="min-w-0 flex-1 space-y-2 pt-0.5">
                      <div className="h-3.5 bg-slate-200/90 rounded-md w-3/4" />
                      <div className="h-2.5 bg-slate-100 rounded-md w-full" />
                      <div className="h-2.5 bg-slate-100 rounded-md w-2/3" />
                    </div>
                  </div>
                  <div className="mt-auto pt-1">
                    <div className="h-7 w-full bg-slate-100 rounded-lg border border-slate-200/60" />
                  </div>
                </div>
              ))}
            </div>
          ) : displayResults.length === 0 && hasSearched ? (
            <div className="flex flex-col items-center justify-center h-full text-gray-500 min-h-[260px]">
              <Users className="w-10 h-10 mb-3 text-slate-300" />
              <p className="text-sm font-semibold text-slate-600">No users found.</p>
              <p className="text-xs text-slate-400 mt-1 max-w-sm text-center">
                Try adjusting your search terms or changing the selected role.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 p-1">
              {displayResults.map((user) => {
                const isSelected = isMultiSelect && selectedAssignees.some(
                  a => (a.admin_id || a.id) === user.admin_id
                );
                
                return (
                <div 
                  key={user.admin_id}
                  className={`group bg-white border p-3.5 rounded-xl shadow-sm hover:shadow-md transition-all flex flex-col justify-between h-full gap-3 relative overflow-hidden ${
                    isSelected 
                      ? 'border-[#1865F2] ring-1 ring-[#1865F2]/20' 
                      : 'border-slate-200 hover:border-[#1865F2] hover:ring-1 hover:ring-[#1865F2]/20'
                  }`}
                >
                  <div className={`absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#1865F2]/40 via-[#1865F2] to-[#1865F2]/40 transition-opacity duration-300 ${
                    isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                  }`}></div>

                  <div className="flex flex-col gap-3">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-50 to-slate-50 border border-blue-100 flex items-center justify-center shrink-0 shadow-sm relative">
                        <User className="w-5 h-5 text-blue-600" />
                        <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-500 border-2 border-white rounded-full"></div>
                      </div>
                      <div className="min-w-0 flex-1">
                        <h4 className="text-[14px] font-extrabold text-slate-800 truncate leading-snug">
                          {user.name || user.admin_name || 'Unknown User'}
                        </h4>
                        <div className="flex flex-col gap-0.5 mt-1">
                          {(user.email || user.admin_email) && (
                            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-medium group-hover:text-slate-700 transition-colors">
                              <Mail className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-500 transition-colors" />
                              <span className="truncate">{user.email || user.admin_email}</span>
                            </div>
                          )}
                          {(user.phone || user.admin_phone) && (
                            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-medium group-hover:text-slate-700 transition-colors">
                              <Phone className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-500 transition-colors" />
                              <span className="truncate">{user.phone || user.admin_phone}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                    
                  </div>
                  
                  <div className="mt-auto pt-1">
                    <button 
                      className={`w-full flex items-center justify-center gap-2 py-1.5 px-4 text-xs font-bold rounded-lg transition-all shadow-sm border ${
                        isSelected 
                          ? 'bg-red-50 text-red-600 border-red-200 hover:bg-red-100' 
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-[#1865F2] hover:border-[#1865F2] hover:text-white'
                      }`}
                      onClick={() => {
                        onSelectAssignee(user);
                        if (!isMultiSelect) {
                          handleClose();
                        }
                      }}
                    >
                      {isSelected ? 'Remove' : 'Select'}
                    </button>
                  </div>
                </div>
              )})}
            </div>
          )}
        </div>
      </div>
      
      <div className="flex justify-end pt-3 mt-3 border-t border-slate-100 gap-2 shrink-0">
         <Button variant="ghost" onClick={handleClose}>Cancel</Button>
         {isMultiSelect && (
           <Button variant="primary" onClick={handleClose}>Done</Button>
         )}
      </div>
    </Modal>
  );
}
