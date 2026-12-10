import { useState, useEffect, useMemo, useCallback } from "react";
import { X, MousePointerClick, Mail, User, Phone, Download, ExternalLink, AlertTriangle, Trash2, RotateCcw, GraduationCap, Edit2, Send, Copy, Search, CheckSquare, Square, MinusSquare } from "lucide-react";
import api from "@shared/services/api";
import { useDataStore } from "@store/useDataStore";
import { useLeadsStore } from "@store/leads/useLeadsStore";

export default function ClickStatsModal({
  isOpen,
  onClose,
  statsData,
  activeCampus,
  isLoading,
  onDeleteLog,
  onBulkDeleteLogs,
  onRetryFailed,
  onUpdateLogEmail,
}) {
  const [userTab, setUserTab] = useState(null);
  const [deletingLogId, setDeletingLogId] = useState(null);
  const [isRetrying, setIsRetrying] = useState(false);
  const [editingLogId, setEditingLogId] = useState(null);
  const [editEmailValue, setEditEmailValue] = useState("");
  const [isSavingEmail, setIsSavingEmail] = useState(false);
  const [copiedEmails, setCopiedEmails] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [uniqueOnly, setUniqueOnly] = useState(true);
  const [selectedFailedLogIds, setSelectedFailedLogIds] = useState([]);
  const [isBulkDeletingLogs, setIsBulkDeletingLogs] = useState(false);
  const [extraContacts, setExtraContacts] = useState([]);

  // Store lookups for parent phone numbers
  const { parents, fetchParents, students, fetchStudents } = useDataStore();
  const { leads, fetchLeads } = useLeadsStore();

  useEffect(() => {
    if (!isOpen) return;

    let isCancelled = false;
    const campusId = activeCampus?.campus_id || activeCampus?.id || sessionStorage.getItem("activeCampusId") || "";

    const fetchAllContacts = async () => {
      // 1. Kick off store fetches
      if (fetchParents) fetchParents().catch(() => {});
      if (fetchStudents) fetchStudents(campusId).catch(() => {});
      if (fetchLeads) fetchLeads(campusId).catch(() => {});

      // 2. Fetch directly from all backend contact sources
      const requests = [
        api.get('/parents').then(res => {
          return Array.isArray(res.data) ? res.data : (res.data?.parents || res.data?.data || []);
        }).catch(() => []),

        api.get('/parents/search', { params: campusId ? { campus_id: campusId } : {} }).then(res => {
          return Array.isArray(res.data) ? res.data : (res.data?.parents || []);
        }).catch(() => []),

        api.get('/leads/all-families', { params: { ...(campusId ? { campus_id: campusId } : {}), limit: 2000 } }).then(res => {
          return res.data?.families || [];
        }).catch(() => []),

        api.get('/leads', { params: { ...(campusId ? { campus_id: campusId } : {}), limit: 2000 } }).then(res => {
          return res.data?.leads || [];
        }).catch(() => []),

        api.get('/marketing/recipients', { params: campusId ? { campus_id: campusId } : {} }).then(res => {
          return Array.isArray(res.data) ? res.data : [];
        }).catch(() => []),
      ];

      try {
        const settled = await Promise.allSettled(requests);
        if (isCancelled) return;

        const collected = [];
        settled.forEach((item) => {
          if (item.status === "fulfilled" && Array.isArray(item.value)) {
            collected.push(...item.value);
          }
        });

        if (!isCancelled && collected.length > 0) {
          setExtraContacts(collected);
        }
      } catch (e) {
        console.warn("Contact lookup query error:", e);
      }
    };

    fetchAllContacts();

    return () => {
      isCancelled = true;
    };
  }, [isOpen, activeCampus, fetchParents, fetchStudents, fetchLeads]);

  const campaign = statsData?.campaign;
  const clicks = useMemo(() => statsData?.clicks || [], [statsData?.clicks]);
  const logs = useMemo(() => statsData?.logs || [], [statsData?.logs]);
  const failedLogs = logs.filter((l) => l.status === "FAILED");
  const openedLogs = logs.filter((l) => l.first_opened_at != null);

  // Build high-performance lookup indexes for parent primary & secondary phone numbers and student names
  const parentLookup = useMemo(() => {
    const byEmail = new Map();
    const byId = new Map();
    const byName = new Map();

    const cleanStr = (s) => (s ? String(s).toLowerCase().replace(/^mailto:/i, "").trim() : "");
    const cleanPhone = (s) => (s ? String(s).replace(/["\r\n]/g, "").trim() : "");

    const extractStudents = (o) => {
      const names = [];
      if (!o) return names;
      if (Array.isArray(o.students)) {
        o.students.forEach((st) => {
          if (typeof st === "string" && st.trim()) names.push(st.trim());
          else if (st && typeof st === "object") {
            const n = st.name || st.student_name || `${st.first_name || ""} ${st.last_name || ""}`.trim();
            if (n) names.push(n);
          }
        });
      }
      if (o.student_name && typeof o.student_name === "string" && o.student_name.trim()) {
        o.student_name.split(",").forEach((n) => { if (n.trim()) names.push(n.trim()); });
      }
      if (o.studentName && typeof o.studentName === "string" && o.studentName.trim()) {
        o.studentName.split(",").forEach((n) => { if (n.trim()) names.push(n.trim()); });
      }
      if (Array.isArray(o.allStudentNames)) {
        o.allStudentNames.forEach((n) => { if (n && typeof n === "string" && n.trim()) names.push(n.trim()); });
      }
      // If the object itself is a student from students store
      if (o.name && (o.parentId || o.parentEmail || o.parentPhone)) {
        names.push(o.name.trim());
      }
      return names;
    };

    const registerRecord = (obj) => {
      if (!obj) return;
      const primary = cleanPhone(
        obj.parent_phone ||
        obj.phone ||
        obj.parentPhone ||
        obj.mobile ||
        obj.mobile_phone ||
        obj.contact
      );
      const secondary = cleanPhone(
        obj.parent_phone_2 ||
        obj.parentPhone2 ||
        obj.secondary_phone ||
        obj.secondaryPhone ||
        obj.phone2 ||
        obj.phone_2 ||
        obj.emergency_phone ||
        obj.emergency_contact_phone ||
        obj.alt_phone
      );

      const studentNames = extractStudents(obj);
      if (!primary && !secondary && studentNames.length === 0) return;

      const recordData = {
        primaryPhone: primary,
        secondaryPhone: secondary && secondary !== primary ? secondary : "",
        studentNames,
      };

      const mergeEntry = (map, key) => {
        if (!key) return;
        if (!map.has(key)) {
          map.set(key, {
            primaryPhone: recordData.primaryPhone,
            secondaryPhone: recordData.secondaryPhone,
            studentNames: [...recordData.studentNames],
          });
        } else {
          const existing = map.get(key);
          if (!existing.primaryPhone && recordData.primaryPhone) {
            existing.primaryPhone = recordData.primaryPhone;
          }
          if (!existing.secondaryPhone && recordData.secondaryPhone && recordData.secondaryPhone !== existing.primaryPhone) {
            existing.secondaryPhone = recordData.secondaryPhone;
          }
          recordData.studentNames.forEach((n) => {
            if (!existing.studentNames.includes(n)) {
              existing.studentNames.push(n);
            }
          });
        }
      };

      const id = obj.id || obj.parent_id || obj.parentId;
      if (id) {
        mergeEntry(byId, String(id).trim());
      }

      const emails = [
        obj.email,
        obj.parent_email,
        obj.parentEmail,
        obj.parent_email_2,
        obj.parentEmail2,
        obj.parent_work_email,
        obj.parentWorkEmail,
        obj.parent_work_email_2,
        obj.parentWorkEmail2,
        obj.secondary_email,
        obj.recipient_email,
      ];
      emails.forEach((em) => {
        const cleaned = cleanStr(em);
        if (cleaned) {
          mergeEntry(byEmail, cleaned);
        }
      });

      const name = cleanStr(obj.name || obj.parent_name || obj.parentName);
      if (name && name !== "parent" && name !== "n/a" && name !== "unknown") {
        mergeEntry(byName, name);
      }
    };

    (parents || []).forEach(registerRecord);
    (students || []).forEach(registerRecord);
    (leads || []).forEach(registerRecord);
    (extraContacts || []).forEach(registerRecord);
    (logs || []).forEach(registerRecord);

    return { byEmail, byId, byName };
  }, [parents, students, leads, extraContacts, logs]);

  const getRecordDetails = useCallback((item) => {
    if (!item) return { primaryPhone: "", secondaryPhone: "", studentNames: [] };

    const cleanPhone = (s) => (s ? String(s).replace(/["\r\n]/g, "").trim() : "");
    const directPrimary = cleanPhone(item.parent_phone || item.phone || item.mobile || item.parentPhone);
    const directSecondary = cleanPhone(item.parent_phone_2 || item.secondary_phone || item.phone_2 || item.parentPhone2 || item.secondaryPhone);

    const directStudents = [];
    if (Array.isArray(item.students)) {
      item.students.forEach((st) => {
        if (typeof st === "string" && st.trim()) directStudents.push(st.trim());
        else if (st && typeof st === "object") {
          const n = st.name || st.student_name || `${st.first_name || ""} ${st.last_name || ""}`.trim();
          if (n) directStudents.push(n);
        }
      });
    }
    if (item.student_name && typeof item.student_name === "string" && item.student_name.trim()) {
      item.student_name.split(",").forEach((n) => { if (n.trim()) directStudents.push(n.trim()); });
    }
    if (item.studentName && typeof item.studentName === "string" && item.studentName.trim()) {
      item.studentName.split(",").forEach((n) => { if (n.trim()) directStudents.push(n.trim()); });
    }

    const parentId = item.parent_id ? String(item.parent_id).trim() : null;
    const email = item.parent_email || item.recipient_email || item.email || "";
    const cleanEmail = email ? String(email).toLowerCase().replace(/^mailto:/i, "").trim() : "";
    const name = item.parent_name || "";
    const cleanName = name ? String(name).toLowerCase().trim() : "";

    let found = (parentId && parentLookup.byId.get(parentId)) || null;

    if (!found && cleanEmail) {
      found = parentLookup.byEmail.get(cleanEmail) || null;
    }

    if (!found && cleanName && cleanName !== "parent" && cleanName !== "n/a" && cleanName !== "unknown") {
      found = parentLookup.byName.get(cleanName) || null;
    }

    const primaryPhone = directPrimary || found?.primaryPhone || "";
    let secondaryPhone = directSecondary || found?.secondaryPhone || "";
    if (secondaryPhone === primaryPhone) secondaryPhone = "";

    const combinedStudents = Array.from(new Set([...directStudents, ...(found?.studentNames || [])]));

    return { primaryPhone, secondaryPhone, studentNames: combinedStudents };
  }, [parentLookup]);

  const targetTz = campaign?.campus_timezone || activeCampus?.timezone || "America/Los_Angeles";

  const parseUtcDate = (dateStr) => {
    if (!dateStr) return null;
    if (dateStr instanceof Date) return isNaN(dateStr.getTime()) ? null : dateStr;
    
    if (typeof dateStr === "string") {
      let clean = dateStr.trim();
      if (!clean) return null;
      if (clean.includes(" ") && !clean.includes("T")) {
        clean = clean.replace(" ", "T");
      }
      const hasTz = /(?:Z|[+-]\d{2}(?::?\d{2})?)$/i.test(clean);
      if (!hasTz) {
        clean = clean + "Z";
      }
      const d = new Date(clean);
      if (!isNaN(d.getTime())) return d;
    }
    const fallback = new Date(dateStr);
    return isNaN(fallback.getTime()) ? null : fallback;
  };

  const formatDate = (dateStr, tz = targetTz) => {
    const d = parseUtcDate(dateStr);
    if (!d) return "N/A";
    return d.toLocaleString("en-US", {
      timeZone: tz || "America/Los_Angeles",
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  };

  // Compute unique clicks (deduplicating multiple clicks by parent email / id / name)
  const uniqueClicks = useMemo(() => {
    const map = new Map();
    // Sort descending by clicked_at so the latest click is primary
    const sorted = [...clicks].sort((a, b) => {
      const da = parseUtcDate(a.clicked_at)?.getTime() || 0;
      const db = parseUtcDate(b.clicked_at)?.getTime() || 0;
      return db - da;
    });

    sorted.forEach((c) => {
      const emailKey = c.parent_email ? String(c.parent_email).toLowerCase().replace(/^mailto:/i, "").trim() : "";
      const idKey = c.parent_id ? `id_${String(c.parent_id).trim()}` : "";
      const nameKey = (c.parent_name && c.parent_name !== "Parent" && c.parent_name !== "N/A")
        ? `name_${String(c.parent_name).toLowerCase().trim()}`
        : "";
      const key = emailKey || idKey || nameKey || String(c.click_id);

      if (!map.has(key)) {
        map.set(key, {
          ...c,
          click_count: 1,
          first_clicked_at: c.clicked_at,
          last_clicked_at: c.clicked_at,
        });
      } else {
        const existing = map.get(key);
        existing.click_count += 1;
        if ((!existing.parent_name || existing.parent_name === "Parent" || existing.parent_name === "N/A") && c.parent_name) {
          existing.parent_name = c.parent_name;
        }
        if (!existing.parent_id && c.parent_id) {
          existing.parent_id = c.parent_id;
        }
        if (!existing.parent_email && c.parent_email) {
          existing.parent_email = c.parent_email;
        }

        const curDate = parseUtcDate(c.clicked_at);
        const firstDate = parseUtcDate(existing.first_clicked_at);
        const lastDate = parseUtcDate(existing.last_clicked_at);

        if (curDate && (!firstDate || curDate < firstDate)) {
          existing.first_clicked_at = c.clicked_at;
        }
        if (curDate && (!lastDate || curDate > lastDate)) {
          existing.last_clicked_at = c.clicked_at;
        }
      }
    });

    return Array.from(map.values());
  }, [clicks]);

  if (!isOpen) return null;

  const q = searchQuery.toLowerCase().trim();

  const displayedClicks = uniqueOnly ? uniqueClicks : clicks;

  const filteredClicks = displayedClicks.filter(c => {
    if (!q) return true;
    const { primaryPhone, secondaryPhone, studentNames } = getRecordDetails(c);
    return (
      c.parent_name?.toLowerCase().includes(q) || 
      c.parent_email?.toLowerCase().includes(q) ||
      studentNames?.some(s => s.toLowerCase().includes(q)) ||
      primaryPhone?.toLowerCase().includes(q) ||
      secondaryPhone?.toLowerCase().includes(q)
    );
  });

  const filteredOpens = openedLogs.filter(l => {
    if (!q) return true;
    const { primaryPhone, secondaryPhone, studentNames } = getRecordDetails(l);
    return (
      l.parent_name?.toLowerCase().includes(q) || 
      l.recipient_email?.toLowerCase().includes(q) ||
      l.students?.some(s => s.toLowerCase().includes(q)) ||
      studentNames?.some(s => s.toLowerCase().includes(q)) ||
      primaryPhone?.toLowerCase().includes(q) ||
      secondaryPhone?.toLowerCase().includes(q)
    );
  });

  const filteredFailed = failedLogs.filter(l => {
    if (!q) return true;
    const { primaryPhone, secondaryPhone, studentNames } = getRecordDetails(l);
    return (
      l.parent_name?.toLowerCase().includes(q) || 
      l.recipient_email?.toLowerCase().includes(q) ||
      l.students?.some(s => s.toLowerCase().includes(q)) ||
      studentNames?.some(s => s.toLowerCase().includes(q)) ||
      l.error_message?.toLowerCase().includes(q) ||
      primaryPhone?.toLowerCase().includes(q) ||
      secondaryPhone?.toLowerCase().includes(q)
    );
  });

  const uniqueOpens = statsData?.unique_opens || 0;
  const openRate = statsData?.open_rate_pct || 0;

  const activeTab = userTab || "clicks";

  const handleExportCSV = () => {
    let headers = [];
    let rows = [];
    let filename = "";

    if (activeTab === "clicks") {
      // Export unique clicks only — strictly one row per parent/email, never multiple duplicate rows
      const exportItems = uniqueClicks.filter((c) => {
        if (!q) return true;
        const { primaryPhone, secondaryPhone, studentNames } = getRecordDetails(c);
        return (
          c.parent_name?.toLowerCase().includes(q) || 
          c.parent_email?.toLowerCase().includes(q) ||
          studentNames?.some(s => s.toLowerCase().includes(q)) ||
          primaryPhone?.toLowerCase().includes(q) ||
          secondaryPhone?.toLowerCase().includes(q)
        );
      });

      if (!exportItems.length) return;
      headers = [
        "Parent Name",
        "Student(s)",
        "Parent Email",
        "Parent Mobile Number",
        "Second Mobile Number",
        "Total Clicks",
        "First Clicked At",
        "Last Clicked At",
      ];
      rows = exportItems.map((c) => {
        const { primaryPhone, secondaryPhone, studentNames } = getRecordDetails(c);
        return [
          `"${(c.parent_name || 'N/A').replace(/"/g, '""')}"`,
          `"${(studentNames.join(", ") || 'N/A').replace(/"/g, '""')}"`,
          `"${(c.parent_email || 'N/A').replace(/"/g, '""')}"`,
          `"${(primaryPhone || 'N/A').replace(/"/g, '""')}"`,
          `"${(secondaryPhone || 'N/A').replace(/"/g, '""')}"`,
          c.click_count || 1,
          `"${formatDate(c.first_clicked_at || c.clicked_at)}"`,
          `"${formatDate(c.last_clicked_at || c.clicked_at)}"`,
        ];
      });
      filename = `campaign_unique_clicks_${campaign?.campaign_id || "export"}.csv`;
    } else if (activeTab === "opens") {
      if (!openedLogs.length) return;
      headers = [
        "Parent Name",
        "Student(s)",
        "Email Address",
        "Parent Mobile Number",
        "Second Mobile Number",
        "First Opened At",
        "Last Opened At",
      ];
      rows = openedLogs.map((l) => {
        const { primaryPhone, secondaryPhone, studentNames } = getRecordDetails(l);
        const resolvedStudents = studentNames.length > 0 ? studentNames.join(", ") : (l.students?.join(", ") || 'N/A');
        return [
          `"${(l.parent_name || 'N/A').replace(/"/g, '""')}"`,
          `"${resolvedStudents.replace(/"/g, '""')}"`,
          `"${(l.recipient_email || 'N/A').replace(/"/g, '""')}"`,
          `"${(primaryPhone || 'N/A').replace(/"/g, '""')}"`,
          `"${(secondaryPhone || 'N/A').replace(/"/g, '""')}"`,
          `"${formatDate(l.first_opened_at)}"`,
          `"${formatDate(l.last_opened_at)}"`,
        ];
      });
      filename = `campaign_opens_${campaign?.campaign_id || "export"}.csv`;
    } else if (activeTab === "failed") {
      if (!failedLogs.length) return;
      headers = [
        "Parent Name",
        "Student(s)",
        "Email Address",
        "Parent Mobile Number",
        "Second Mobile Number",
        "Error Reason",
        "Failed At",
      ];
      rows = failedLogs.map((l) => {
        const { primaryPhone, secondaryPhone, studentNames } = getRecordDetails(l);
        const resolvedStudents = studentNames.length > 0 ? studentNames.join(", ") : (l.students?.join(", ") || 'N/A');
        return [
          `"${(l.parent_name || 'N/A').replace(/"/g, '""')}"`,
          `"${resolvedStudents.replace(/"/g, '""')}"`,
          `"${(l.recipient_email || 'N/A').replace(/"/g, '""')}"`,
          `"${(primaryPhone || 'N/A').replace(/"/g, '""')}"`,
          `"${(secondaryPhone || 'N/A').replace(/"/g, '""')}"`,
          `"${(l.error_message || 'SMTP dispatch error').replace(/"/g, '""')}"`,
          `"${formatDate(l.created_at)}"`,
        ];
      });
      filename = `campaign_failed_${campaign?.campaign_id || "export"}.csv`;
    }

    if (!rows.length) return;

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDeleteLogItem = async (logId) => {
    if (window.confirm("Are you sure you want to remove this failed log record?")) {
      setDeletingLogId(logId);
      try {
        if (onDeleteLog) await onDeleteLog(logId);
        setSelectedFailedLogIds((prev) => prev.filter((id) => id !== logId));
      } finally {
        setDeletingLogId(null);
      }
    }
  };

  const allFailedSelected =
    filteredFailed.length > 0 &&
    filteredFailed.every((l) => selectedFailedLogIds.includes(l.log_id));

  const isPartiallyFailedSelected =
    filteredFailed.some((l) => selectedFailedLogIds.includes(l.log_id)) &&
    !allFailedSelected;

  const handleToggleSelectAllFailed = () => {
    if (allFailedSelected) {
      setSelectedFailedLogIds((prev) =>
        prev.filter((id) => !filteredFailed.some((l) => l.log_id === id))
      );
    } else {
      const idsToAdd = filteredFailed.map((l) => l.log_id);
      setSelectedFailedLogIds((prev) => Array.from(new Set([...prev, ...idsToAdd])));
    }
  };

  const handleToggleFailedRow = (logId) => {
    setSelectedFailedLogIds((prev) =>
      prev.includes(logId) ? prev.filter((id) => id !== logId) : [...prev, logId]
    );
  };

  const handleBulkDeleteLogs = async () => {
    if (selectedFailedLogIds.length === 0) return;
    if (
      window.confirm(
        `Are you sure you want to remove ${selectedFailedLogIds.length} failed email log records?`
      )
    ) {
      setIsBulkDeletingLogs(true);
      try {
        if (onBulkDeleteLogs) {
          await onBulkDeleteLogs(selectedFailedLogIds);
        } else if (onDeleteLog) {
          for (const id of selectedFailedLogIds) {
            await onDeleteLog(id);
          }
        }
        setSelectedFailedLogIds([]);
      } finally {
        setIsBulkDeletingLogs(false);
      }
    }
  };

  const handleRetryFailedOnly = async () => {
    if (!campaign?.campaign_id) return;
    setIsRetrying(true);
    try {
      if (onRetryFailed) await onRetryFailed(campaign.campaign_id, true);
    } finally {
      setIsRetrying(false);
    }
  };

  const handleCopyFailedEmails = async () => {
    if (failedLogs.length === 0) return;
    
    const emailList = failedLogs
      .map(log => log.recipient_email)
      .filter(Boolean)
      .join("\n");
      
    try {
      await navigator.clipboard.writeText(emailList);
      setCopiedEmails(true);
      setTimeout(() => setCopiedEmails(false), 2000);
    } catch (err) {
      console.error("Failed to copy text: ", err);
      alert("Failed to copy emails to clipboard.");
    }
  };

  const startEditLogEmail = (log) => {
    setEditingLogId(log.log_id);
    setEditEmailValue(log.recipient_email || "");
  };

  const cancelEditLogEmail = () => {
    setEditingLogId(null);
    setEditEmailValue("");
  };

  const handleSaveAndResendLogEmail = async (logId) => {
    if (!editEmailValue || !editEmailValue.includes("@")) {
      alert("Please enter a valid email address.");
      return;
    }

    setIsSavingEmail(true);
    try {
      if (onUpdateLogEmail) await onUpdateLogEmail(logId, editEmailValue.trim());
      setEditingLogId(null);
    } finally {
      setIsSavingEmail(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full h-full overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#1865F2] flex items-center justify-center font-bold">
              <MousePointerClick className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-800">Campaign Dispatch & Click Analytics Audit</h3>
              <p className="text-xs text-slate-500">Detailed record of parent email interactions, failures, and click trails</p>
            </div>
          </div>
          <button
            onClick={() => {
              setUserTab(null);
              onClose();
            }}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {isLoading ? (
            <div className="py-16 text-center">
              <div className="w-8 h-8 border-3 border-[#1865F2]/20 border-t-[#1865F2] rounded-full animate-spin mx-auto mb-3" />
              <p className="text-xs font-semibold text-slate-500">Fetching campaign audit trail...</p>
            </div>
          ) : !campaign ? (
            <div className="py-12 text-center text-slate-500 text-sm">
              Failed to load campaign statistics.
            </div>
          ) : (
            <>
              {/* Campaign Summary Banner */}
              <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white rounded-xl p-5 shadow-lg relative overflow-hidden">
                <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1 max-w-md">
                    <span className="text-[11px] font-bold tracking-wider uppercase px-2.5 py-0.5 rounded-full bg-white/10 text-blue-300">
                      {campaign.campus_name || "All Campuses"}
                    </span>
                    <h4 className="text-base font-bold text-white">{campaign.subject}</h4>
                    {campaign.cta_url && (
                      <a
                        href={campaign.cta_url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-slate-300 hover:text-white flex items-center gap-1 truncate"
                      >
                        <ExternalLink className="w-3 h-3 shrink-0" />
                        <span className="truncate">{campaign.cta_url}</span>
                      </a>
                    )}
                  </div>

                  <div className="flex items-center gap-4 bg-white/10 p-3 rounded-xl backdrop-blur-md">
                    <div className="text-center px-3 border-r border-white/10">
                      <p className="text-xs text-slate-300">Total Sent</p>
                      <p className="text-lg font-bold text-white">{campaign.total_sent}</p>
                    </div>
                    <div className="text-center px-3 border-r border-white/10">
                      <p className="text-xs text-slate-300">Failed</p>
                      <p className={`text-lg font-bold ${campaign.total_failed > 0 ? "text-rose-400" : "text-white"}`}>
                        {campaign.total_failed}
                      </p>
                    </div>
                    <div className="text-center px-3 border-r border-white/10">
                      <p className="text-xs text-slate-300">Unique Opens</p>
                      <p className="text-lg font-bold text-blue-400">{uniqueOpens} <span className="text-xs text-slate-400 font-normal">({openRate}%)</span></p>
                    </div>
                    <div className="text-center px-3">
                      <p className="text-xs text-slate-300">Unique Clicks</p>
                      <p className="text-lg font-bold text-emerald-400">{statsData?.unique_clicks || campaign.total_clicks}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Sub-Navigation Tabs */}
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setUserTab("opens")}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                      activeTab === "opens"
                        ? "bg-blue-500 text-white shadow-sm"
                        : "bg-blue-50 text-blue-700 hover:bg-blue-100"
                    }`}
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Email Opens ({openedLogs.length})</span>
                  </button>

                  <button
                    onClick={() => setUserTab("clicks")}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                      activeTab === "clicks"
                        ? "bg-[#1865F2] text-white shadow-sm"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    <MousePointerClick className="w-3.5 h-3.5" />
                    <span>Parent Clicks ({uniqueClicks.length})</span>
                  </button>

                  <button
                    onClick={() => setUserTab("failed")}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                      activeTab === "failed"
                        ? "bg-rose-600 text-white shadow-sm"
                        : "bg-rose-50 text-rose-700 hover:bg-rose-100"
                    }`}
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Failed Emails ({failedLogs.length})</span>
                  </button>
                </div>

                {activeTab === "failed" && failedLogs.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    {selectedFailedLogIds.length > 0 && (
                      <button
                        onClick={handleBulkDeleteLogs}
                        disabled={isBulkDeletingLogs}
                        className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all cursor-pointer disabled:opacity-50 animate-in fade-in"
                        title="Delete Selected Failed Logs"
                      >
                        <Trash2 className={`w-3.5 h-3.5 text-rose-600 ${isBulkDeletingLogs ? "animate-spin" : ""}`} />
                        <span>{isBulkDeletingLogs ? "Deleting..." : `Delete Selected (${selectedFailedLogIds.length})`}</span>
                      </button>
                    )}
                    <button
                      onClick={handleCopyFailedEmails}
                      className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>{copiedEmails ? "Copied!" : "Copy Failed Emails"}</span>
                    </button>
                    <button
                      onClick={handleRetryFailedOnly}
                      disabled={isRetrying}
                      className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all disabled:opacity-50 cursor-pointer"
                    >
                      <RotateCcw className={`w-3.5 h-3.5 ${isRetrying ? "animate-spin" : ""}`} />
                      <span>Resend Failed Emails Only</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Tab 1: Parent Clicks */}
              {activeTab === "clicks" && (
                <div>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <h4 className="text-sm font-bold text-slate-800 shrink-0">
                        Parent Click Audit Log ({filteredClicks.length} of {displayedClicks.length})
                      </h4>
                      {clicks.length > uniqueClicks.length && (
                        <div className="inline-flex items-center rounded-lg bg-slate-100 p-0.5 text-[11px] font-semibold text-slate-600">
                          <button
                            type="button"
                            onClick={() => setUniqueOnly(true)}
                            className={`px-2.5 py-1 rounded-md transition-all ${
                              uniqueOnly
                                ? "bg-white text-[#1865F2] shadow-2xs font-bold"
                                : "text-slate-500 hover:text-slate-700 cursor-pointer"
                            }`}
                          >
                            Unique Clicks ({uniqueClicks.length})
                          </button>
                          <button
                            type="button"
                            onClick={() => setUniqueOnly(false)}
                            className={`px-2.5 py-1 rounded-md transition-all ${
                              !uniqueOnly
                                ? "bg-white text-[#1865F2] shadow-2xs font-bold"
                                : "text-slate-500 hover:text-slate-700 cursor-pointer"
                            }`}
                          >
                            All Clicks ({clicks.length})
                          </button>
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          placeholder="Search parent or email..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs w-48 sm:w-56 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                        />
                      </div>
                      {clicks.length > 0 && (
                        <button
                          onClick={handleExportCSV}
                          className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-semibold text-xs flex items-center gap-1.5 transition-all shrink-0 cursor-pointer"
                          title="Export unique clicks to CSV"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Export CSV</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {clicks.length === 0 ? (
                    <div className="py-12 text-center border-2 border-dashed border-slate-200 rounded-xl bg-slate-50/50">
                      <MousePointerClick className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                      <p className="text-xs font-semibold text-slate-600">No CTA button clicks recorded yet</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        When parents click "View Camps & Enroll Now" in their email, their activity will appear here in real-time.
                      </p>
                    </div>
                  ) : filteredClicks.length === 0 ? (
                    <div className="py-12 text-center border-2 border-dashed border-slate-200 rounded-xl bg-slate-50/50">
                      <Search className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                      <p className="text-xs font-semibold text-slate-600">No matches found</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        No clicks match your search for "{searchQuery}"
                      </p>
                    </div>
                  ) : (
                    <div className="border border-slate-200 rounded-xl overflow-hidden">
                      <table className="w-full text-left border-collapse table-fixed">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                            <th className="py-3 px-3 w-[5%] text-center">#</th>
                            <th className="py-3 px-4 w-[26%]">Parent & Student(s)</th>
                            <th className="py-3 px-4 w-[24%]">Parent Email</th>
                            <th className="py-3 px-4 w-[25%]">Mobile Number</th>
                            <th className="py-3 px-4 w-[20%] text-right">Clicked Timestamp</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs">
                          {filteredClicks.map((click, index) => {
                            const isRegisteredParent = Boolean(click.parent_id || (click.parent_name && click.parent_name !== "Parent" && click.parent_name !== "N/A"));
                            const { primaryPhone, secondaryPhone, studentNames } = getRecordDetails(click);

                            return (
                              <tr key={click.click_id} className="hover:bg-slate-50/60 transition-colors">
                                <td className="py-3 px-3 text-center font-medium text-slate-400">
                                  {index + 1}
                                </td>
                                <td className="py-3 px-4 font-semibold text-slate-800 overflow-hidden">
                                  {isRegisteredParent ? (
                                    <div className="flex flex-col gap-0.5 overflow-hidden">
                                      <div className="flex items-center gap-2 overflow-hidden">
                                        <div className="w-6 h-6 rounded-full bg-blue-100 text-[#1865F2] flex items-center justify-center text-xs font-bold shrink-0">
                                          <User className="w-3.5 h-3.5" />
                                        </div>
                                        <span className="font-bold text-slate-900 truncate">{click.parent_name}</span>
                                      </div>
                                      {studentNames && studentNames.length > 0 && (
                                        <div className="flex items-center gap-1.5 text-[11px] text-slate-600 pl-8 overflow-hidden">
                                          <GraduationCap className="w-3.5 h-3.5 text-[#1865F2] shrink-0" />
                                          <span className="truncate font-medium text-slate-700" title={studentNames.join(", ")}>
                                            {studentNames.join(", ")}
                                          </span>
                                        </div>
                                      )}
                                    </div>
                                  ) : (
                                    <div className="flex flex-col gap-0.5 overflow-hidden">
                                      <div className="flex items-center gap-2">
                                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200/80 shadow-2xs">
                                          <span className="text-xs">📋</span>
                                          <span>External / Pasted List</span>
                                        </span>
                                      </div>
                                      {studentNames && studentNames.length > 0 && (
                                        <div className="flex items-center gap-1.5 text-[11px] text-slate-600 pl-1 overflow-hidden mt-0.5">
                                          <GraduationCap className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                          <span className="truncate font-medium text-slate-700" title={studentNames.join(", ")}>
                                            {studentNames.join(", ")}
                                          </span>
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </td>
                                <td className="py-3 px-4 text-slate-600 overflow-hidden">
                                  <div className="flex items-center gap-2 overflow-hidden">
                                    <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                    <span className="font-mono text-xs truncate">{click.parent_email || "N/A"}</span>
                                  </div>
                                </td>
                                <td className="py-3 px-4 overflow-hidden">
                                  {primaryPhone ? (
                                    <div className="flex flex-col gap-0.5 font-mono text-xs">
                                      <div className="flex items-center gap-1.5 font-bold text-slate-800">
                                        <Phone className="w-3.5 h-3.5 text-[#1865F2] shrink-0" />
                                        <a href={`tel:${primaryPhone}`} className="hover:underline hover:text-blue-600 truncate">
                                          {primaryPhone}
                                        </a>
                                      </div>
                                      {secondaryPhone && (
                                        <div className="flex items-center gap-1 text-[11px] text-slate-500 pl-5">
                                          <span className="text-slate-400 font-sans text-[10px] font-semibold">2nd:</span>
                                          <a href={`tel:${secondaryPhone}`} className="hover:underline hover:text-blue-600 truncate">
                                            {secondaryPhone}
                                          </a>
                                        </div>
                                      )}
                                    </div>
                                  ) : (
                                    <span className="text-slate-400 italic text-[11px] font-sans">No phone on file</span>
                                  )}
                                </td>
                                <td className="py-3 px-4 text-right overflow-hidden">
                                  <div className="flex flex-col items-end">
                                    <div className="flex items-center gap-1.5 justify-end">
                                      {click.click_count > 1 && (
                                        <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-[#1865F2] border border-blue-200/80 shrink-0">
                                          {click.click_count} clicks
                                        </span>
                                      )}
                                      <span className="font-medium text-slate-600 whitespace-nowrap">
                                        {formatDate(click.last_clicked_at || click.clicked_at)}
                                      </span>
                                    </div>
                                    {click.click_count > 1 && click.first_clicked_at && click.first_clicked_at !== (click.last_clicked_at || click.clicked_at) && (
                                      <span className="text-[10px] text-slate-400 whitespace-nowrap mt-0.5">
                                        First: {formatDate(click.first_clicked_at)}
                                      </span>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* Tab: Opens Log */}
              {activeTab === "opens" && (
                <div>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                    <h4 className="text-sm font-bold text-slate-800 shrink-0">
                      Email Open Tracking ({filteredOpens.length} of {openedLogs.length})
                    </h4>
                    <div className="flex items-center gap-2">
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          placeholder="Search parent, student, or email..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs w-48 sm:w-56 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                        />
                      </div>
                      {openedLogs.length > 0 && (
                        <button
                          onClick={handleExportCSV}
                          className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-semibold text-xs flex items-center gap-1.5 transition-all shrink-0"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Export CSV</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {openedLogs.length === 0 ? (
                    <div className="py-12 text-center border-2 border-dashed border-slate-200 rounded-xl bg-slate-50/50">
                      <Mail className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                      <p className="text-xs font-semibold text-slate-500">No email opens recorded yet.</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Once parents open the email, their tracking details will appear here.
                      </p>
                    </div>
                  ) : filteredOpens.length === 0 ? (
                    <div className="py-12 text-center border-2 border-dashed border-slate-200 rounded-xl bg-slate-50/50">
                      <Search className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                      <p className="text-xs font-semibold text-slate-600">No matches found</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        No opens match your search for "{searchQuery}"
                      </p>
                    </div>
                  ) : (
                    <div className="border border-slate-200 rounded-xl overflow-hidden">
                      <table className="w-full text-left border-collapse table-fixed">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                            <th className="py-3 px-3 w-[6%] text-center">#</th>
                            <th className="py-3 px-4 w-[24%]">Parent & Student(s)</th>
                            <th className="py-3 px-4 w-[24%]">Email Address</th>
                            <th className="py-3 px-4 w-[20%]">Mobile Number</th>
                            <th className="py-3 px-4 w-[13%]">First Opened At</th>
                            <th className="py-3 px-4 w-[13%]">Last Opened At</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs">
                          {filteredOpens.map((log, index) => {
                            const isRegisteredParent = Boolean(log.parent_id || (log.parent_name && log.parent_name !== "Parent" && log.parent_name !== "N/A"));
                            const { primaryPhone, secondaryPhone, studentNames } = getRecordDetails(log);
                            const displayStudents = (log.students && log.students.length > 0) ? log.students : studentNames;

                            return (
                              <tr key={log.log_id} className="hover:bg-slate-50/60">
                                <td className="py-3 px-3 text-center font-medium text-slate-400">
                                  {index + 1}
                                </td>
                                <td className="py-3 px-4 font-semibold text-slate-800 overflow-hidden">
                                  {isRegisteredParent ? (
                                    <>
                                      <p className="font-bold text-slate-900 truncate">{log.parent_name}</p>
                                      {displayStudents && displayStudents.length > 0 && (
                                        <div className="flex items-center gap-1 text-[11px] text-slate-500 mt-0.5 overflow-hidden">
                                          <GraduationCap className="w-3 h-3 text-[#1865F2] shrink-0" />
                                          <span className="truncate">{displayStudents.join(", ")}</span>
                                        </div>
                                      )}
                                    </>
                                  ) : (
                                    <div className="flex flex-col gap-0.5 overflow-hidden">
                                      <div className="flex items-center gap-1">
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200/80 shadow-2xs">
                                          <span>📋</span>
                                          <span>External / Pasted List</span>
                                        </span>
                                      </div>
                                      {displayStudents && displayStudents.length > 0 && (
                                        <div className="flex items-center gap-1 text-[11px] text-slate-500 mt-0.5 overflow-hidden">
                                          <GraduationCap className="w-3 h-3 text-amber-600 shrink-0" />
                                          <span className="truncate">{displayStudents.join(", ")}</span>
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </td>
                                <td className="py-3 px-4 font-medium text-slate-700 font-mono overflow-hidden truncate">
                                  {log.recipient_email}
                                </td>
                                <td className="py-3 px-4 overflow-hidden">
                                  {primaryPhone ? (
                                    <div className="flex flex-col gap-0.5 font-mono text-xs">
                                      <div className="flex items-center gap-1.5 font-bold text-slate-800">
                                        <Phone className="w-3.5 h-3.5 text-[#1865F2] shrink-0" />
                                        <a href={`tel:${primaryPhone}`} className="hover:underline hover:text-blue-600 truncate">
                                          {primaryPhone}
                                        </a>
                                      </div>
                                      {secondaryPhone && (
                                        <div className="flex items-center gap-1 text-[11px] text-slate-500 pl-5">
                                          <span className="text-slate-400 font-sans text-[10px] font-semibold">2nd:</span>
                                          <a href={`tel:${secondaryPhone}`} className="hover:underline hover:text-blue-600 truncate">
                                            {secondaryPhone}
                                          </a>
                                        </div>
                                      )}
                                    </div>
                                  ) : (
                                    <span className="text-slate-400 italic text-[11px] font-sans">No phone on file</span>
                                  )}
                                </td>
                                <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                                  {formatDate(log.first_opened_at)}
                                </td>
                                <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                                  {formatDate(log.last_opened_at)}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* Tab 2: Failed Email Logs */}
              {activeTab === "failed" && (
                <div>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                    <h4 className="text-sm font-bold text-slate-800 shrink-0">
                      Failed Email Dispatch Log ({filteredFailed.length} of {failedLogs.length})
                    </h4>
                    <div className="flex items-center gap-2">
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          placeholder="Search error, parent, or email..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs w-48 sm:w-56 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                        />
                      </div>
                      {selectedFailedLogIds.length > 0 && (
                        <button
                          onClick={handleBulkDeleteLogs}
                          disabled={isBulkDeletingLogs}
                          className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50 shrink-0"
                          title="Delete Selected Failed Logs"
                        >
                          <Trash2 className={`w-3.5 h-3.5 text-rose-600 ${isBulkDeletingLogs ? "animate-spin" : ""}`} />
                          <span>{isBulkDeletingLogs ? "Deleting..." : `Delete (${selectedFailedLogIds.length})`}</span>
                        </button>
                      )}
                      {failedLogs.length > 0 && (
                        <button
                          onClick={handleExportCSV}
                          className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-semibold text-xs flex items-center gap-1.5 transition-all shrink-0 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Export CSV</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {failedLogs.length === 0 ? (
                    <div className="py-12 text-center border-2 border-dashed border-slate-200 rounded-xl bg-slate-50/50">
                      <Mail className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                      <p className="text-xs font-semibold text-emerald-600">No Failed Emails Found!</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        All email dispatches for this campaign were delivered successfully.
                      </p>
                    </div>
                  ) : filteredFailed.length === 0 ? (
                    <div className="py-12 text-center border-2 border-dashed border-slate-200 rounded-xl bg-slate-50/50">
                      <Search className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                      <p className="text-xs font-semibold text-slate-600">No matches found</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        No failed emails match your search for "{searchQuery}"
                      </p>
                    </div>
                  ) : (
                    <div className="border border-slate-200 rounded-xl overflow-hidden">
                      <table className="w-full text-left border-collapse table-fixed">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                            <th className="py-3 px-3 w-[5%] text-center">
                              <button
                                type="button"
                                onClick={handleToggleSelectAllFailed}
                                className="cursor-pointer text-slate-400 hover:text-[#1865F2] transition-colors inline-flex items-center justify-center p-0.5"
                                title={allFailedSelected ? "Deselect All" : "Select All"}
                              >
                                {allFailedSelected ? (
                                  <CheckSquare className="w-4 h-4 text-[#1865F2]" />
                                ) : isPartiallyFailedSelected ? (
                                  <MinusSquare className="w-4 h-4 text-[#1865F2]" />
                                ) : (
                                  <Square className="w-4 h-4 text-slate-400" />
                                )}
                              </button>
                            </th>
                            <th className="py-3 px-4 w-[22%]">Parent & Student(s)</th>
                            <th className="py-3 px-4 w-[25%]">Failed Email / Edit & Resend</th>
                            <th className="py-3 px-4 w-[18%]">Mobile Number</th>
                            <th className="py-3 px-4 w-[18%]">Error Reason</th>
                            <th className="py-3 px-4 w-[12%] text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs">
                          {filteredFailed.map((log) => {
                            const isEditing = editingLogId === log.log_id;
                            const isRegisteredParent = Boolean(log.parent_id || (log.parent_name && log.parent_name !== "Parent" && log.parent_name !== "N/A"));
                            const isSelected = selectedFailedLogIds.includes(log.log_id);
                            const { primaryPhone, secondaryPhone, studentNames } = getRecordDetails(log);
                            const displayStudents = (log.students && log.students.length > 0) ? log.students : studentNames;

                            return (
                              <tr
                                key={log.log_id}
                                className={`transition-all ${
                                  isSelected ? "bg-rose-50/50 hover:bg-rose-50/70" : "hover:bg-slate-50/60"
                                }`}
                              >
                                <td className="py-3 px-3 text-center">
                                  <button
                                    type="button"
                                    onClick={() => handleToggleFailedRow(log.log_id)}
                                    className="cursor-pointer text-slate-400 hover:text-[#1865F2] transition-colors inline-flex items-center justify-center p-0.5"
                                    title={isSelected ? "Deselect row" : "Select row"}
                                  >
                                    {isSelected ? (
                                      <CheckSquare className="w-4 h-4 text-[#1865F2]" />
                                    ) : (
                                      <Square className="w-4 h-4 text-slate-300 hover:text-slate-400" />
                                    )}
                                  </button>
                                </td>
                                <td className="py-3 px-4 font-semibold text-slate-800 overflow-hidden">
                                  {isRegisteredParent ? (
                                    <>
                                      <p className="font-bold text-slate-900 truncate">{log.parent_name}</p>
                                      {displayStudents && displayStudents.length > 0 && (
                                        <div className="flex items-center gap-1 text-[11px] text-slate-500 mt-0.5 overflow-hidden">
                                          <GraduationCap className="w-3 h-3 text-[#1865F2] shrink-0" />
                                          <span className="truncate">{displayStudents.join(", ")}</span>
                                        </div>
                                      )}
                                    </>
                                  ) : (
                                    <div className="flex flex-col gap-0.5 overflow-hidden">
                                      <div className="flex items-center gap-1">
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200/80 shadow-2xs">
                                          <span>📋</span>
                                          <span>External / Pasted List</span>
                                        </span>
                                      </div>
                                      {displayStudents && displayStudents.length > 0 && (
                                        <div className="flex items-center gap-1 text-[11px] text-slate-500 mt-0.5 overflow-hidden">
                                          <GraduationCap className="w-3 h-3 text-amber-600 shrink-0" />
                                          <span className="truncate">{displayStudents.join(", ")}</span>
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </td>
                                
                                {/* Failed Email Column with Inline Edit */}
                                <td className="py-3 px-4 font-medium text-slate-700 overflow-hidden">
                                  {isEditing ? (
                                    <div className="flex items-center gap-2 overflow-hidden">
                                      <input
                                        type="email"
                                        value={editEmailValue}
                                        onChange={(e) => setEditEmailValue(e.target.value)}
                                        className="px-2.5 py-1 text-xs border border-[#1865F2] rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 w-40 sm:w-56 font-mono shrink-0"
                                        placeholder="Enter correct email..."
                                        autoFocus
                                      />
                                      <button
                                        onClick={() => handleSaveAndResendLogEmail(log.log_id)}
                                        disabled={isSavingEmail}
                                        className="px-2.5 py-1 bg-[#1865F2] hover:bg-blue-700 text-white rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all disabled:opacity-50 shrink-0"
                                        title="Save Email & Resend Broadcast"
                                      >
                                        <Send className="w-3 h-3 shrink-0" />
                                        <span>Send</span>
                                      </button>
                                      <button
                                        onClick={cancelEditLogEmail}
                                        className="p-1 text-slate-400 hover:text-slate-600 rounded-lg text-xs shrink-0"
                                        title="Cancel"
                                      >
                                        ✕
                                      </button>
                                    </div>
                                  ) : (
                                    <div className="flex items-center gap-2 overflow-hidden">
                                      <span className="font-mono truncate">{log.recipient_email}</span>
                                      <button
                                        onClick={() => startEditLogEmail(log)}
                                        className="p-1 rounded-md text-blue-600 hover:bg-blue-50 transition-all flex items-center gap-1 text-[11px] font-semibold shrink-0"
                                        title="Edit Email Address & Resend"
                                      >
                                        <Edit2 className="w-3.5 h-3.5 shrink-0" />
                                        <span>Edit</span>
                                      </button>
                                    </div>
                                  )}
                                </td>

                                <td className="py-3 px-4 overflow-hidden">
                                  {primaryPhone ? (
                                    <div className="flex flex-col gap-0.5 font-mono text-xs">
                                      <div className="flex items-center gap-1.5 font-bold text-slate-800">
                                        <Phone className="w-3.5 h-3.5 text-[#1865F2] shrink-0" />
                                        <a href={`tel:${primaryPhone}`} className="hover:underline hover:text-blue-600 truncate">
                                          {primaryPhone}
                                        </a>
                                      </div>
                                      {secondaryPhone && (
                                        <div className="flex items-center gap-1 text-[11px] text-slate-500 pl-5">
                                          <span className="text-slate-400 font-sans text-[10px] font-semibold">2nd:</span>
                                          <a href={`tel:${secondaryPhone}`} className="hover:underline hover:text-blue-600 truncate">
                                            {secondaryPhone}
                                          </a>
                                        </div>
                                      )}
                                    </div>
                                  ) : (
                                    <span className="text-slate-400 italic text-[11px] font-sans">No phone on file</span>
                                  )}
                                </td>

                                <td className="py-3 px-4 text-rose-600 font-mono text-[11px]">
                                  {log.error_message || "SMTP dispatch error"}
                                </td>

                                <td className="py-3 px-4 text-right whitespace-nowrap">
                                  <button
                                    onClick={() => handleDeleteLogItem(log.log_id)}
                                    disabled={deletingLogId === log.log_id}
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-all disabled:opacity-50"
                                    title="Clear Failed Log"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
