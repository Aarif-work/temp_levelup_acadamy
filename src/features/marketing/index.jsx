import { useParams, useNavigate, useLocation } from "react-router-dom";
import { useMarketing } from "./hooks/useMarketing";
import BroadcastForm from "./components/BroadcastForm";
import CampaignHistoryTable from "./components/CampaignHistoryTable";
import ClickStatsModal from "./components/ClickStatsModal";
import RecipientPreviewTable from "./components/RecipientPreviewTable";
import { Send, History, CheckCircle2, AlertCircle, X, ShieldAlert, Users, Award } from "lucide-react";
import { useAuthStore } from "@store/auth/useAuthStore";
import CampusBadge from "../../components/ui/CampusBadge";

export default function Marketing() {
  const { user } = useAuthStore();
  const { tab: routeTab, campusName, campusId: routeCampusId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const isBeltMode = location.pathname.includes("/belts/") || searchParams.get("track") === "belt";
  const queryBeltId = searchParams.get("beltId");
  const queryBeltName = searchParams.get("beltName");

  const {
    campaigns,
    campuses,
    activeCampusId,
    activeCampus,
    recipients,
    isLoadingRecipients,
    isLoading,
    isSubmitting,
    error,
    setError,
    successMessage,
    setSuccessMessage,
    handleCreateCampaign,
    handleViewStats,
    handleDeleteCampaign,
    handleBulkDeleteCampaigns,
    handleRetryCampaign,
    handleDeleteLog,
    handleBulkDeleteLogs,
    handleUpdateLogEmailAndResend,
    isStatsModalOpen,
    selectedCampaignStats,
    isLoadingStats,
    closeStatsModal,
    refreshCampaigns,
    refreshRecipients,
  } = useMarketing();

  const activeTab = (routeTab && ["create", "recipients", "history"].includes(routeTab)) ? routeTab : "create";

  const handleTabChange = (newTab) => {
    const searchSuffix = location.search || "";
    if (isBeltMode) {
      if (routeCampusId && campusName) {
        navigate(`/${campusName}/${routeCampusId}/belts/marketing/${newTab}${searchSuffix}`);
      } else {
        navigate(`/belts/marketing/${newTab}${searchSuffix}`);
      }
    } else {
      if (routeCampusId && campusName) {
        navigate(`/${campusName}/${routeCampusId}/marketing/${newTab}${searchSuffix}`);
      } else {
        navigate(`/marketing/${newTab}${searchSuffix}`);
      }
    }
  };

  const allowedRoles = [
    "super_admin",
    "special_admin",
    "owner",
    "director",
    "group_admin",
    "sub_director",
    "admin"
  ];
  const isAllowed = user?.role && allowedRoles.includes(String(user.role).toLowerCase());

  if (!isAllowed) {
    return (
      <div className="py-16 text-center bg-white/90 backdrop-blur-md rounded-2xl border border-slate-200/80 shadow-sm p-8 max-w-lg mx-auto my-12">
        <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <h2 className="text-lg font-bold text-slate-800">Access Restricted</h2>
        <p className="text-xs font-medium text-slate-500 max-w-sm mx-auto mt-2 leading-relaxed">
          Marketing Broadcasts are only accessible to authorized administrators.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-2 mb-2 min-h-[calc(100vh-80px)] flex flex-col font-sans w-full">
      {/* Top Header Row matching modern segmented design */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-1">
        <div>
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <CampusBadge name={activeCampus?.campus_name || activeCampus?.name || undefined} className="mb-0" />
            {isBeltMode && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-gradient-to-r from-amber-500/10 to-orange-500/10 text-amber-700 border border-amber-300/40">
                <Award className="w-3 h-3 text-amber-600" />
                Belt Marketing Mode {queryBeltName ? `• ${queryBeltName}` : ""}
              </span>
            )}
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 flex items-center gap-2.5">
            {isBeltMode ? "Belt Marketing Broadcasts" : "Broadcasts Dashboard"}
          </h1>
        </div>

        {/* Navigation Tabs Segmented Pill Control */}
        <div className="flex flex-wrap sm:inline-flex items-center p-1 bg-slate-200/60 border border-slate-200/80 rounded-xl shadow-3xs gap-1 max-w-full overflow-x-auto shrink-0">
          <button
            onClick={() => handleTabChange("create")}
            className={`px-3.5 py-1.5 rounded-lg text-xs transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === "create"
                ? "bg-white text-[#1865F2] font-extrabold shadow-2xs border border-slate-200/50"
                : "text-slate-600 font-semibold hover:text-slate-900 hover:bg-white/40"
            }`}
          >
            <Send className="w-3.5 h-3.5" />
            <span>Create Broadcast</span>
          </button>
          <button
            onClick={() => handleTabChange("recipients")}
            className={`px-3.5 py-1.5 rounded-lg text-xs transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === "recipients"
                ? "bg-white text-[#1865F2] font-extrabold shadow-2xs border border-slate-200/50"
                : "text-slate-600 font-semibold hover:text-slate-900 hover:bg-white/40"
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Recipient Emails</span>
          </button>
          <button
            onClick={() => handleTabChange("history")}
            className={`px-3.5 py-1.5 rounded-lg text-xs transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === "history"
                ? "bg-white text-[#1865F2] font-extrabold shadow-2xs border border-slate-200/50"
                : "text-slate-600 font-semibold hover:text-slate-900 hover:bg-white/40"
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Campaign History</span>
          </button>
        </div>
      </div>

      {/* Belt Marketing Mode Banner */}
      {isBeltMode && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/10 via-orange-500/5 to-blue-500/10 border border-amber-300/40 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-sm shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                Belt Coding Program Marketing Hub
                <span className="text-[10px] bg-amber-500/20 text-amber-800 px-2 py-0.5 rounded-full font-black uppercase tracking-wider">
                  Targeted
                </span>
              </h3>
              <p className="text-xs text-slate-600 font-medium">
                Design custom promotions, advancement announcements, and cross-sell campaigns for Belt Program families.
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              if (routeCampusId && campusName) {
                navigate(`/${campusName}/${routeCampusId}/marketing/create`);
              } else {
                navigate(`/marketing/create`);
              }
            }}
            className="text-xs font-bold text-slate-600 hover:text-slate-900 underline shrink-0 cursor-pointer self-end md:self-center"
          >
            Switch to All Broadcasts
          </button>
        </div>
      )}

      {/* Success Notification */}
      {successMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold flex items-center justify-between shadow-sm animate-fade-in">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{successMessage}</span>
          </div>
          <button onClick={() => setSuccessMessage(null)} className="text-emerald-600 hover:text-emerald-800">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Error Notification */}
      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-semibold flex items-center justify-between shadow-sm animate-fade-in">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="text-rose-600 hover:text-rose-800">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Form tab container kept in DOM to preserve typed form inputs when switching tabs */}
      <div className={activeTab === "create" ? "block" : "hidden"}>
        <BroadcastForm
          campuses={campuses}
          activeCampusId={activeCampusId}
          activeCampus={activeCampus}
          initialTrack={isBeltMode ? "belt" : "all"}
          initialBeltId={queryBeltId}
          initialBeltName={queryBeltName}
          onSubmit={handleCreateCampaign}
          isSubmitting={isSubmitting}
        />
      </div>

      {activeTab === "recipients" && (
        <RecipientPreviewTable
          recipients={recipients}
          isLoading={isLoadingRecipients}
          activeCampus={activeCampus}
          onRefresh={refreshRecipients}
        />
      )}

      {activeTab === "history" && (
        <CampaignHistoryTable
          campaigns={campaigns}
          isLoading={isLoading}
          activeCampus={activeCampus}
          onViewStats={handleViewStats}
          onDelete={handleDeleteCampaign}
          onBulkDelete={handleBulkDeleteCampaigns}
          onRetry={handleRetryCampaign}
          onRefresh={refreshCampaigns}
        />
      )}

      {/* Analytics Modal */}
      <ClickStatsModal
        isOpen={isStatsModalOpen}
        onClose={closeStatsModal}
        statsData={selectedCampaignStats}
        activeCampus={activeCampus}
        isLoading={isLoadingStats}
        onDeleteLog={handleDeleteLog}
        onBulkDeleteLogs={handleBulkDeleteLogs}
        onRetryFailed={handleRetryCampaign}
        onUpdateLogEmail={handleUpdateLogEmailAndResend}
      />
    </div>
  );
}
