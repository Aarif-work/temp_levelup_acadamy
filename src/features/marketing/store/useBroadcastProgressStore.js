import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export const useBroadcastProgressStore = create(
  persist(
    (set) => ({
      jobs: [],

      startTracking: ({ campaignId, subject, total = 0 }) =>
        set((state) => {
          if (!campaignId) return state;
          const existing = state.jobs.find((j) => j.campaignId === campaignId);
          const nextJob = {
            campaignId,
            subject: subject || "Marketing Broadcast",
            status: "QUEUED",
            total,
            sent: 0,
            failed: 0,
            skipped: 0,
            processed: 0,
            percent: 0,
            errorMessage: null,
            startedAt: Date.now(),
          };
          if (existing) {
            return {
              jobs: state.jobs.map((j) =>
                j.campaignId === campaignId ? { ...j, ...nextJob } : j
              ),
            };
          }
          return {
            jobs: [nextJob, ...state.jobs].slice(0, 5),
          };
        }),

      updateJob: (campaignId, data) =>
        set((state) => ({
          jobs: state.jobs.map((j) =>
            j.campaignId === campaignId
              ? {
                  ...j,
                  subject: data.subject || j.subject,
                  status: data.status || j.status,
                  total: data.total ?? j.total,
                  sent: data.sent ?? j.sent,
                  failed: data.failed ?? j.failed,
                  skipped: data.skipped ?? j.skipped,
                  processed: data.processed ?? j.processed,
                  percent: data.percent ?? j.percent,
                  errorMessage: data.error_message ?? data.errorMessage ?? null,
                }
              : j
          ),
        })),

      dismissJob: (campaignId) =>
        set((state) => ({
          jobs: state.jobs.filter((j) => j.campaignId !== campaignId),
        })),

      clearCompleted: () =>
        set((state) => ({
          jobs: state.jobs.filter(
            (j) => j.status === "QUEUED" || j.status === "SENDING"
          ),
        })),
    }),
    {
      name: "marketing-broadcast-progress",
      storage: createJSONStorage(() => sessionStorage),
    }
  )
);
