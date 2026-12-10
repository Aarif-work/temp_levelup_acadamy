import { Mail, CheckCircle, XCircle, CalendarDays, Award } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useDashboard } from './hooks/useDashboard';
import StudentAddModal from '../students/components/StudentAddModal.jsx';
import ShareActivityModal from '../../features/campus/components/ShareActivityModal';
import ShareWeeklyReportModal from '../../features/campus/components/ShareWeeklyReportModal';
import { AlertConfirmModal } from '../../components/ui/AlertConfirmModal';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { formatAmericanDate } from '../../utils/date';
import UnsentReportsCard from './components/UnsentReportsCard';
import BouncedMissingEmailsCard from './components/BouncedMissingEmailsCard';
import ParentAccessLogsCard from './components/ParentAccessLogsCard';
import MissingReportsCard from './components/MissingReportsCard';
import CampusBadge from '../../components/ui/CampusBadge';
import LoginLogsCard from './components/LoginLogsCard';

const formatDateRange = (startDateStr, endDateStr) => {
  if (!startDateStr) return "";
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const parseDate = (dStr) => {
    const parts = dStr.split("-");
    return { year: parts[0], month: months[parseInt(parts[1]) - 1], day: parts[2] };
  };
  const start = parseDate(startDateStr);
  if (!endDateStr) return `${start.month} ${start.day}`;
  const end = parseDate(endDateStr);
  return `${start.month} ${start.day} - ${end.month} ${end.day}, ${start.year}`;
};

export default function Dashboard() {
  const {
    camps,
    currentUser,
    isLoading,
    searchParams,
    navigate,
    reportType,
    setReportType,
    dashboardLoading,
    showStudentEditModal,
    setShowStudentEditModal,
    editingStudent,
    setEditingStudent,
    fixMissingEmailState,
    setFixMissingEmailState,
    isUpdatingEmail,
    updateEmailError,
    showSendConfirm,
    setShowSendConfirm,
    reportToSend,
    setReportToSend,
    isSendingReport,
    showShareModal,
    setShowShareModal,
    sharingActivity,
    setSharingActivity,
    showShareWeeklyModal,
    setShowShareWeeklyModal,
    sharingWeeklyReport,
    setSharingWeeklyReport,
    students,
    allCampStudents,
    modalStudentsLoading,
    setAllClassStudents,
    modalParents,
    notification,
    triggerNotification,
    loadDashboardData,
    handleConfirmSendReport,
    handleUpdateParentEmail,
    handleDeleteLoginLog,
    resolvedBouncesAndMissing,
    missingReportsRecent,
    unsentReportsRecent,
    resolvedAccessLogs,
    resolvedLoginLogs,
    weeklyTargetClass,
  } = useDashboard();


  const formatDateTime = (dateStr) => {
    if (!dateStr) return '—';
    const parsedStr = dateStr.endsWith('Z') || dateStr.includes('+') ? dateStr : dateStr + 'Z';
    const d = new Date(parsedStr);
    if (isNaN(d.getTime())) return '—';

    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);

    const formatTime = (dateObj) => {
      let hours = dateObj.getHours();
      const minutes = String(dateObj.getMinutes()).padStart(2, '0');
      const ampm = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12;
      hours = hours ? hours : 12;
      return `${String(hours).padStart(2, '0')}:${minutes} ${ampm}`;
    };

    if (diffMs >= 0 && diffHours < 24) {
      if (diffMins < 1) return 'Just now';
      if (diffMins < 60) return `${diffMins}m ago`;
      return `${diffHours}h ago`;
    }

    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const compareDate = new Date(d.getFullYear(), d.getMonth(), d.getDate());

    if (compareDate.getTime() === yesterday.getTime()) {
      return `Yesterday at ${formatTime(d)}`;
    }

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${monthNames[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}, ${formatTime(d)}`;
  };

  return (
    <div className="space-y-8 pb-2 mb-2 min-h-[calc(100vh-80px)] flex flex-col font-sans text-slate-800">
      {/* Top Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <CampusBadge />
          <div className="flex flex-col gap-2">
            <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">
              {reportType === 'all'
                ? 'Overview Dashboard'
                : (reportType === 'daily' || reportType === 'weekly' || reportType === 'camp')
                  ? 'Camp Dashboard'
                  : reportType === 'partnership'
                    ? 'Partnership Dashboard'
                    : 'Belt Report Dashboard'}
            </h2>

            {/* Left Bottom Sub-toggle for Camp: Daily vs Weekly */}
            {(reportType === 'daily' || reportType === 'weekly' || reportType === 'camp') && (
              <motion.div 
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className="inline-flex items-center gap-1 bg-slate-100/80 p-1 rounded-xl border border-slate-200/80 shadow-2xs w-fit mt-0.5"
              >
                <button
                  type="button"
                  onClick={() => setReportType('daily')}
                  className={`px-3 py-1 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                    reportType === 'daily'
                      ? 'bg-white text-[#1865F2] shadow-xs border border-slate-200/60'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Daily
                </button>
                <button
                  type="button"
                  onClick={() => setReportType('weekly')}
                  className={`px-3 py-1 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                    reportType === 'weekly'
                      ? 'bg-white text-[#1865F2] shadow-xs border border-slate-200/60'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Weekly
                </button>
              </motion.div>
            )}
          </div>
        </div>

        {/* Modern Segmented Control Header */}
        <div className="flex items-center gap-1.5 shrink-0 z-10 bg-slate-100/70 backdrop-blur-md p-1.5 rounded-2xl border border-slate-200/80 shadow-[0_2px_12px_rgb(0,0,0,0.04)]">
          {[
            { id: 'all', label: 'All Programs', icon: CalendarDays },
            { id: 'camp', label: 'Camp', icon: CalendarDays, isGroup: true },
            { id: 'belt', label: 'Belt', icon: Award },
            { id: 'partnership', label: 'Partnership', icon: Award }
          ].map((tab) => {
            const Icon = tab.icon;
            const isCampActive = reportType === 'daily' || reportType === 'weekly' || reportType === 'camp';
            const isActive = tab.isGroup ? isCampActive : reportType === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  if (tab.isGroup) {
                    if (!isCampActive) setReportType('daily');
                  } else {
                    setReportType(tab.id);
                  }
                }}
                className={`relative flex items-center gap-2 px-4 py-2.5 text-xs font-black rounded-xl transition-all duration-200 cursor-pointer select-none ${isActive
                    ? 'text-[#1865F2]'
                    : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200/50'
                  }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="active-dashboard-tab"
                    className="absolute inset-0 bg-white rounded-xl shadow-[0_4px_16px_rgba(24,101,242,0.12)] border border-slate-200/60"
                    initial={false}
                    transition={{ type: "spring", stiffness: 450, damping: 30 }}
                  />
                )}
                <Icon className={`w-3.5 h-3.5 relative z-10 transition-transform ${isActive ? 'scale-110 text-[#1865F2]' : 'text-slate-400'}`} />
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Grid content: Cards with data render first, empty cards move to the back */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {[
          {
            key: 'unsent',
            count: unsentReportsRecent.length,
            component: (
              <UnsentReportsCard
                key="unsent"
                unsentReportsRecent={unsentReportsRecent}
                reportType={reportType}
                dashboardLoading={dashboardLoading}
                isLoading={isLoading}
                camps={camps}
                currentUser={currentUser}
                searchParams={searchParams}
                navigate={navigate}
                formatAmericanDate={formatAmericanDate}
              />
            ),
          },
          {
            key: 'bounces',
            count: resolvedBouncesAndMissing.length,
            component: (
              <BouncedMissingEmailsCard
                key="bounces"
                reportType={reportType}
                resolvedBouncesAndMissing={resolvedBouncesAndMissing}
                dashboardLoading={dashboardLoading}
                isLoading={isLoading}
                currentUser={currentUser}
                students={students}
                navigate={navigate}
                setEditingStudent={setEditingStudent}
                setShowStudentEditModal={setShowStudentEditModal}
                setFixMissingEmailState={setFixMissingEmailState}
              />
            ),
          },
          {
            key: 'accessLogs',
            count: resolvedAccessLogs.length,
            component: (
              <ParentAccessLogsCard
                key="accessLogs"
                resolvedAccessLogs={resolvedAccessLogs}
                dashboardLoading={dashboardLoading}
                isLoading={isLoading}
                navigate={navigate}
                formatDateTime={formatDateTime}
              />
            ),
          },
          {
            key: 'loginLogs',
            count: resolvedLoginLogs.length,
            component: (
              <LoginLogsCard
                key="loginLogs"
                loginLogs={resolvedLoginLogs}
                dashboardLoading={dashboardLoading}
                isLoading={isLoading}
                navigate={navigate}
                formatDateTime={formatDateTime}
                onDeleteLog={handleDeleteLoginLog}
              />
            ),
          },
          {
            key: 'missingReports',
            count: missingReportsRecent.length,
            component: (
              <MissingReportsCard
                key="missingReports"
                missingReportsRecent={missingReportsRecent}
                reportType={reportType}
                dashboardLoading={dashboardLoading}
                isLoading={isLoading}
                camps={camps}
                searchParams={searchParams}
                navigate={navigate}
                formatAmericanDate={formatAmericanDate}
              />
            ),
          },
        ]
          .sort((a, b) => (b.count > 0 ? 1 : 0) - (a.count > 0 ? 1 : 0))
          .map((card) => card.component)}
      </div>



      <StudentAddModal
        showModal={showStudentEditModal}
        setShowModal={setShowStudentEditModal}
        editingStudent={editingStudent}
        setEditingStudent={setEditingStudent}
        formatDateRange={formatDateRange}
        onSuccess={() => {
          loadDashboardData();
        }}
      />

      <Modal
        open={fixMissingEmailState.open}
        onClose={() => setFixMissingEmailState({ open: false, studentId: '', studentName: '', parentName: '', email: '' })}
        title="Fix Missing Parent Email"
        subtitle={`Update contact details for ${fixMissingEmailState.studentName}`}
        size="md"
      >
        <form onSubmit={handleUpdateParentEmail} className="space-y-4">
          {updateEmailError && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl font-medium">
              {updateEmailError}
            </div>
          )}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Parent / Guardian Name</label>
            <div className="bg-slate-50 border border-slate-100 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700">
              {fixMissingEmailState.parentName || 'No Name'}
            </div>
          </div>
          <Input
            label="Parent Email Address"
            type="email"
            placeholder="parent@domain.com"
            value={fixMissingEmailState.email}
            onChange={(e) => setFixMissingEmailState(prev => ({ ...prev, email: e.target.value }))}
            required
            icon={Mail}
          />
          <div className="flex gap-3 justify-end pt-3 border-t border-slate-100">
            <Button
              type="button"
              variant="ghost"
              className="px-5 py-2 text-xs font-bold text-slate-500 hover:bg-slate-100 rounded-xl"
              onClick={() => setFixMissingEmailState({ open: false, studentId: '', studentName: '', parentName: '', email: '' })}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="accent"
              className="px-6 py-2 text-xs font-bold"
              loading={isUpdatingEmail}
            >
              Save Email
            </Button>
          </div>
        </form>
      </Modal>

      <AlertConfirmModal
        open={showSendConfirm}
        title="Send Report"
        message={`Are you sure you want to send the report "${reportToSend?.title}" to all parents?`}
        type="confirm"
        confirmText={isSendingReport ? "Sending..." : "Send Report"}
        cancelText="Cancel"
        onConfirm={handleConfirmSendReport}
        onCancel={() => {
          setShowSendConfirm(false);
          setReportToSend(null);
        }}
        isDanger={false}
        isLoading={isSendingReport}
      />

      <ShareActivityModal
        open={showShareModal}
        onClose={() => {
          setShowShareModal(false);
          setSharingActivity(null);
          loadDashboardData();
        }}
        sharingActivity={sharingActivity}
        allCampStudents={allCampStudents}
        modalParents={modalParents}
        triggerNotification={triggerNotification}
        setAllClassStudents={setAllClassStudents}
        isLoadingStudents={modalStudentsLoading}
      />

      <ShareWeeklyReportModal
        open={showShareWeeklyModal}
        onClose={() => {
          setShowShareWeeklyModal(false);
          setSharingWeeklyReport(null);
          loadDashboardData();
        }}
        campId={sharingWeeklyReport?.campId}
        weeklyReportId={sharingWeeklyReport?.id}
        weeklyReport={sharingWeeklyReport}
        targetClass={weeklyTargetClass}
        triggerNotification={triggerNotification}
      />

      {/* Toast Notification */}
      <AnimatePresence>
        {notification.show && (
          <motion.div
            initial={{ opacity: 0, y: -50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.9 }}
            className="fixed top-6 left-1/2 -translate-x-1/2 z-[9999] bg-[#102A43] text-white px-6 py-4 rounded-2xl shadow-xl flex items-center gap-3 border border-white/10 max-w-md"
          >
            {notification.type === "success" ? (
              <CheckCircle className="w-6 h-6 text-emerald-500 shrink-0" />
            ) : (
              <XCircle className="w-6 h-6 text-rose-500 shrink-0" />
            )}
            <p className="text-sm font-semibold">{notification.message}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
