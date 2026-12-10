import { useState, useEffect, useCallback, useMemo } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { marketingService } from "../services/marketingApi";
import { useCampusStore } from "@store/campus/useCampusStore";
import { useBroadcastProgressStore } from "../store/useBroadcastProgressStore";

export function useMarketing() {
  const { campusId: routeCampusId } = useParams();
  const [searchParams] = useSearchParams();
  const activeCampusId =
    routeCampusId ||
    searchParams.get("campus_id") ||
    searchParams.get("campusId") ||
    sessionStorage.getItem("activeCampusId");

  const [campaigns, setCampaigns] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  const [recipients, setRecipients] = useState([]);
  const [isLoadingRecipients, setIsLoadingRecipients] = useState(true);

  // Selected campaign stats for modal
  const [selectedCampaignStats, setSelectedCampaignStats] = useState(null);
  const [isLoadingStats, setIsLoadingStats] = useState(false);
  const [isStatsModalOpen, setIsStatsModalOpen] = useState(false);

  // Campuses from store
  const { campuses, fetchCampuses } = useCampusStore();

  const activeCampus = useMemo(() => {
    if (!activeCampusId) return null;
    const found = campuses.find(
      (c) => String(c.campus_id || c.id) === String(activeCampusId)
    );
    if (found) return found;
    const storedName = sessionStorage.getItem("activeCampusName");
    return {
      campus_id: activeCampusId,
      campus_name: storedName || "Current Campus",
    };
  }, [campuses, activeCampusId]);

  const filteredCampaigns = useMemo(() => {
    if (!activeCampusId) return campaigns;
    return campaigns.filter(
      (c) => String(c.campus_id) === String(activeCampusId)
    );
  }, [campaigns, activeCampusId]);

  const loadCampaigns = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await marketingService.getCampaigns();
      setCampaigns(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to load marketing campaigns:", err);
      setError(err.response?.data?.detail || "Failed to load marketing campaigns");
    } finally {
      setIsLoading(false);
    }
  }, []);

  const loadRecipients = useCallback(async () => {
    setIsLoadingRecipients(true);
    try {
      const data = await marketingService.getRecipients(activeCampusId);
      setRecipients(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to load marketing recipients:", err);
    } finally {
      setIsLoadingRecipients(false);
    }
  }, [activeCampusId]);

  useEffect(() => {
    let isMounted = true;
    fetchCampuses();

    marketingService
      .getRecipients(activeCampusId)
      .then((data) => {
        if (isMounted) setRecipients(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        console.error("Failed to load marketing recipients:", err);
      })
      .finally(() => {
        if (isMounted) setIsLoadingRecipients(false);
      });

    marketingService
      .getCampaigns()
      .then((data) => {
        if (isMounted) setCampaigns(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        if (isMounted) setError(err.response?.data?.detail || "Failed to load marketing campaigns");
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, [fetchCampuses, activeCampusId]);

  useEffect(() => {
    const onFinished = () => {
      loadCampaigns();
    };
    window.addEventListener("marketing-campaign-finished", onFinished);
    return () => window.removeEventListener("marketing-campaign-finished", onFinished);
  }, [loadCampaigns]);

  const handleCreateCampaign = async ({
    subject,
    posterFile,
    bodyText,
    campusId,
    ctaUrl,
    blocksJson,
    rawHtml,
    emailBgColor,
    audienceType,
    targetBelt,
    targetCamp,
    targetPartner,
    testEmail,
    customEmails,
  }) => {
    setIsSubmitting(true);
    setError(null);
    setSuccessMessage(null);
    try {
      const formData = new FormData();
      formData.append("subject", subject);
      if (posterFile) {
        if (posterFile.isRemote && posterFile.url) {
          formData.append("poster_url", posterFile.url);
        } else {
          formData.append("poster_file", posterFile);
        }
      }
      if (bodyText) formData.append("body_text", bodyText);
      if (campusId) formData.append("campus_id", campusId);
      if (ctaUrl) formData.append("cta_url", ctaUrl);
      if (blocksJson) formData.append("blocks_json", blocksJson);
      if (rawHtml) formData.append("raw_html", rawHtml);
      if (emailBgColor) formData.append("email_bg_color", emailBgColor);
      if (audienceType) formData.append("audience_type", audienceType);
      if (targetBelt) formData.append("target_belt", targetBelt);
      if (targetCamp) formData.append("target_camp", targetCamp);
      if (targetPartner) formData.append("target_partner", targetPartner);
      if (testEmail) formData.append("test_email", testEmail);
      if (customEmails) formData.append("custom_emails", customEmails);

      const result = await marketingService.createCampaign(formData);
      if (result?.campaign_id) {
        useBroadcastProgressStore.getState().startTracking({
          campaignId: result.campaign_id,
          subject: result.subject || subject,
        });
      }
      setSuccessMessage("Marketing campaign broadcast initiated! Live progress is shown at the bottom-right.");
      await loadCampaigns();
      return result;
    } catch (err) {
      console.error("Failed to send campaign broadcast:", err);
      let msg = "Failed to send marketing broadcast campaign";
      if (err.response?.data?.detail) {
        const detail = err.response.data.detail;
        if (typeof detail === "string") {
          msg = detail;
        } else if (Array.isArray(detail)) {
          msg = detail.map(d => typeof d === "object" ? (d.msg || JSON.stringify(d)) : String(d)).join(", ");
        } else if (typeof detail === "object") {
          msg = detail.msg || JSON.stringify(detail);
        }
      }
      setError(msg);
      throw new Error(msg, { cause: err });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleViewStats = async (campaignId) => {
    setIsLoadingStats(true);
    setIsStatsModalOpen(true);
    setSelectedCampaignStats(null);
    try {
      const data = await marketingService.getCampaignStats(campaignId);
      setSelectedCampaignStats(data);
    } catch (err) {
      console.error("Failed to fetch campaign stats:", err);
      setError("Failed to fetch campaign analytics");
    } finally {
      setIsLoadingStats(false);
    }
  };

  const handleDeleteCampaign = async (campaignId) => {
    try {
      await marketingService.deleteCampaign(campaignId);
      setSuccessMessage("Campaign deleted successfully");
      await loadCampaigns();
    } catch (err) {
      console.error("Failed to delete campaign:", err);
      setError(err.response?.data?.detail || "Failed to delete campaign");
    }
  };

  const handleBulkDeleteCampaigns = async (campaignIds) => {
    if (!campaignIds || campaignIds.length === 0) return;
    try {
      const res = await marketingService.bulkDeleteCampaigns(campaignIds);
      setSuccessMessage(res.message || `Deleted ${campaignIds.length} campaigns successfully`);
      await loadCampaigns();
      return res;
    } catch (err) {
      console.error("Failed to bulk delete campaigns:", err);
      setError(err.response?.data?.detail || "Failed to bulk delete campaigns");
      throw err;
    }
  };

  const handleRetryCampaign = async (campaignId, failedOnly = true) => {
    try {
      const res = await marketingService.retryCampaign(campaignId, failedOnly);
      if (res?.campaign_id) {
        useBroadcastProgressStore.getState().startTracking({
          campaignId: res.campaign_id,
          subject: res.subject || "Campaign Retry",
        });
      }
      setSuccessMessage("Retrying campaign dispatch in background...");
      setTimeout(() => loadCampaigns(), 2000);
    } catch (err) {
      console.error("Failed to retry campaign:", err);
      setError(err.response?.data?.detail || "Failed to retry campaign email dispatch");
    }
  };

  const handleDeleteLog = async (logId) => {
    try {
      await marketingService.deleteLog(logId);
      setSuccessMessage("Log entry deleted successfully");
      if (selectedCampaignStats?.campaign?.campaign_id) {
        await handleViewStats(selectedCampaignStats.campaign.campaign_id);
      }
      await loadCampaigns();
    } catch (err) {
      console.error("Failed to delete log entry:", err);
      setError("Failed to delete log entry");
    }
  };

  const handleBulkDeleteLogs = async (logIds) => {
    if (!logIds || logIds.length === 0) return;
    try {
      try {
        await marketingService.bulkDeleteLogs(logIds);
      } catch (err) {
        // Fallback in case remote API has not pulled the bulk endpoint yet
        if (err.response?.status === 404) {
          await Promise.all(logIds.map((id) => marketingService.deleteLog(id)));
        } else {
          throw err;
        }
      }
      setSuccessMessage(`Successfully removed ${logIds.length} failed email logs`);
      if (selectedCampaignStats?.campaign?.campaign_id) {
        await handleViewStats(selectedCampaignStats.campaign.campaign_id);
      }
      await loadCampaigns();
    } catch (err) {
      console.error("Failed to bulk delete log entries:", err);
      setError("Failed to delete selected log entries");
    }
  };

  const handleUpdateLogEmailAndResend = async (logId, newEmail) => {
    try {
      const res = await marketingService.updateLogEmailAndResend(logId, newEmail);
      setSuccessMessage(res.message || `Updated email to ${newEmail} and resent email`);
      if (selectedCampaignStats?.campaign?.campaign_id) {
        await handleViewStats(selectedCampaignStats.campaign.campaign_id);
      }
      await loadCampaigns();
      await loadRecipients();
    } catch (err) {
      console.error("Failed to update email and resend:", err);
      setError(err.response?.data?.detail || "Failed to update email and resend");
    }
  };

  const closeStatsModal = () => {
    setIsStatsModalOpen(false);
    setSelectedCampaignStats(null);
  };

  return {
    campaigns: filteredCampaigns,
    allCampaigns: campaigns,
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
    refreshCampaigns: loadCampaigns,
    refreshRecipients: loadRecipients,
  };
}
