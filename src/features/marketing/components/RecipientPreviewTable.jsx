import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  Users,
  Mail,
  Search,
  Download,
  RefreshCw,
  GraduationCap,
  CheckCircle,
  Check,
  Copy,
  Filter,
  Tent,
  Award,
  Building2,
  ChevronDown,
  X,
} from "lucide-react";
import { marketingService } from "../services/marketingApi";

const AUDIENCE_FILTERS = [
  {
    id: "all",
    label: "All Active Parents",
    shortLabel: "All",
    icon: Users,
    desc: "All active parent email addresses enrolled at this campus",
  },
  {
    id: "camp_only",
    label: "Camp Only",
    shortLabel: "Camp Only",
    icon: Tent,
    desc: "Students who attended Camps only (never enrolled in Belt or Partnership)",
    badgeColor: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  {
    id: "belt_only",
    label: "Belt Only",
    shortLabel: "Belt Only",
    icon: Award,
    desc: "Students in the Belt program only (never attended Camps or Partner Schools)",
    badgeColor: "bg-amber-50 text-amber-800 border-amber-200",
  },
  {
    id: "partnership_only",
    label: "Partnership Only",
    shortLabel: "Partner Only",
    icon: Building2,
    desc: "Students enrolled via Partner Schools only",
    badgeColor: "bg-purple-50 text-purple-700 border-purple-200",
  },
  {
    id: "camp_all",
    label: "All Camp Families",
    shortLabel: "All Camps",
    icon: Tent,
    desc: "Any student with a camp enrollment record",
  },
  {
    id: "belt_all",
    label: "All Belt Families",
    shortLabel: "All Belts",
    icon: Award,
    desc: "Any student with an active or past belt program record",
  },
  {
    id: "partnership_all",
    label: "All Partner Families",
    shortLabel: "All Partners",
    icon: Building2,
    desc: "Any student associated with partner schools",
  },
];

export default function RecipientPreviewTable({
  recipients = [],
  isLoading = false,
  activeCampus = null,
  onRefresh,
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const [audienceType, setAudienceType] = useState("all");
  const [targetCamp, setTargetCamp] = useState("");
  const [targetBelt, setTargetBelt] = useState("");
  const [targetPartner, setTargetPartner] = useState("");

  const [filterOptions, setFilterOptions] = useState({
    camps: [],
    belts: [],
    partner_schools: [],
    audience_types: [],
  });

  const [filteredRecipientsState, setFilteredRecipientsState] = useState(recipients);
  const [isFiltering, setIsFiltering] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState(null);
  const [showCopyDropdown, setShowCopyDropdown] = useState(false);
  const copyDropdownRef = useRef(null);

  const isDefaultFilter = audienceType === "all" && !targetCamp && !targetBelt && !targetPartner;
  const dataRecipients = isDefaultFilter ? recipients : filteredRecipientsState;

  // Load available camps, belts, and partner schools dynamically from backend
  useEffect(() => {
    let isMounted = true;
    const campusId = activeCampus?.campus_id || activeCampus?.id;

    marketingService
      .getRecipientFilterOptions(campusId)
      .then((res) => {
        if (isMounted && res) {
          setFilterOptions({
            camps: Array.isArray(res.camps) ? res.camps : [],
            belts: Array.isArray(res.belts) ? res.belts : [],
            partner_schools: Array.isArray(res.partner_schools) ? res.partner_schools : [],
            audience_types: Array.isArray(res.audience_types) ? res.audience_types : [],
          });
        }
      })
      .catch((err) => {
        console.warn("Could not load recipient filter options:", err);
      });

    return () => {
      isMounted = false;
    };
  }, [activeCampus?.campus_id, activeCampus?.id]);

  // Close copy dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (copyDropdownRef.current && !copyDropdownRef.current.contains(event.target)) {
        setShowCopyDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Fetch recipients whenever audience filter or sub-filters change
  const fetchFilteredRecipients = useCallback(async () => {
    setIsFiltering(true);
    try {
      const campusId = activeCampus?.campus_id || activeCampus?.id;
      const params = {
        campus_id: campusId,
        audience_type: audienceType,
        target_camp: targetCamp || undefined,
        target_belt: targetBelt || undefined,
        target_partner: targetPartner || undefined,
      };
      const result = await marketingService.getRecipients(params);
      setFilteredRecipientsState(Array.isArray(result) ? result : []);
    } catch (err) {
      console.error("Failed to load filtered recipients:", err);
    } finally {
      setIsFiltering(false);
    }
  }, [activeCampus, audienceType, targetCamp, targetBelt, targetPartner]);

  // Trigger refetch when filters change (skip initial if default 'all')
  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    fetchFilteredRecipients();
  }, [audienceType, targetCamp, targetBelt, targetPartner, fetchFilteredRecipients]);

  // Client-side search matching across parent, student names, and all 4 emails
  const filteredRecipients = useMemo(() => {
    if (!searchTerm.trim()) return dataRecipients;
    const term = searchTerm.toLowerCase();
    return dataRecipients.filter((r) => {
      const nameMatch = r.parent_name?.toLowerCase().includes(term);
      const emailMatch =
        r.parent_email?.toLowerCase().includes(term) ||
        r.parent_email_2?.toLowerCase().includes(term) ||
        r.parent_work_email?.toLowerCase().includes(term) ||
        r.parent_work_email_2?.toLowerCase().includes(term);
      const studentMatch = r.students?.some((s) => s.toLowerCase().includes(term));
      const progMatch = r.programs?.some((p) => p.toLowerCase().includes(term));
      return nameMatch || emailMatch || studentMatch || progMatch;
    });
  }, [dataRecipients, searchTerm]);

  // Live total emails count
  const totalEmailAddresses = useMemo(() => {
    return filteredRecipients.reduce((acc, r) => acc + (r.total_emails_count || 0), 0);
  }, [filteredRecipients]);

  // 1-Click Copy Unique Recipient Emails to Clipboard
  const handleCopyEmails = async (format = "comma") => {
    try {
      const campusId = activeCampus?.campus_id || activeCampus?.id;
      let emailList = [];

      // 1. Try backend copy endpoint for clean server-validated emails
      try {
        const copyRes = await marketingService.copyRecipientEmails({
          campus_id: campusId,
          audience_type: audienceType,
          target_camp: targetCamp || undefined,
          target_belt: targetBelt || undefined,
          target_partner: targetPartner || undefined,
        });
        if (copyRes && Array.isArray(copyRes.emails) && copyRes.emails.length > 0) {
          emailList = copyRes.emails;
        }
      } catch (e) {
        console.warn("Backend copy failed, using local recipients:", e);
      }

      // 2. Local fallback if API didn't return or was offline
      if (emailList.length === 0) {
        const emailSet = new Set();
        filteredRecipients.forEach((r) => {
          [r.parent_email, r.parent_email_2, r.parent_work_email, r.parent_work_email_2].forEach((em) => {
            if (em && typeof em === "string" && em.includes("@")) {
              emailSet.add(em.trim().toLowerCase());
            }
          });
        });
        emailList = Array.from(emailSet);
      }

      if (emailList.length === 0) {
        setCopyFeedback("No emails to copy");
        setTimeout(() => setCopyFeedback(null), 2500);
        return;
      }

      const formattedText = format === "newline" ? emailList.join("\n") : emailList.join(", ");

      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(formattedText);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = formattedText;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
      }

      setShowCopyDropdown(false);
      setCopyFeedback(`Copied ${emailList.length} Emails!`);
      setTimeout(() => setCopyFeedback(null), 3500);
    } catch (err) {
      console.error("Failed to copy emails to clipboard:", err);
      setCopyFeedback("Copy failed");
      setTimeout(() => setCopyFeedback(null), 2500);
    }
  };

  // Reset all filters back to default
  const handleResetFilters = () => {
    setAudienceType("all");
    setTargetCamp("");
    setTargetBelt("");
    setTargetPartner("");
    setSearchTerm("");
  };

  const hasActiveFilters =
    audienceType !== "all" || Boolean(targetCamp) || Boolean(targetBelt) || Boolean(targetPartner);

  // Active filter description
  const activeFilterMeta = useMemo(() => {
    return AUDIENCE_FILTERS.find((f) => f.id === audienceType) || AUDIENCE_FILTERS[0];
  }, [audienceType]);

  // Export CSV
  const handleExportCSV = () => {
    if (!filteredRecipients.length) return;

    const headers = [
      "Parent ID",
      "Parent Name",
      "Students",
      "Programs",
      "Primary Parent Email",
      "Secondary Parent Email",
      "Work Email 1",
      "Work Email 2",
      "Total Target Emails",
    ];

    const rows = filteredRecipients.map((r) => [
      r.parent_id,
      `"${r.parent_name || "N/A"}"`,
      `"${(r.students || []).join(", ")}"`,
      `"${(r.programs || []).join(", ")}"`,
      `"${r.parent_email || ""}"`,
      `"${r.parent_email_2 || ""}"`,
      `"${r.parent_work_email || ""}"`,
      `"${r.parent_work_email_2 || ""}"`,
      r.total_emails_count || 0,
    ]);

    const csvContent = [headers.join(","), ...rows.map((row) => row.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    const filterTag = audienceType !== "all" ? `_${audienceType}` : "";
    link.setAttribute(
      "download",
      `marketing_recipients_${activeCampus?.campus_name?.replace(/\s+/g, "_") || "campus"}${filterTag}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const loadingState = isLoading || isFiltering;

  return (
    <div className="bg-white/95 backdrop-blur-md rounded-2xl border border-slate-200/80 shadow-sm p-6 lg:p-8 space-y-6 transition-all">
      {/* Top Banner & Metrics Action Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 pb-6 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2.5 text-slate-900">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#1865F2] flex items-center justify-center font-bold">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 tracking-tight">
                Target Parent Recipient Email List
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 font-medium">
                {activeCampus
                  ? `Showing active parent email addresses enrolled at ${activeCampus.campus_name}`
                  : "Showing active parent email addresses system-wide"}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Live Metric Badges */}
          <div className="flex items-center gap-4 bg-slate-50 border border-slate-200 px-4 py-2 rounded-xl shadow-3xs">
            <div className="text-center pr-3 border-r border-slate-200">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Parents</p>
              {loadingState ? (
                <div className="h-5 w-8 bg-slate-200 rounded animate-pulse mx-auto my-0.5" />
              ) : (
                <p className="text-base font-extrabold text-slate-900">{filteredRecipients.length}</p>
              )}
            </div>
            <div className="text-center">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Emails</p>
              {loadingState ? (
                <div className="h-5 w-8 bg-blue-200 rounded animate-pulse mx-auto my-0.5" />
              ) : (
                <p className="text-base font-extrabold text-[#1865F2]">{totalEmailAddresses}</p>
              )}
            </div>
          </div>

          {/* 1-Click Copy Emails Button with Format Dropdown */}
          <div className="relative" ref={copyDropdownRef}>
            <div className="inline-flex rounded-xl shadow-xs overflow-hidden">
              <button
                onClick={() => handleCopyEmails("comma")}
                disabled={loadingState || filteredRecipients.length === 0}
                className={`px-3.5 py-2.5 font-bold text-xs flex items-center gap-2 transition-all cursor-pointer ${
                  copyFeedback
                    ? "bg-emerald-600 text-white"
                    : "bg-[#1865F2] hover:bg-blue-700 text-white active:scale-95"
                } disabled:opacity-50 disabled:cursor-not-allowed`}
                title="1-Click Copy All Unique Emails (comma-separated for BCC)"
              >
                {copyFeedback ? (
                  <>
                    <Check className="w-4 h-4 animate-scale-in" />
                    <span>{copyFeedback}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Copy Emails</span>
                    <span className="px-1.5 py-0.2 rounded-full bg-white/20 text-[10px] font-extrabold">
                      {totalEmailAddresses}
                    </span>
                  </>
                )}
              </button>

              <button
                onClick={() => setShowCopyDropdown((prev) => !prev)}
                disabled={loadingState || filteredRecipients.length === 0}
                className="px-2 py-2.5 bg-[#1865F2] hover:bg-blue-700 text-white border-l border-blue-400/40 transition-all cursor-pointer disabled:opacity-50"
                title="Choose Copy Format"
              >
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Copy Format Dropdown */}
            {showCopyDropdown && (
              <div className="absolute right-0 mt-1.5 w-60 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-30 animate-fade-in text-xs">
                <div className="px-3 py-1 border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Choose Copy Format
                </div>
                <button
                  onClick={() => handleCopyEmails("comma")}
                  className="w-full text-left px-3 py-2 text-slate-700 hover:bg-slate-50 flex items-center justify-between font-semibold"
                >
                  <span>Comma-separated</span>
                  <span className="text-[10px] text-slate-400 font-mono">email1, email2</span>
                </button>
                <button
                  onClick={() => handleCopyEmails("newline")}
                  className="w-full text-left px-3 py-2 text-slate-700 hover:bg-slate-50 flex items-center justify-between font-semibold"
                >
                  <span>Newline (One per line)</span>
                  <span className="text-[10px] text-slate-400 font-mono">one/line</span>
                </button>
              </div>
            )}
          </div>

          {/* Export CSV Button */}
          <button
            onClick={handleExportCSV}
            disabled={filteredRecipients.length === 0 || loadingState}
            className="px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1.5 transition-all disabled:opacity-50 cursor-pointer shadow-3xs"
            title="Export CSV spreadsheet"
          >
            <Download className="w-4 h-4 text-slate-600" />
            <span>Export Sheet</span>
          </button>

          {/* Refresh Button */}
          <button
            onClick={() => {
              if (hasActiveFilters) {
                fetchFilteredRecipients();
              } else if (onRefresh) {
                onRefresh();
              }
            }}
            className="p-2.5 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-all text-xs font-semibold cursor-pointer shadow-3xs"
            title="Refresh List"
          >
            <RefreshCw className={`w-4 h-4 ${loadingState ? "animate-spin text-[#1865F2]" : ""}`} />
          </button>
        </div>
      </div>

      {/* ================= Audience Filter Toolbar ================= */}
      <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/90 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-[#1865F2]" />
            <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Audience Filter Options
            </span>
            <span className="text-[11px] font-medium text-slate-500">
              • Filter by attendance & program exclusivity
            </span>
          </div>

          {hasActiveFilters && (
            <button
              onClick={handleResetFilters}
              className="text-xs font-bold text-rose-600 hover:text-rose-700 flex items-center gap-1 cursor-pointer transition-colors"
            >
              <X className="w-3.5 h-3.5" />
              <span>Reset Filters</span>
            </button>
          )}
        </div>

        {/* Primary Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5">
          {AUDIENCE_FILTERS.map((filter) => {
            const Icon = filter.icon;
            const isSelected = audienceType === filter.id;
            return (
              <button
                key={filter.id}
                onClick={() => {
                  setAudienceType(filter.id);
                  // Clear incompatible secondary filters
                  if (filter.id.startsWith("camp") && !filter.id.includes("belt")) {
                    setTargetBelt("");
                    setTargetPartner("");
                  } else if (filter.id.startsWith("belt")) {
                    setTargetCamp("");
                    setTargetPartner("");
                  } else if (filter.id.startsWith("partnership")) {
                    setTargetCamp("");
                    setTargetBelt("");
                  }
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                  isSelected
                    ? "bg-[#1865F2] text-white shadow-2xs"
                    : "bg-white hover:bg-slate-100 text-slate-700 border border-slate-200/80"
                }`}
                title={filter.desc}
              >
                <Icon className={`w-3.5 h-3.5 ${isSelected ? "text-white" : "text-slate-500"}`} />
                <span>{filter.label}</span>
              </button>
            );
          })}
        </div>

        {/* Dynamic Secondary Dropdowns: Choose Specific Camp, Belt, or Partner School */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-200/60">
          {/* Choose Camp Dropdown */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-600 flex items-center gap-1">
              <Tent className="w-3 h-3 text-emerald-600" />
              <span>Choose Camp</span>
            </label>
            <select
              value={targetCamp}
              onChange={(e) => {
                setTargetCamp(e.target.value);
                if (e.target.value && !audienceType.startsWith("camp")) {
                  setAudienceType("camp_all");
                }
              }}
              className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1865F2]/20 focus:border-[#1865F2] transition-all"
            >
              <option value="">All Camps ({filterOptions.camps.length})</option>
              {filterOptions.camps.map((camp) => (
                <option key={camp.id} value={camp.label}>
                  {camp.label} {camp.count ? `(${camp.count} students)` : ""}
                </option>
              ))}
            </select>
          </div>

          {/* Choose Belt Dropdown */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-600 flex items-center gap-1">
              <Award className="w-3 h-3 text-amber-600" />
              <span>Choose Belt</span>
            </label>
            <select
              value={targetBelt}
              onChange={(e) => {
                setTargetBelt(e.target.value);
                if (e.target.value && !audienceType.startsWith("belt")) {
                  setAudienceType("belt_all");
                }
              }}
              className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1865F2]/20 focus:border-[#1865F2] transition-all"
            >
              <option value="">All Belt Levels ({filterOptions.belts.length})</option>
              {filterOptions.belts.map((belt) => (
                <option key={belt.id} value={belt.label}>
                  {belt.label} {belt.count ? `(${belt.count} students)` : ""}
                </option>
              ))}
            </select>
          </div>

          {/* Choose Partner School Dropdown */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-600 flex items-center gap-1">
              <Building2 className="w-3 h-3 text-purple-600" />
              <span>Choose Partner School</span>
            </label>
            <select
              value={targetPartner}
              onChange={(e) => {
                setTargetPartner(e.target.value);
                if (e.target.value && !audienceType.startsWith("partnership")) {
                  setAudienceType("partnership_all");
                }
              }}
              className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1865F2]/20 focus:border-[#1865F2] transition-all"
            >
              <option value="">All Partner Schools ({filterOptions.partner_schools.length})</option>
              {filterOptions.partner_schools.map((school) => (
                <option key={school.id} value={school.label}>
                  {school.label} {school.count ? `(${school.count} students)` : ""}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Active Filter Summary Pill */}
        <div className="text-[11px] text-slate-600 font-medium flex items-center justify-between pt-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="font-bold text-slate-700">Active Audience:</span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide bg-blue-50 text-[#1865F2] border border-blue-200/80">
              {activeFilterMeta.label}
            </span>
            {targetCamp && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                <Tent className="w-2.5 h-2.5 text-emerald-600" /> {targetCamp}
              </span>
            )}
            {targetBelt && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                <Award className="w-2.5 h-2.5 text-amber-600" /> {targetBelt}
              </span>
            )}
            {targetPartner && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-800 border border-purple-200">
                <Building2 className="w-2.5 h-2.5 text-purple-600" /> {targetPartner}
              </span>
            )}
          </div>

          <span className="text-slate-400 hidden sm:inline">
            {filteredRecipients.length} families &bull; {totalEmailAddresses} emails
          </span>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search by parent name, student name, program, or any email address..."
          className="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-800 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1865F2]/20 focus:border-[#1865F2] transition-all"
        />
        {searchTerm && (
          <button
            onClick={() => setSearchTerm("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Recipient Table */}
      {loadingState ? (
        <div className="overflow-x-auto border border-slate-200 rounded-xl bg-white shadow-2xs">
          <table className="w-full text-left border-collapse table-fixed min-w-[920px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <th className="py-3 px-4 w-[24%] min-w-[200px]">Parent & Student(s)</th>
                <th className="py-3 px-4 w-[20%] min-w-[170px]">Primary Email</th>
                <th className="py-3 px-4 w-[18%] min-w-[160px]">Secondary Email</th>
                <th className="py-3 px-4 w-[15%] min-w-[140px]">Work Email 1</th>
                <th className="py-3 px-4 w-[13%] min-w-[130px]">Work Email 2</th>
                <th className="py-3 px-4 w-[10%] min-w-[100px] text-center whitespace-nowrap">Dispatch Emails</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {[1, 2, 3, 4, 5, 6].map((idx) => (
                <tr key={idx} className="animate-pulse">
                  <td className="py-3.5 px-4 space-y-2">
                    <div
                      className="h-4 bg-slate-200 rounded-md"
                      style={{ width: `${idx % 2 === 0 ? "75%" : "60%"}` }}
                    />
                    <div className="h-3 w-28 bg-slate-100 rounded-md" />
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="h-6 w-36 bg-slate-200 rounded-md" />
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="h-6 w-32 bg-slate-100 rounded-md" />
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="h-6 w-28 bg-slate-100 rounded-md" />
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="h-6 w-24 bg-slate-100 rounded-md" />
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <div className="h-6 w-16 bg-blue-100 rounded-full mx-auto" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : filteredRecipients.length === 0 ? (
        <div className="py-16 text-center border-2 border-dashed border-slate-200 rounded-xl bg-slate-50/50">
          <Mail className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-bold text-slate-700">No Target Parent Emails Found</p>
          <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1">
            {searchTerm
              ? "No recipient matched your search criteria."
              : hasActiveFilters
              ? "No active students match this specific audience filter at this campus."
              : "No active parents enrolled at this campus."}
          </p>
          {hasActiveFilters && (
            <button
              onClick={handleResetFilters}
              className="mt-3 px-3 py-1.5 text-xs font-bold text-[#1865F2] hover:underline cursor-pointer"
            >
              Reset to All Parents
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left border-collapse table-fixed min-w-[920px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4 w-[24%] min-w-[200px]">Parent & Student(s)</th>
                <th className="py-3 px-4 w-[20%] min-w-[170px]">Primary Email</th>
                <th className="py-3 px-4 w-[18%] min-w-[160px]">Secondary Email</th>
                <th className="py-3 px-4 w-[15%] min-w-[140px]">Work Email 1</th>
                <th className="py-3 px-4 w-[13%] min-w-[130px]">Work Email 2</th>
                <th className="py-3 px-4 w-[10%] min-w-[100px] text-center whitespace-nowrap">Dispatch Emails</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredRecipients.map((r) => (
                <tr key={r.parent_id} className="hover:bg-slate-50/60 transition-all">
                  {/* Parent & Student & Program Badges */}
                  <td className="py-3.5 px-4 font-semibold text-slate-800 overflow-hidden">
                    <p className="font-bold text-slate-900 truncate" title={r.parent_name}>
                      {r.parent_name}
                    </p>

                    {r.students && r.students.length > 0 && (
                      <div className="flex items-center gap-1 text-[11px] text-slate-500 mt-0.5 min-w-0">
                        <GraduationCap className="w-3 h-3 text-[#1865F2] shrink-0" />
                        <span className="truncate" title={r.students.join(", ")}>
                          {r.students.join(", ")}
                        </span>
                      </div>
                    )}

                    {/* Program Badges (Camp, Belt, Partnership) */}
                    {r.programs && r.programs.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1 mt-1.5">
                        {r.programs.map((prog) => {
                          const pLower = prog.toLowerCase();
                          if (pLower === "camp") {
                            return (
                              <span
                                key={prog}
                                className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[9.5px] font-extrabold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200"
                                title="Attended / Enrolled in Camps"
                              >
                                <Tent className="w-2.5 h-2.5" />
                                Camp
                              </span>
                            );
                          }
                          if (pLower === "belt") {
                            return (
                              <span
                                key={prog}
                                className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[9.5px] font-extrabold uppercase tracking-wider bg-amber-50 text-amber-800 border border-amber-200"
                                title="Enrolled in Belt Program"
                              >
                                <Award className="w-2.5 h-2.5" />
                                Belt
                              </span>
                            );
                          }
                          if (pLower === "partnership") {
                            return (
                              <span
                                key={prog}
                                className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[9.5px] font-extrabold uppercase tracking-wider bg-purple-50 text-purple-700 border border-purple-200"
                                title="Enrolled through Partner School"
                              >
                                <Building2 className="w-2.5 h-2.5" />
                                Partner
                              </span>
                            );
                          }
                          return (
                            <span
                              key={prog}
                              className="inline-flex items-center px-1.5 py-0.2 rounded text-[9.5px] font-extrabold uppercase tracking-wider bg-slate-100 text-slate-700 border border-slate-200"
                            >
                              {prog}
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </td>

                  {/* Primary Email */}
                  <td className="py-3.5 px-4 overflow-hidden">
                    {r.parent_email ? (
                      <span
                        className="font-medium text-slate-700 bg-slate-100 px-2.5 py-1 rounded-md inline-block max-w-full truncate align-middle font-mono text-[11px]"
                        title={r.parent_email}
                      >
                        {r.parent_email}
                      </span>
                    ) : (
                      <span className="text-slate-300 font-mono">—</span>
                    )}
                  </td>

                  {/* Secondary Email */}
                  <td className="py-3.5 px-4 overflow-hidden">
                    {r.parent_email_2 ? (
                      <span
                        className="font-medium text-slate-700 bg-slate-100 px-2.5 py-1 rounded-md inline-block max-w-full truncate align-middle font-mono text-[11px]"
                        title={r.parent_email_2}
                      >
                        {r.parent_email_2}
                      </span>
                    ) : (
                      <span className="text-slate-300 font-mono">—</span>
                    )}
                  </td>

                  {/* Work Email 1 */}
                  <td className="py-3.5 px-4 overflow-hidden">
                    {r.parent_work_email ? (
                      <span
                        className="font-medium text-slate-700 bg-slate-100 px-2.5 py-1 rounded-md inline-block max-w-full truncate align-middle font-mono text-[11px]"
                        title={r.parent_work_email}
                      >
                        {r.parent_work_email}
                      </span>
                    ) : (
                      <span className="text-slate-300 font-mono">—</span>
                    )}
                  </td>

                  {/* Work Email 2 */}
                  <td className="py-3.5 px-4 overflow-hidden">
                    {r.parent_work_email_2 ? (
                      <span
                        className="font-medium text-slate-700 bg-slate-100 px-2.5 py-1 rounded-md inline-block max-w-full truncate align-middle font-mono text-[11px]"
                        title={r.parent_work_email_2}
                      >
                        {r.parent_work_email_2}
                      </span>
                    ) : (
                      <span className="text-slate-300 font-mono">—</span>
                    )}
                  </td>

                  {/* Total Emails Count Badge */}
                  <td className="py-3.5 px-4 text-center whitespace-nowrap">
                    <span className="inline-flex items-center gap-1 font-bold text-xs px-2.5 py-1 rounded-full bg-blue-50 text-[#1865F2] whitespace-nowrap">
                      <CheckCircle className="w-3 h-3 text-emerald-500" />
                      {r.total_emails_count} {r.total_emails_count === 1 ? "Email" : "Emails"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
