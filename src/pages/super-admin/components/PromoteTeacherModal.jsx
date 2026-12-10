import { useState, useMemo } from 'react';
import { Modal } from '../../../components/ui/Modal';
import { Search, UserPlus } from 'lucide-react';

export default function PromoteTeacherModal({ open, onClose, users, onSelectTeacher }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');

  const usersList = useMemo(() => {
    if (!users) return [];
    return users.filter(u => 
      u.role === 'teacher' || u.role === 'TEACHER' || 
      u.role === 'group_admin' || u.role === 'GROUP_ADMIN' ||
      u.role === 'owner' || u.role === 'OWNER'
    );
  }, [users]);

  const filteredUsers = useMemo(() => {
    let list = usersList;
    if (roleFilter !== 'all') {
      if (roleFilter === 'director' || roleFilter === 'group_admin') {
        list = list.filter(u => {
          const r = (u.role || '').toLowerCase();
          return r === 'director' || r === 'group_admin';
        });
      } else if (roleFilter === 'sub_director' || roleFilter === 'admin') {
        list = list.filter(u => {
          const r = (u.role || '').toLowerCase();
          return r === 'sub_director' || r === 'admin';
        });
      } else {
        list = list.filter(u => (u.role || '').toLowerCase() === roleFilter);
      }
    }
    const q = searchQuery.toLowerCase().trim();
    if (!q) return list;
    return list.filter(u => 
      (u.name || '').toLowerCase().includes(q) || 
      (u.email || '').toLowerCase().includes(q)
    );
  }, [usersList, searchQuery, roleFilter]);

  return (
    <Modal
      open={open}
      onClose={() => {
        onClose();
        setSearchQuery('');
        setRoleFilter('all');
      }}
      title="Switch Roles"
      size="lg"
    >
      <div className="space-y-4 pt-2">
        <p className="text-xs text-slate-500 font-medium">
          Search for an account below. Once selected, you can switch their role and assign them new campuses.
        </p>

        {/* Filters and Search */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1865F2]/60 pointer-events-none" />
            <input
              type="text"
              placeholder="Search accounts by name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200/80 focus:bg-white focus:border-[#1865F2] focus:ring-2 focus:ring-[#1865F2]/10 focus:outline-none transition-all text-xs text-slate-700 rounded-xl placeholder-gray-400 font-medium"
            />
          </div>
          <div className="flex bg-slate-50 border border-slate-200/80 rounded-xl p-1">
            <button
              onClick={() => setRoleFilter('all')}
              className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all ${roleFilter === 'all' ? 'bg-white text-slate-800 shadow-sm border border-slate-200/50' : 'text-slate-500 hover:text-slate-700'}`}
            >
              All
            </button>
            <button
              onClick={() => setRoleFilter('owner')}
              className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all ${roleFilter === 'owner' ? 'bg-white text-slate-800 shadow-sm border border-slate-200/50' : 'text-slate-500 hover:text-slate-700'}`}
            >
              Owners
            </button>
            <button
              onClick={() => setRoleFilter('director')}
              className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all ${roleFilter === 'director' || roleFilter === 'group_admin' ? 'bg-white text-slate-800 shadow-sm border border-slate-200/50' : 'text-slate-500 hover:text-slate-700'}`}
            >
              Directors
            </button>
            <button
              onClick={() => setRoleFilter('sub_director')}
              className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all ${roleFilter === 'sub_director' || roleFilter === 'admin' ? 'bg-white text-slate-800 shadow-sm border border-slate-200/50' : 'text-slate-500 hover:text-slate-700'}`}
            >
              Sub Directors
            </button>
            <button
              onClick={() => setRoleFilter('teacher')}
              className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all ${roleFilter === 'teacher' ? 'bg-white text-slate-800 shadow-sm border border-slate-200/50' : 'text-slate-500 hover:text-slate-700'}`}
            >
              Teachers
            </button>
          </div>
        </div>

        {/* User List */}
        <div className="max-h-[300px] overflow-y-auto bg-slate-50/60 p-2 rounded-2xl border border-slate-150 custom-scrollbar space-y-1.5">
          {filteredUsers.length === 0 ? (
            <div className="py-8 text-center text-slate-400">
              <p className="text-xs font-semibold">No accounts found</p>
            </div>
          ) : (
            filteredUsers.map(user => (
              <button
                key={user.id}
                onClick={() => {
                  onSelectTeacher(user);
                  onClose();
                  setSearchQuery('');
                  setRoleFilter('all');
                }}
                className="w-full flex items-center justify-between p-3 rounded-xl border border-slate-150 bg-white hover:border-[#1865F2]/30 hover:bg-[#1865F2]/5 transition-all text-left group"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold text-slate-800 truncate">{user.name}</p>
                    <span className="text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 shrink-0">
                      {((user.role === 'group_admin' ? 'director' : (user.role === 'admin' ? 'sub_director' : user.role)) || '').replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
                </div>
                <div className="opacity-0 group-hover:opacity-100 transition-opacity pl-3">
                  <div className="bg-[#1865F2] text-white p-1.5 rounded-lg">
                    <UserPlus className="w-4 h-4" />
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </Modal>
  );
}
