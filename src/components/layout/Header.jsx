import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell,
  Search,
  Plus,
  LogOut,
  Menu,
  ArrowRightLeft,
  ChevronDown,
  Laptop,
  Smartphone,
  MoreVertical,
} from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import api from '../../services/api';
import TransferAlertModal from '../transfer-alerts/TransferAlertModal';

const mockNotifications = [
  {
    id: 1,
    title: 'New activity published',
    message: 'Drawing Session has been published for Kindergarten A',
    time: '5 min ago',
    type: 'activity',
  },
  {
    id: 2,
    title: 'New feedback received',
    message: 'Michael Thompson submitted feedback for Emma Johnson',
    time: '1 hour ago',
    type: 'feedback',
  },
];

export default function Header({ onMenuClick, title, showMenuButton = false }) {
  const { user, logout } = useAuthStore();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [pendingTransferCount, setPendingTransferCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');

  const isAdmin = user?.role && user?.role !== 'teacher' && user?.role !== 'parent';

  const fetchPendingTransferCount = async () => {
    if (!isAdmin) return;
    try {
      const res = await api.get('/admin/transfer-alerts/count');
      setPendingTransferCount(res.data?.pending_count || 0);
    } catch (err) {
      console.warn('Failed to fetch pending transfer count:', err);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchPendingTransferCount();
      const interval = setInterval(fetchPendingTransferCount, 30000); // 30s polling
      return () => clearInterval(interval);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin]);

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-gray-200">
      <div className="flex items-center justify-between h-16 px-4 lg:px-6">
        {/* Left side */}
        <div className="flex items-center gap-4">
          <button
            onClick={onMenuClick}
            className={`p-2 hover:bg-gray-100 rounded-xl ${showMenuButton ? '' : 'lg:hidden'}`}
          >
            <Menu className="w-5 h-5" />
          </button>
          <h1 className="text-xl font-semibold text-gray-900 hidden sm:block">
            {title}
          </h1>
        </div>

        {/* Right side */}
        <div className="flex items-center gap-2 lg:gap-4">
          {/* Search */}
          <div className="hidden md:block relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1865F2]/60" />
            <input
              type="text"
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-64 pl-10 pr-4 py-2 bg-[#1865F2]/5 hover:bg-[#1865F2]/8 border border-[#1865F2]/15 focus:bg-white focus:border-[#1865F2]/40 focus:ring-2 focus:ring-[#1865F2]/5 focus:outline-none transition-all rounded-xl text-sm placeholder-gray-400"
            />
          </div>

          {/* Quick Actions */}
          <button className="hidden lg:flex items-center gap-2 px-4 py-2 bg-accent text-white rounded-xl text-sm font-medium hover:bg-accent/90 transition-colors">
            <Plus className="w-4 h-4" />
            <span>Quick Add</span>
          </button>

          {/* Camp Transfer Alerts Button (Admin Only) */}
          {isAdmin && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowTransferModal(true)}
                className={`relative p-2 rounded-xl transition-all flex items-center gap-1.5 ${
                  pendingTransferCount > 0
                    ? 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 border border-amber-500/30 shadow-xs animate-pulse'
                    : 'hover:bg-gray-100 text-gray-600'
                }`}
                title="Camp Transfer Requests"
              >
                <ArrowRightLeft className="w-5 h-5" />
                {pendingTransferCount > 0 && (
                  <span className="px-1.5 py-0.2 bg-amber-600 text-white text-[10px] font-black rounded-full shadow-xs">
                    {pendingTransferCount}
                  </span>
                )}
              </button>
            </div>
          )}

          {/* Notifications */}
          <div className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="relative p-2 hover:bg-gray-100 rounded-xl transition-colors"
            >
              <Bell className="w-5 h-5 text-gray-600" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-accent rounded-full" />
            </button>

            <AnimatePresence>
              {showNotifications && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  className="absolute right-0 top-full mt-2 w-80 bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden"
                >
                  <div className="p-4 border-b border-gray-100">
                    <h3 className="font-semibold text-gray-900">Notifications</h3>
                  </div>
                  <div className="max-h-80 overflow-y-auto">
                    {mockNotifications.map((notification) => (
                      <div
                        key={notification.id}
                        className="p-4 hover:bg-gray-50 border-b border-gray-100 last:border-b-0 cursor-pointer"
                      >
                        <p className="text-sm font-medium text-gray-900">
                          {notification.title}
                        </p>
                        <p className="text-sm text-gray-600 mt-1">
                          {notification.message}
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                          {notification.time}
                        </p>
                      </div>
                    ))}
                  </div>
                  <div className="p-3 border-t border-gray-100">
                    <button className="w-full text-center text-sm text-primary font-medium hover:underline">
                      View all notifications
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* User Menu & Session Panel */}
          <div className="relative">
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="flex items-center gap-2 p-1.5 pl-2 hover:bg-slate-100 rounded-2xl transition-colors cursor-pointer border border-transparent hover:border-slate-200"
            >
              <div className="w-8 h-8 rounded-full bg-slate-500 text-white font-bold text-xs flex items-center justify-center shrink-0">
                {(user?.name || 'A')[0]?.toUpperCase()}
              </div>
              <span className="text-xs font-bold text-slate-800 hidden sm:inline">
                {user?.name?.split(' ')[0] || 'Aarif'}
              </span>
              <ChevronDown className={`w-3.5 h-3.5 text-slate-500 transition-transform duration-200 ${showUserMenu ? 'rotate-180' : ''}`} />
            </button>

            <AnimatePresence>
              {showUserMenu && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  className="absolute right-0 top-full mt-2 w-80 bg-white rounded-3xl shadow-2xl shadow-slate-900/15 border border-slate-200/90 overflow-hidden z-50 text-left p-5 select-none"
                >
                  {/* Account Header */}
                  <div className="flex items-center gap-3.5 pb-4 border-b border-slate-100">
                    <div className="w-12 h-12 rounded-full bg-slate-500 text-white font-bold text-lg flex items-center justify-center shrink-0 shadow-xs">
                      {(user?.name || 'A')[0]?.toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-slate-900 text-sm truncate">{user?.name || 'Aarif'}</p>
                      <p className="text-xs text-slate-400 truncate mt-0.5">{user?.email || 'aarif@LevelUp Academy.school'}</p>
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/70 mt-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Active
                      </span>
                    </div>
                  </div>

                  {/* Sessions Section */}
                  <div className="pt-3.5 pb-1">
                    <div className="flex items-center justify-between pb-2.5">
                      <span className="text-xs font-extrabold text-slate-900 tracking-tight">Sessions</span>
                      <button type="button" className="text-xs font-bold text-[#1865F2] hover:underline cursor-pointer">
                        See all
                      </button>
                    </div>

                    <div className="space-y-2">
                      {/* Session 1: Current Device */}
                      <div className="flex items-start justify-between p-2 rounded-xl hover:bg-slate-50/80 transition-colors">
                        <div className="flex items-start gap-2.5">
                          <div className="w-6 h-6 rounded-lg bg-blue-50 text-[#1865F2] flex items-center justify-center shrink-0 mt-0.5">
                            <Laptop className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-bold text-slate-800">Windows • Chrome</span>
                              <span className="text-[10px] font-bold text-white bg-[#1865F2] px-1.5 py-0.2 rounded-md">
                                Current
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400 mt-0.5">Chennai, India • Active now</p>
                          </div>
                        </div>
                      </div>

                      {/* Session 2 */}
                      <div className="flex items-start justify-between p-2 rounded-xl hover:bg-slate-50/80 transition-colors">
                        <div className="flex items-start gap-2.5">
                          <div className="w-6 h-6 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center shrink-0 mt-0.5">
                            <Smartphone className="w-4 h-4" />
                          </div>
                          <div>
                            <span className="text-xs font-bold text-slate-800">Android • Chrome</span>
                            <p className="text-[11px] text-slate-400 mt-0.5">Coimbatore, India • 2 hours ago</p>
                          </div>
                        </div>
                        <MoreVertical className="w-4 h-4 text-slate-400 hover:text-slate-600 cursor-pointer" />
                      </div>

                      {/* Session 3 */}
                      <div className="flex items-start justify-between p-2 rounded-xl hover:bg-slate-50/80 transition-colors">
                        <div className="flex items-start gap-2.5">
                          <div className="w-6 h-6 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center shrink-0 mt-0.5">
                            <Laptop className="w-4 h-4" />
                          </div>
                          <div>
                            <span className="text-xs font-bold text-slate-800">Windows • Edge</span>
                            <p className="text-[11px] text-slate-400 mt-0.5">Bengaluru, India • 1 day ago</p>
                          </div>
                        </div>
                        <MoreVertical className="w-4 h-4 text-slate-400 hover:text-slate-600 cursor-pointer" />
                      </div>
                    </div>
                  </div>

                  {/* Logout from all devices Action */}
                  <div className="pt-2 mt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => {
                        logout();
                        setShowUserMenu(false);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl hover:bg-rose-50 text-rose-600 text-xs font-bold transition-colors cursor-pointer"
                    >
                      <LogOut className="w-4 h-4 text-rose-500" />
                      <span>Logout from all devices</span>
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Transfer Alert Modal */}
      {isAdmin && (
        <TransferAlertModal
          isOpen={showTransferModal}
          onClose={() => setShowTransferModal(false)}
          onAlertResolved={() => fetchPendingTransferCount()}
        />
      )}
    </header>
  );
}
