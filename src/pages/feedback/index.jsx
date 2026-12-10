import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useFeedback } from './hooks/useFeedback';
import { Card } from '../../components/ui/Card';
import { 
  ChevronDown,
  Inbox,
  MailCheck,
  MessageSquare,
  Layers
} from 'lucide-react';
import FeedbackTable from './components/FeedbackTable';
import CampusBadge from '../../components/ui/CampusBadge';
import noFeedbackIllustration from '../../assets/student-no-data.png';

export default function Feedback({ campId: propCampId }) {
  const [reportType, setReportType] = useState('daily');
  const {
    isLoading,
    activeTab,
    setLocalTab,
    displayedFeedback,
    unreadCount,
    readCount,
    handleToggleRead,
    navigate,
  } = useFeedback({ propCampId, reportType });

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.04
      }
    }
  };

  const cardVariants = {
    hidden: { opacity: 0, y: 12 },
    show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 140, damping: 20 } }
  };

  const filterOptions = [
    { 
      value: 'unread', 
      label: 'Unread', 
      count: unreadCount, 
      icon: Inbox,
      color: 'text-[#1865F2]',
      bgColor: 'bg-[#1865F2]/10',
      countBg: unreadCount > 0 ? 'bg-red-500 text-white' : 'bg-slate-200 text-slate-400'
    },
    { 
      value: 'read', 
      label: 'Read', 
      count: readCount, 
      icon: MailCheck,
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-500/10',
      countBg: 'bg-slate-200 text-slate-500'
    },
  ];

  const activeFilter = filterOptions.find(f => f.value === activeTab) || filterOptions[0];
  const ActiveIcon = activeFilter.icon;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className={`w-full font-sans animate-in fade-in duration-200 pb-2 mb-2 min-h-[calc(100vh-80px)] flex flex-col ${propCampId ? "space-y-3 relative" : "space-y-3 pt-2"}`}
    >
      {/* Absolute dropdown when inside a camp */}
      {propCampId && (
        <div className="absolute -top-16 right-0 z-30" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-white border border-slate-200 shadow-[0_2px_12px_rgba(0,0,0,0.04)] hover:border-[#1865F2]/30 hover:shadow-[0_4px_20px_rgba(24,101,242,0.08)] transition-all duration-200 min-w-[140px]"
          >
            <div className={`w-7 h-7 rounded-lg ${activeFilter.bgColor} flex items-center justify-center`}>
              <ActiveIcon className={`w-3.5 h-3.5 ${activeFilter.color}`} />
            </div>
            <div className="flex-1 text-left">
              <span className="text-xs font-extrabold text-slate-800">{activeFilter.label}</span>
            </div>
            <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${dropdownOpen ? 'rotate-180' : ''}`} />
          </button>
          
          <AnimatePresence>
            {dropdownOpen && (
              <motion.div
                initial={{ opacity: 0, y: -8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.96 }}
                transition={{ duration: 0.15 }}
                className="absolute right-0 mt-2 w-full min-w-[150px] bg-white border border-slate-200 rounded-xl shadow-[0_12px_40px_rgba(0,0,0,0.1)] z-30 overflow-hidden"
              >
                {filterOptions.map((option) => {
                  const OptionIcon = option.icon;
                  const isActive = activeTab === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => {
                        setLocalTab(option.value);
                        setDropdownOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-all duration-150 ${
                        isActive 
                          ? 'bg-[#1865F2]/5 border-l-2 border-l-[#1865F2]' 
                          : 'hover:bg-slate-50 border-l-2 border-l-transparent'
                      }`}
                    >
                      <div className={`w-7 h-7 rounded-lg ${option.bgColor} flex items-center justify-center`}>
                        <OptionIcon className={`w-3.5 h-3.5 ${option.color}`} />
                      </div>
                      <span className={`text-xs font-bold flex-1 ${isActive ? 'text-[#1865F2]' : 'text-slate-600'}`}>
                        {option.label}
                      </span>
                    </button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Page Header (rendered only globally, not when inside a camp) */}
      {!propCampId && (
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 pb-2.5 border-b border-slate-100">
          <div>
            <CampusBadge />
            <h2 className="w-fit text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              Parent Feedbacks
            </h2>
            <p className="text-slate-500 text-xs sm:text-sm mt-1 font-normal">
              Review and manage parental reviews and student experience feedback.
            </p>
          </div>

          {/* Filter Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-white border border-slate-200 shadow-[0_2px_12px_rgba(0,0,0,0.04)] hover:border-[#1865F2]/30 hover:shadow-[0_4px_20px_rgba(24,101,242,0.08)] transition-all duration-200 min-w-[140px]"
            >
              <div className={`w-7 h-7 rounded-lg ${activeFilter.bgColor} flex items-center justify-center`}>
                <ActiveIcon className={`w-3.5 h-3.5 ${activeFilter.color}`} />
              </div>
              <div className="flex-1 text-left">
                <span className="text-xs font-extrabold text-slate-800">{activeFilter.label}</span>
              </div>
              <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${dropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {/* Dropdown Menu */}
            <AnimatePresence>
              {dropdownOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.96 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 mt-2 w-full min-w-[150px] bg-white border border-slate-200 rounded-xl shadow-[0_12px_40px_rgba(0,0,0,0.1)] z-30 overflow-hidden"
                >
                  {filterOptions.map((option) => {
                    const OptionIcon = option.icon;
                    const isActive = activeTab === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => {
                          const targetTab = option.value === 'read' ? 'readed' : 'unreded';
                          navigate(`/feedback/${targetTab}`);
                          setDropdownOpen(false);
                        }}
                        className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-all duration-150 ${
                          isActive 
                            ? 'bg-[#1865F2]/5 border-l-2 border-l-[#1865F2]' 
                            : 'hover:bg-slate-50 border-l-2 border-l-transparent'
                        }`}
                      >
                        <div className={`w-7 h-7 rounded-lg ${option.bgColor} flex items-center justify-center`}>
                          <OptionIcon className={`w-3.5 h-3.5 ${option.color}`} />
                        </div>
                        <span className={`text-xs font-bold flex-1 text-left ${isActive ? 'text-[#1865F2]' : 'text-slate-600'}`}>
                          {option.label}
                        </span>
                        {option.count > 0 && (
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-black min-w-[20px] text-center ${option.countBg}`}>
                            {option.count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      )}

      {/* Tabs */}
      {!propCampId && (
        <div className="border-b border-slate-200 mt-2 mb-4">
          <div className="flex gap-6">
            <button
              onClick={() => setReportType('daily')}
              className={`pb-3 text-xs font-bold tracking-wider uppercase border-b-2 transition-all ${
                reportType === 'daily'
                  ? 'border-[#1865F2] text-[#1865F2]'
                  : 'border-transparent text-slate-400 hover:text-slate-600'
              }`}
            >
              Daily Feedbacks
            </button>
            <button
              onClick={() => setReportType('belt')}
              className={`pb-3 text-xs font-bold tracking-wider uppercase border-b-2 transition-all ${
                reportType === 'belt'
                  ? 'border-[#1865F2] text-[#1865F2]'
                  : 'border-transparent text-slate-400 hover:text-slate-600'
              }`}
            >
              Belt Feedbacks
            </button>
            <button
              onClick={() => setReportType('partnership')}
              className={`pb-3 text-xs font-bold tracking-wider uppercase border-b-2 transition-all ${
                reportType === 'partnership'
                  ? 'border-[#1865F2] text-[#1865F2]'
                  : 'border-transparent text-slate-400 hover:text-slate-600'
              }`}
            >
              Partnership Feedbacks
            </button>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} className="p-5 bg-white border border-slate-150 rounded-2xl flex flex-col justify-between h-48 animate-pulse">
              <div className="flex gap-4 items-start">
                <div className="w-11 h-11 bg-slate-150 rounded-2xl shrink-0" />
                <div className="space-y-2 flex-1">
                  <div className="h-4 bg-slate-200 rounded-md w-1/3" />
                  <div className="h-3 bg-slate-100 rounded-md w-1/2" />
                </div>
              </div>
              <div className="space-y-2">
                <div className="h-3 bg-slate-150 rounded-md w-5/6" />
                <div className="h-3 bg-slate-150 rounded-md w-4/6" />
              </div>
              <div className="h-3 bg-slate-100 rounded-md w-1/4 mt-2" />
            </Card>
          ))}
        </div>
      ) : displayedFeedback.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-100/90 shadow-[0_4px_30px_-4px_rgba(0,0,0,0.03)] flex-1 min-h-[calc(100vh-215px)] p-8 sm:p-12 md:p-16 flex flex-col items-center justify-center text-center relative overflow-hidden my-auto">
          {/* Illustration */}
          <div className="relative mb-6 flex justify-center items-center">
            <img
              src={noFeedbackIllustration}
              alt="No feedback found"
              className="w-72 sm:w-80 md:w-96 max-w-full h-auto object-contain select-none pointer-events-none"
              draggable="false"
            />
          </div>

          {/* Heading */}
          <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-2">
            No {activeTab} feedback
          </h3>

          {/* Subtitle */}
          <p className="text-slate-500 text-sm sm:text-base max-w-lg mx-auto mb-8 leading-relaxed font-normal">
            {activeTab === 'unread' 
              ? 'You have read all feedbacks! New feedback left by parents will appear here.'
              : 'You have not marked any feedback as read yet.'}
          </p>

          {/* Action Button */}
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 mb-14">
            <button
              type="button"
              onClick={() => {
                const targetTab = activeTab === 'unread' ? 'readed' : 'unreded';
                navigate(`/feedback/${targetTab}`);
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1865F2] hover:bg-blue-600 text-white font-semibold text-sm shadow-md shadow-blue-500/20 active:scale-[0.98] transition-all cursor-pointer"
            >
              <ActiveIcon className="w-4 h-4 stroke-[2.5]" />
              <span>{activeTab === 'unread' ? 'View Read Feedbacks' : 'View Unread Feedbacks'}</span>
            </button>
          </div>

          {/* Bottom Quick-Guide / Feature Highlights */}
          <div className="w-full max-w-4xl pt-8 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-6 text-left">
            {/* Status Filter */}
            <div
              onClick={() => setDropdownOpen(true)}
              className="flex items-center gap-3.5 p-3 rounded-2xl hover:bg-slate-50/70 transition-all cursor-pointer group"
            >
              <div className="w-12 h-12 rounded-2xl bg-blue-50/90 text-[#1865F2] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <Inbox className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 group-hover:text-[#1865F2] transition-colors">Status Filter</div>
                <div className="text-xs text-slate-500 truncate">Switch between unread and read feedbacks</div>
              </div>
            </div>

            {/* Program Category */}
            <div
              onClick={() => {
                setReportType(prev => prev === 'daily' ? 'belt' : prev === 'belt' ? 'partnership' : 'daily');
              }}
              className="flex items-center gap-3.5 p-3 rounded-2xl hover:bg-slate-50/70 transition-all cursor-pointer group"
            >
              <div className="w-12 h-12 rounded-2xl bg-purple-50/90 text-purple-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <Layers className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 group-hover:text-purple-600 transition-colors">Categories</div>
                <div className="text-xs text-slate-500 truncate">Filter by daily, belt, or partnerships</div>
              </div>
            </div>

            {/* Parent Reviews */}
            <div
              className="flex items-center gap-3.5 p-3 rounded-2xl hover:bg-slate-50/70 transition-all cursor-pointer group"
            >
              <div className="w-12 h-12 rounded-2xl bg-emerald-50/90 text-emerald-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <MessageSquare className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">Parent Insights</div>
                <div className="text-xs text-slate-500 truncate">Review experience and satisfaction</div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <FeedbackTable
          displayedFeedback={displayedFeedback}
          handleToggleRead={handleToggleRead}
          cardVariants={cardVariants}
          containerVariants={containerVariants}
        />
      )}
    </motion.div>
  );
}
