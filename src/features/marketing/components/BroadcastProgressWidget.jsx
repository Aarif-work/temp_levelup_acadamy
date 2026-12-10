import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Send,
  CheckCircle2,
  AlertCircle,
  X,
  ChevronDown,
  ChevronUp,
  Loader2,
  MailCheck,
  MailWarning,
} from "lucide-react";
import { useBroadcastProgressStore } from "../store/useBroadcastProgressStore";
import { marketingService } from "../services/marketingApi";

export default function BroadcastProgressWidget() {
  const { jobs, updateJob, dismissJob } = useBroadcastProgressStore();
  const [minimized, setMinimized] = useState(false);

  const activeJobsKey = jobs
    .filter((j) => j.status === "QUEUED" || j.status === "SENDING")
    .map((j) => j.campaignId)
    .join(",");

  useEffect(() => {
    if (!activeJobsKey) return;
    const activeIds = activeJobsKey.split(",").filter(Boolean);
    let cancelled = false;

    const pollOnce = async () => {
      await Promise.all(
        activeIds.map(async (campaignId) => {
          try {
            const data = await marketingService.getCampaignProgress(campaignId);
            if (cancelled || !data) return;
            updateJob(campaignId, data);
            if (data.status === "COMPLETED" || data.status === "FAILED") {
              window.dispatchEvent(
                new CustomEvent("marketing-campaign-finished", {
                  detail: { campaignId, status: data.status },
                })
              );
            }
          } catch (err) {
            if (err?.response?.status === 404) {
              updateJob(campaignId, {
                status: "FAILED",
                error_message: "Campaign not found",
              });
            }
          }
        })
      );
    };

    pollOnce();
    const timer = setInterval(pollOnce, 1500);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [activeJobsKey, updateJob]);

  if (!jobs || jobs.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 w-[330px] sm:w-[370px] max-w-[calc(100vw-2rem)] pointer-events-none">
      <AnimatePresence initial={false}>
        {jobs.map((job) => {
          const isRunning = job.status === "QUEUED" || job.status === "SENDING";
          const isCompleted = job.status === "COMPLETED";
          const isFailed = job.status === "FAILED";
          const total = job.total || 0;
          const processed = job.processed || 0;
          const sent = job.sent || 0;
          const failed = job.failed || 0;
          const remaining = Math.max(0, total - processed);
          const percent =
            total > 0
              ? Math.min(100, Math.round((processed / total) * 100))
              : isCompleted || isFailed
              ? 100
              : 0;

          return (
            <motion.div
              key={job.campaignId}
              initial={{ opacity: 0, y: 20, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.96 }}
              transition={{ duration: 0.2 }}
              className={`pointer-events-auto rounded-2xl bg-white/95 backdrop-blur-md border shadow-2xl overflow-hidden ${
                isFailed
                  ? "border-rose-200 shadow-rose-500/10"
                  : isCompleted
                  ? "border-emerald-200 shadow-emerald-500/10"
                  : "border-blue-200/80 shadow-blue-500/15"
              }`}
            >
              {/* Top status accent strip */}
              <div className="h-1 w-full bg-slate-100 overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 ${
                    isFailed
                      ? "bg-rose-500"
                      : isCompleted
                      ? "bg-emerald-500"
                      : "bg-gradient-to-r from-[#1865F2] via-indigo-500 to-blue-400 animate-pulse"
                  }`}
                  style={{ width: `${isRunning && percent === 0 ? 15 : percent}%` }}
                />
              </div>

              {/* Header */}
              <div className="px-4 py-3 flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                      isFailed
                        ? "bg-rose-50 text-rose-600"
                        : isCompleted
                        ? "bg-emerald-50 text-emerald-600"
                        : "bg-blue-50 text-[#1865F2]"
                    }`}
                  >
                    {isRunning ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : isCompleted ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : (
                      <AlertCircle className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-[10px] font-black uppercase tracking-wider ${
                          isFailed
                            ? "text-rose-600"
                            : isCompleted
                            ? "text-emerald-600"
                            : "text-[#1865F2]"
                        }`}
                      >
                        {job.status === "QUEUED"
                          ? "Preparing Broadcast..."
                          : isRunning
                          ? "Sending Broadcast..."
                          : isCompleted
                          ? "Broadcast Complete"
                          : "Broadcast Failed"}
                      </span>
                    </div>
                    <p
                      className="text-xs font-bold text-slate-800 truncate"
                      title={job.subject}
                    >
                      {job.subject || "Marketing Broadcast"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {minimized && isRunning && (
                    <span className="text-[11px] font-extrabold text-[#1865F2] bg-blue-50 px-2 py-0.5 rounded-full tabular-nums">
                      {total > 0 ? `${sent}/${total}` : `${sent}`}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setMinimized((v) => !v)}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                    title={minimized ? "Expand" : "Minimize"}
                  >
                    {minimized ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </button>
                  {!isRunning && (
                    <button
                      type="button"
                      onClick={() => dismissJob(job.campaignId)}
                      className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                      title="Dismiss"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Body */}
              {!minimized && (
                <div className="px-4 pb-3.5 pt-0.5 space-y-2.5">
                  {/* Live counter + percentage */}
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-700 flex items-center gap-1.5 tabular-nums">
                      <Send className="w-3.5 h-3.5 text-[#1865F2]" />
                      {total > 0 ? (
                        <>
                          <span className="text-slate-900 font-extrabold">{sent}</span>
                          <span className="text-slate-400">/</span>
                          <span>{total} emails sent</span>
                        </>
                      ) : isRunning ? (
                        <span>Counting recipients...</span>
                      ) : (
                        <span>{sent} emails sent</span>
                      )}
                    </span>
                    <span className="font-extrabold text-slate-600 tabular-nums">
                      {percent}%
                    </span>
                  </div>

                  {/* Progress bar */}
                  <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ease-out ${
                        isFailed
                          ? "bg-rose-500"
                          : isCompleted
                          ? "bg-emerald-500"
                          : "bg-gradient-to-r from-[#1865F2] to-indigo-500"
                      }`}
                      style={{
                        width: `${isRunning && total === 0 ? 12 : percent}%`,
                      }}
                    />
                  </div>

                  {/* Breakdown pills */}
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 pt-0.5">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1 text-emerald-700 tabular-nums">
                        <MailCheck className="w-3.5 h-3.5" />
                        Sent: {sent}
                      </span>
                      {failed > 0 && (
                        <span className="inline-flex items-center gap-1 text-rose-600 tabular-nums">
                          <MailWarning className="w-3.5 h-3.5" />
                          Failed: {failed}
                        </span>
                      )}
                    </div>
                    {isRunning && total > 0 && (
                      <span className="text-slate-400 tabular-nums">
                        {remaining} left
                      </span>
                    )}
                  </div>

                  {isFailed && job.errorMessage && (
                    <p className="text-[11px] font-medium text-rose-600 bg-rose-50 border border-rose-100 rounded-lg px-2.5 py-1.5 line-clamp-2">
                      {job.errorMessage}
                    </p>
                  )}
                </div>
              )}
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
