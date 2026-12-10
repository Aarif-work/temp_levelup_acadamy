import { useState, useRef, useEffect } from "react";
import {
  Upload, Send, X, FileText, Sparkles, Eye, Mail, Code,
  Image as ImageIcon, AlignLeft, AlignCenter, AlignRight, Type, MoveUp,
  MoveDown, Trash2, Link, Layers, LayoutTemplate, Save, Bookmark,
  Loader2, CheckCircle, Check, Copy, ChevronDown, ChevronUp, Smartphone, Monitor,
  Columns, Maximize2, Sliders, RefreshCw, ArrowLeftRight, Award, Users, Download,
  ClipboardPaste, Folder, GripVertical, Plus, Minus, CloudDownload,
  Bold, Italic, Underline, List, RemoveFormatting
} from "lucide-react";
import api from "@shared/services/api";
import { marketingService } from "../services/marketingApi";
import { Modal } from "../../../components/ui/Modal";
import ImagePickerModal from "./ImagePickerModal";

const hasHtmlTags = (str) => /<[a-zA-Z][^>]*>/.test(str || "");

const stripHtmlToText = (htmlStr) => {
  if (!htmlStr) return "";
  return htmlStr
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(div|p|li)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .trim();
};

const formatPlainTextPreviewHtml = (str) => {
  if (!str) return "";
  let safe = str
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, "")
    .replace(/\son\w+\s*=\s*(['"]).*?\1/gi, "");
  if (!hasHtmlTags(safe)) {
    return safe
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\r?\n/g, "<br />");
  }
  if (!/<(br|p|div|li)\b/i.test(safe)) {
    safe = safe.replace(/\r?\n/g, "<br />");
  }
  return safe;
};

function PlainTextRichEditor({ value, onChange, placeholder }) {
  const editorRef = useRef(null);
  const isInternalChangeRef = useRef(false);
  const [activeFormats, setActiveFormats] = useState({
    bold: false,
    italic: false,
    underline: false,
    unorderedList: false,
  });

  // Sync external updates (e.g. form reset after submit) without breaking cursor position
  useEffect(() => {
    if (isInternalChangeRef.current) {
      isInternalChangeRef.current = false;
      return;
    }
    if (editorRef.current) {
      const htmlVal = formatPlainTextPreviewHtml(value || "");
      if (editorRef.current.innerHTML !== htmlVal) {
        editorRef.current.innerHTML = htmlVal;
      }
    }
  }, [value]);

  const updateActiveFormats = () => {
    try {
      setActiveFormats({
        bold: document.queryCommandState("bold"),
        italic: document.queryCommandState("italic"),
        underline: document.queryCommandState("underline"),
        unorderedList: document.queryCommandState("insertUnorderedList"),
      });
    } catch {
      // Ignore outside focus
    }
  };

  useEffect(() => {
    const handleSelectionChange = () => {
      if (editorRef.current && document.activeElement === editorRef.current) {
        updateActiveFormats();
      }
    };
    document.addEventListener("selectionchange", handleSelectionChange);
    return () => document.removeEventListener("selectionchange", handleSelectionChange);
  }, []);

  const syncValueFromDom = () => {
    if (!editorRef.current) return;
    isInternalChangeRef.current = true;
    const rawHtml = editorRef.current.innerHTML;
    if (!stripHtmlToText(rawHtml)) {
      onChange("");
    } else {
      onChange(rawHtml);
    }
  };

  const applyFormat = (command, cmdVal = null) => {
    if (!editorRef.current) return;
    editorRef.current.focus();
    try {
      if (command === "foreColor") {
        document.execCommand("styleWithCSS", false, true);
      }
      document.execCommand(command, false, cmdVal);
    } catch {
      // Ignore unsupported command errors
    }
    syncValueFromDom();
    updateActiveFormats();
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const plain = e.clipboardData?.getData("text/plain") || "";
    document.execCommand("insertText", false, plain);
    syncValueFromDom();
  };

  const isEmpty = !stripHtmlToText(value);

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-[#1865F2]/20 focus-within:border-[#1865F2] transition-all">
      {/* Formatting Toolbar */}
      <div className="flex flex-wrap items-center gap-1 px-2.5 py-2 bg-slate-50 border-b border-slate-200/80">
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            applyFormat("bold");
          }}
          title="Bold selected text (Ctrl/Cmd + B)"
          className={`p-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
            activeFormats.bold
              ? "bg-[#1865F2] text-white shadow-2xs"
              : "text-slate-700 hover:bg-slate-200/70"
          }`}
        >
          <Bold className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Bold</span>
        </button>

        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            applyFormat("italic");
          }}
          title="Italic selected text (Ctrl/Cmd + I)"
          className={`p-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
            activeFormats.italic
              ? "bg-[#1865F2] text-white shadow-2xs"
              : "text-slate-700 hover:bg-slate-200/70"
          }`}
        >
          <Italic className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            applyFormat("underline");
          }}
          title="Underline selected text (Ctrl/Cmd + U)"
          className={`p-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
            activeFormats.underline
              ? "bg-[#1865F2] text-white shadow-2xs"
              : "text-slate-700 hover:bg-slate-200/70"
          }`}
        >
          <Underline className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            applyFormat("insertUnorderedList");
          }}
          title="Bullet List"
          className={`p-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
            activeFormats.unorderedList
              ? "bg-[#1865F2] text-white shadow-2xs"
              : "text-slate-700 hover:bg-slate-200/70"
          }`}
        >
          <List className="w-3.5 h-3.5" />
        </button>

        <div className="h-4 w-px bg-slate-200 mx-1" />

        {/* Quick Text Colors */}
        <div className="flex items-center gap-1 px-1" title="Text color for selected text">
          {[
            { color: "#334155", label: "Default Dark" },
            { color: "#1865F2", label: "LevelUp Academy Blue" },
            { color: "#dc2626", label: "Highlight Red" },
            { color: "#059669", label: "Success Green" },
          ].map((c) => (
            <button
              key={c.color}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                applyFormat("foreColor", c.color);
              }}
              title={c.label}
              className="w-4 h-4 rounded-full border border-slate-300 hover:scale-110 transition-transform cursor-pointer"
              style={{ backgroundColor: c.color }}
            />
          ))}
        </div>

        <div className="h-4 w-px bg-slate-200 mx-1" />

        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            applyFormat("removeFormat");
          }}
          title="Clear formatting from selected text"
          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 transition-all cursor-pointer"
        >
          <RemoveFormatting className="w-3.5 h-3.5" />
        </button>

        <span className="ml-auto text-[10px] font-medium text-slate-400 hidden md:inline">
          Select words to bold / style
        </span>
      </div>

      {/* Editable Rich Area */}
      <div className="relative">
        {isEmpty && (
          <div className="absolute inset-0 px-4 py-3 text-sm text-slate-400 pointer-events-none select-none whitespace-pre-line">
            {placeholder}
          </div>
        )}
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          onInput={() => {
            syncValueFromDom();
            updateActiveFormats();
          }}
          onKeyUp={updateActiveFormats}
          onMouseUp={updateActiveFormats}
          onPaste={handlePaste}
          className="min-h-[200px] max-h-[420px] overflow-y-auto px-4 py-3 text-sm font-normal text-slate-800 leading-relaxed focus:outline-none [&_b]:font-bold [&_strong]:font-bold [&_i]:italic [&_em]:italic [&_u]:underline [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5"
        />
      </div>
    </div>
  );
}

const BELT_LEVELS = [
  { name: "Junior", color: "#0ea5e9" },
  { name: "White", color: "#cbd5e1" },
  { name: "Yellow", color: "#eab308" },
  { name: "Orange", color: "#f97316" },
  { name: "Green", color: "#22c55e" },
  { name: "Blue", color: "#3b82f6" },
  { name: "Purple", color: "#9333ea" },
  { name: "Red", color: "#ef4444" },
  { name: "Black", color: "#0f172a" },
];

export default function BroadcastForm({
  campuses = [],
  activeCampusId = null,
  activeCampus = null,
  initialTrack = "all",
  initialBeltId = null,
  initialBeltName = "",
  onSubmit,
  isSubmitting,
}) {
  const [mode, setMode] = useState("builder"); // 'builder', 'simple', or 'html'
  const [subject, setSubject] = useState("");
  const [bodyText, setBodyText] = useState("");
  const [campusId, setCampusId] = useState(activeCampusId || "");
  const [ctaUrl, setCtaUrl] = useState("");
  const [posterFile, setPosterFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [formError, setFormError] = useState("");
  const [showEmailPreview, setShowEmailPreview] = useState(false);
  const [emailBgColor, setEmailBgColor] = useState("#f1f5f9");
  const [testEmail, setTestEmail] = useState("");
  const [isSendingTest, setIsSendingTest] = useState(false);
  const [testStatusMsg, setTestStatusMsg] = useState("");
  const [activeTemplateId, setActiveTemplateId] = useState("");
  const [templates, setTemplates] = useState([]);
  const [isLoadingTemplates, setIsLoadingTemplates] = useState(false);



  // Browser cache auto-save draft state
  const DRAFT_STORAGE_KEY = "levelUp_marketing_html_draft";
  const [hasUnsavedDraft, setHasUnsavedDraft] = useState(() => {
    try {
      const cached = localStorage.getItem("levelUp_marketing_html_draft");
      if (cached) {
        const parsed = JSON.parse(cached);
        return Boolean(parsed?.rawHtml && parsed.rawHtml.trim());
      }
    } catch {
      return false;
    }
    return false;
  });
  const [draftTimestamp, setDraftTimestamp] = useState(() => {
    try {
      const cached = localStorage.getItem("levelUp_marketing_html_draft");
      if (cached) {
        const parsed = JSON.parse(cached);
        return parsed?.timestamp || null;
      }
    } catch {
      return null;
    }
    return null;
  });
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [saveTemplateName, setSaveTemplateName] = useState("");
  const [saveActionType, setSaveActionType] = useState("update"); // "update" | "new"
  const [isSavingTemplate, setIsSavingTemplate] = useState(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState("");
  const [deleteConfirmTemplate, setDeleteConfirmTemplate] = useState(null);
  const [isDeletingTemplate, setIsDeletingTemplate] = useState(false);
  const isInitialMount = useRef(true);
  const loadedTemplateBaselineRef = useRef({ templateId: "", rawHtml: "", subject: "", ctaUrl: "" });
  const isPresetLoadingRef = useRef(false);

  // Audience Targeting State
  const [audienceType, setAudienceType] = useState(
    initialTrack === "belt" || initialBeltId ? "belt_all" : "all"
  );
  const [targetBelt, setTargetBelt] = useState(initialBeltName || "White");
  const [customEmails, setCustomEmails] = useState("");
  const [recipientCount, setRecipientCount] = useState(null);
  const [isLoadingCount, setIsLoadingCount] = useState(false);

  // Split-screen live preview & device state
  const [viewMode, setViewMode] = useState("split"); // "split" | "editor" | "preview"
  const [previewDevice, setPreviewDevice] = useState("desktop"); // 'desktop' | 'mobile'
  const [previewRefreshKey, setPreviewRefreshKey] = useState(0);
  const [isRefreshingPreview, setIsRefreshingPreview] = useState(false);
  const [previewSimulatedData, setPreviewSimulatedData] = useState(false);
  const [isDownloadingImage, setIsDownloadingImage] = useState(false);

  // Dynamic resizable split pane state (25% to 80%)
  const [splitPercent, setSplitPercent] = useState(() => {
    try {
      const saved = localStorage.getItem("levelUp_broadcast_split_ratio");
      if (saved) {
        const parsed = Number(saved);
        if (parsed >= 25 && parsed <= 80) return parsed;
      }
    } catch (e) {
      void e;
    }
    return 55; // Default: 55% editor, 45% preview
  });
  const [isDraggingSplit, setIsDraggingSplit] = useState(false);
  const splitContainerRef = useRef(null);


  const handleSplitMouseDown = (e) => {
    e.preventDefault();
    setIsDraggingSplit(true);
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";

    const onMouseMove = (moveEvent) => {
      if (!splitContainerRef.current) return;
      const rect = splitContainerRef.current.getBoundingClientRect();
      const clientX = moveEvent.touches ? moveEvent.touches[0].clientX : moveEvent.clientX;
      const newPercent = ((clientX - rect.left) / rect.width) * 100;
      const clamped = Math.round(Math.min(Math.max(newPercent, 25), 80));
      setSplitPercent(clamped);
      try {
        localStorage.setItem("levelUp_broadcast_split_ratio", String(clamped));
      } catch (err) {
        void err;
      }
    };

    const onMouseUp = () => {
      setIsDraggingSplit(false);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
      window.removeEventListener("touchmove", onMouseMove);
      window.removeEventListener("touchend", onMouseUp);
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    window.addEventListener("touchmove", onMouseMove);
    window.addEventListener("touchend", onMouseUp);
  };



  const handleDownloadPreviewImage = async () => {
    try {
      setIsDownloadingImage(true);

      const resolvedCampName = getResolvedCampusName();
      let htmlToRender = "";

      if (mode === "html") {
        htmlToRender = ensureResponsivePartnershipHtml(rawHtml || "");
      } else {
        const previewBox = document.getElementById("marketing-email-preview-container") || document.querySelector(".marketing-preview-root");
        htmlToRender = previewBox ? previewBox.outerHTML : (rawHtml || "");
      }

      // Always replace campus name
      if (htmlToRender) {
        let campusPhoneRaw = "4253614125";
        let campusPhoneFormatted = "(425) 361-4125";
        let campusEmail = "lynnwood@levelUpschool.com";
        let campusDisplayName = "Lynnwood & Bothell Campuses";
        if (resolvedCampName.toLowerCase().includes("sammamish")) {
            campusPhoneRaw = "4252562131";
            campusPhoneFormatted = "(425) 256-2131";
            campusEmail = "sammamish@levelUpschool.com";
            campusDisplayName = "Sammamish Campus";
        }
        
        htmlToRender = htmlToRender
          .replace(/\{\{campus_name\}\}/g, resolvedCampName)
          .replace(/\{campus_name\}/g, resolvedCampName)
          .replace(/\{\{campus_phone_raw\}\}/g, campusPhoneRaw)
          .replace(/\{\{campus_phone_formatted\}\}/g, campusPhoneFormatted)
          .replace(/\{\{campus_email\}\}/g, campusEmail)
          .replace(/\{\{campus_display_name\}\}/g, campusDisplayName);
      } else {
          // If we are in html mode, just use rawHtml directly without campus replacement
          // Actually, we already set htmlToRender at the top of the function. Wait, let me rewrite this to be clean.
      }

      if (previewSimulatedData && htmlToRender) {
        htmlToRender = htmlToRender
          .replace(/\{\{parent_name\}\}/g, "Alex Johnson")
          .replace(/\{\{student_name\}\}/g, "Aarav");
      }

      // Backend will handle generating the image directly from HTML
      const blob = await marketingService.downloadPreviewImage(htmlToRender);

      const url = window.URL.createObjectURL(new Blob([blob], { type: "image/png" }));
      const link = document.createElement("a");
      link.download = `levelUp_email_preview_${new Date().toISOString().slice(0, 10)}.png`;
      link.href = url;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Failed to download preview image from backend:", err);
      alert("Could not generate preview image from backend. Please check console for details.");
    } finally {
      setIsDownloadingImage(false);
    }
  };

  const handleRefreshPreview = async () => {
    setIsRefreshingPreview(true);
    try {
      if (mode === "html" && activeTemplateId) {
        const found = displayedTemplates.find((p) => p.template_id === activeTemplateId || p.archetype_key === activeTemplateId);
        if (found) {
          await loadPreset(found);
        } else {
          const tpl = await marketingService.getTemplate(activeTemplateId);
          if (tpl && (tpl.html_layout || tpl.html)) {
            const content = tpl.html_layout || tpl.html;
            setRawHtml(
              (activeTemplateId.includes("partnership"))
                ? ensureResponsivePartnershipHtml(content)
                : content
            );
          }
        }
      }
    } catch (err) {
      console.warn("Failed to re-fetch template on refresh:", err);
    } finally {
      setPreviewRefreshKey((prev) => prev + 1);
      setTimeout(() => {
        setIsRefreshingPreview(false);
      }, 400);
    }
  };

  // Collapsed block state for streamlined editing
  const [collapsedBlocks, setCollapsedBlocks] = useState({});

  // Custom HTML & Asset Upload state
  const [rawHtml, setRawHtml] = useState("");
  const [isMappingAssets, setIsMappingAssets] = useState(false);
  const [isFullHeightHtml, setIsFullHeightHtml] = useState(true);
  const [isConvertingRemoteImages, setIsConvertingRemoteImages] = useState(false);
  const [convertingSingleUrl, setConvertingSingleUrl] = useState(null);
  const [convertSuccessMsg, setConvertSuccessMsg] = useState("");
  const [urlUploadInput, setUrlUploadInput] = useState("");
  const [isUploadingFromUrl, setIsUploadingFromUrl] = useState(false);

  // Custom Blocks State for Multi-Block Builder
  const [blocks, setBlocks] = useState([]);

  // Live Targeted Recipient Count Fetcher
  useEffect(() => {
    if (audienceType === "custom_list") return;

    let isMounted = true;
    const fetchCount = async () => {
      setIsLoadingCount(true);
      try {
        const res = await marketingService.getRecipients(
          activeCampusId || campusId,
          audienceType,
          audienceType === "belt_level" ? targetBelt : null
        );
        if (isMounted) setRecipientCount(Array.isArray(res) ? res.length : 0);
      } catch {
        if (isMounted) setRecipientCount(null);
      } finally {
        if (isMounted) setIsLoadingCount(false);
      }
    };
    fetchCount();
    return () => {
      isMounted = false;
    };
  }, [activeCampusId, campusId, audienceType, targetBelt]);

  const customEmailCount = audienceType === "custom_list"
    ? Array.from(new Set(
        customEmails
          .split(/[\r\n,;\s]+/)
          .map((e) => e.trim().toLowerCase())
          .filter((e) => e && e.includes("@"))
      )).length
    : 0;

  const effectiveRecipientCount = audienceType === "custom_list"
    ? customEmailCount
    : recipientCount;

  // Fetch dynamic marketing templates from server scoped to current campus or global
  useEffect(() => {
    let isMounted = true;
    const fetchTemplates = async () => {
      try {
        setIsLoadingTemplates(true);
        const data = await marketingService.getTemplates({
          campus_id: activeCampusId || campusId || undefined,
        });
        if (isMounted && Array.isArray(data)) {
          setTemplates(data);

          // If a draft is cached in localStorage, check if its HTML is identical to an existing server template
          try {
            const cached = localStorage.getItem(DRAFT_STORAGE_KEY);
            if (cached) {
              const parsed = JSON.parse(cached);
              const cachedHtml = (parsed?.rawHtml || "").trim();
              const matchingTpl = data.find(
                (t) => (t.html_layout || "").trim() === cachedHtml
              );
              if (matchingTpl) {
                localStorage.removeItem(DRAFT_STORAGE_KEY);
                setHasUnsavedDraft(false);
                setDraftTimestamp(null);
              }
            }
          } catch (e) {
            void e;
          }
        }
      } catch (err) {
        console.warn("Failed to load templates from server:", err);
      } finally {
        if (isMounted) setIsLoadingTemplates(false);
      }
    };
    fetchTemplates();
    return () => {
      isMounted = false;
    };
  }, [activeCampusId, campusId]);

  // Debounced auto-save draft into browser cache whenever editing in HTML mode
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }

    if (isPresetLoadingRef.current) {
      return;
    }

    // If an existing template is active, check if user actually made changes compared to the loaded template
    if (activeTemplateId && activeTemplateId !== "__browser_draft__") {
      const baseline = loadedTemplateBaselineRef.current;
      if (baseline.templateId === activeTemplateId) {
        const isHtmlSame = (rawHtml || "").trim() === (baseline.rawHtml || "").trim();
        const isSubjectSame = (subject || "").trim() === (baseline.subject || "").trim();
        const isCtaSame = (ctaUrl || "").trim() === (baseline.ctaUrl || "").trim();

        if (isHtmlSame && isSubjectSame && isCtaSame) {
          // Content matches the loaded template from server perfectly!
          if (hasUnsavedDraft) {
            const clearTimer = setTimeout(() => {
              try {
                localStorage.removeItem(DRAFT_STORAGE_KEY);
              } catch (e) {
                void e;
              }
              setHasUnsavedDraft(false);
              setDraftTimestamp(null);
            }, 0);
            return () => clearTimeout(clearTimer);
          }
          return;
        }
      }
    }

    if (mode === "html" && rawHtml && rawHtml.trim()) {
      const timer = setTimeout(() => {
        try {
          const draftObj = {
            rawHtml,
            subject,
            ctaUrl,
            timestamp: Date.now(),
            templateId: activeTemplateId || "",
          };
          localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draftObj));
          setHasUnsavedDraft(true);
          setDraftTimestamp(draftObj.timestamp);
        } catch (e) {
          console.warn("Failed to cache draft in localStorage:", e);
        }
      }, 600);
      return () => clearTimeout(timer);
    }
  }, [rawHtml, subject, ctaUrl, mode, activeTemplateId, hasUnsavedDraft]);

  // Restore unsaved draft from browser cache
  const handleRestoreDraft = () => {
    try {
      const cached = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed.rawHtml) setRawHtml(parsed.rawHtml);
        if (parsed.subject) setSubject(parsed.subject);
        if (parsed.ctaUrl) setCtaUrl(parsed.ctaUrl);
        setMode("html");
        setActiveTemplateId("__browser_draft__");
        setSaveSuccessMsg("Restored unsaved draft from browser cache!");
        setTimeout(() => setSaveSuccessMsg(""), 4000);
      }
    } catch (e) {
      console.error("Failed to restore draft:", e);
    }
  };

  // Discard draft from browser cache
  const handleDiscardDraft = () => {
    try {
      localStorage.removeItem(DRAFT_STORAGE_KEY);
      setHasUnsavedDraft(false);
      setDraftTimestamp(null);
      if (activeTemplateId === "__browser_draft__") {
        setActiveTemplateId("");
      }
    } catch (e) {
      console.error("Failed to discard draft:", e);
    }
  };

  // Update existing template preset in backend database
  const handleUpdateExistingTemplate = async (templateIdToUpdate) => {
    const targetId = templateIdToUpdate || activeTemplateId;
    if (!targetId || targetId === "__browser_draft__") return;
    if (!rawHtml || !rawHtml.trim()) {
      setFormError("Cannot save empty HTML as template.");
      return;
    }

    try {
      setIsSavingTemplate(true);
      setFormError("");
      const currentTpl = templates.find((t) => t.template_id === targetId || t.archetype_key === targetId);
      const payload = {
        template_name: (saveTemplateName && saveTemplateName.trim()) || currentTpl?.template_name || subject,
        default_subject: subject || currentTpl?.default_subject || "Exciting news from LevelUp Academy!",
        default_cta_url: ctaUrl || currentTpl?.default_cta_url || "",
        html_layout: rawHtml,
      };

      const updated = await marketingService.updateTemplate(targetId, payload);
      if (updated) {
        setTemplates((prev) =>
          prev.map((t) =>
            t.template_id === targetId || t.archetype_key === targetId
              ? { ...t, ...updated }
              : t
          )
        );
        setIsSaveModalOpen(false);

        // Update loaded template baseline
        loadedTemplateBaselineRef.current = {
          templateId: targetId,
          rawHtml: (rawHtml || "").trim(),
          subject: (subject || "").trim(),
          ctaUrl: (ctaUrl || "").trim(),
        };

        // Clear draft from localStorage since it's saved in server database
        localStorage.removeItem(DRAFT_STORAGE_KEY);
        setHasUnsavedDraft(false);
        setDraftTimestamp(null);

        setSaveSuccessMsg(`Template "${updated.template_name || currentTpl?.template_name}" updated in database successfully!`);
        setTimeout(() => setSaveSuccessMsg(""), 5000);
      }
    } catch (err) {
      console.error("Failed to update template:", err);
      setFormError(err.response?.data?.detail || "Failed to update template in database.");
    } finally {
      setIsSavingTemplate(false);
    }
  };

  const handleDeleteTemplate = (template) => {
    if (!template) return;
    setDeleteConfirmTemplate(template);
  };

  const handleConfirmDeleteTemplate = async () => {
    if (!deleteConfirmTemplate) return;
    const targetId = deleteConfirmTemplate.template_id || deleteConfirmTemplate.id;
    try {
      setIsDeletingTemplate(true);
      await marketingService.deleteTemplate(targetId);
      setTemplates((prev) =>
        prev.filter((t) => t.template_id !== targetId && t.archetype_key !== targetId)
      );
      if (activeTemplateId === targetId || activeTemplateId === deleteConfirmTemplate.archetype_key) {
        setActiveTemplateId("");
        setRawHtml("");
      }
      setSaveSuccessMsg(`Template "${deleteConfirmTemplate.template_name}" was deleted successfully.`);
      setTimeout(() => setSaveSuccessMsg(""), 5000);
      setDeleteConfirmTemplate(null);
    } catch (err) {
      console.error("Failed to delete template:", err);
      setFormError(err.response?.data?.detail || "Failed to delete template from database.");
    } finally {
      setIsDeletingTemplate(false);
    }
  };

  // Save current HTML as a new reusable template preset or update existing in backend database
  const handleSaveAsTemplate = async (e) => {
    if (e) e.preventDefault();
    if (saveActionType === "update" && activeTemplateId && activeTemplateId !== "__browser_draft__") {
      await handleUpdateExistingTemplate(activeTemplateId);
      return;
    }
    if (!saveTemplateName.trim()) {
      setFormError("Template name is required.");
      return;
    }
    if (!rawHtml || !rawHtml.trim()) {
      setFormError("Cannot save empty HTML as template.");
      return;
    }

    try {
      setIsSavingTemplate(true);
      setFormError("");
      const payload = {
        template_name: saveTemplateName.trim(),
        default_subject: subject || "Exciting news from LevelUp Academy!",
        default_cta_url: ctaUrl || "",
        html_layout: rawHtml,
        category: "general",
        campus_id: activeCampusId || campusId || null,
        archetype_key: "custom_html",
        description: `Custom HTML template saved from editor on ${new Date().toLocaleDateString()}`
      };

      const created = await marketingService.createTemplate(payload);
      if (created) {
        setTemplates((prev) => [created, ...prev.filter((t) => t.template_id !== created.template_id)]);
        setActiveTemplateId(created.template_id);
        setIsSaveModalOpen(false);
        setSaveTemplateName("");

        // Update loaded template baseline
        loadedTemplateBaselineRef.current = {
          templateId: created.template_id,
          rawHtml: (rawHtml || "").trim(),
          subject: (subject || "").trim(),
          ctaUrl: (ctaUrl || "").trim(),
        };

        // Clear draft from localStorage since it's saved in server database
        localStorage.removeItem(DRAFT_STORAGE_KEY);
        setHasUnsavedDraft(false);
        setDraftTimestamp(null);

        setSaveSuccessMsg(`Template "${created.template_name}" saved to database successfully!`);
        setTimeout(() => setSaveSuccessMsg(""), 5000);
      }
    } catch (err) {
      console.error("Failed to save template:", err);
      setFormError(err.response?.data?.detail || "Failed to save template to server.");
    } finally {
      setIsSavingTemplate(false);
    }
  };

  // Universal dynamic template loader from backend
  const loadPreset = async (preset) => {
    if (!preset) return;

    if (preset.template_id === "__browser_draft__" || preset.id === "__browser_draft__") {
      handleRestoreDraft();
      return;
    }

    const targetId = preset.template_id || preset.id;
    setActiveTemplateId(targetId);

    // When loading an official template preset from the database:
    // Clear any previous unsaved draft so it doesn't show "Unsaved Browser Draft"
    try {
      localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch (e) {
      void e;
    }
    setHasUnsavedDraft(false);
    setDraftTimestamp(null);

    const sub = preset.default_subject || preset.subject || "";
    if (sub) setSubject(sub);

    const cta = preset.default_cta_url || preset.ctaUrl || "";
    if (cta) setCtaUrl(cta);

    if (preset.audience_type) setAudienceType(preset.audience_type);
    else if (preset.audienceType) setAudienceType(preset.audienceType);

    // If template already has html_layout stored
    if (preset.html_layout) {
      isPresetLoadingRef.current = true;
      loadedTemplateBaselineRef.current = {
        templateId: targetId,
        rawHtml: (preset.html_layout || "").trim(),
        subject: sub.trim(),
        ctaUrl: cta.trim(),
      };
      setRawHtml(preset.html_layout);
      setMode("html");
      setTimeout(() => {
        isPresetLoadingRef.current = false;
      }, 50);
      return;
    }

    // If template has blocks JSON
    if (preset.blocks) {
      setBlocks(JSON.parse(JSON.stringify(preset.blocks)));
      setMode("builder");
      return;
    }

    // Call dynamic backend preview endpoint to render with campus metadata
    try {
      isPresetLoadingRef.current = true;
      const previewRes = await marketingService.previewTemplate({
        template_id: preset.template_id,
        archetype_key: preset.archetype_key,
        campus_id: activeCampusId || campusId || undefined,
        subject: preset.default_subject || subject,
        cta_url: preset.default_cta_url || ctaUrl,
      });

      if (previewRes && previewRes.html) {
        loadedTemplateBaselineRef.current = {
          templateId: targetId,
          rawHtml: (previewRes.html || "").trim(),
          subject: (previewRes.subject || sub || "").trim(),
          ctaUrl: (previewRes.cta_url || cta || "").trim(),
        };
        setRawHtml(previewRes.html);
        if (previewRes.subject) setSubject(previewRes.subject);
        if (previewRes.cta_url) setCtaUrl(previewRes.cta_url);
        setMode("html");
        setTimeout(() => {
          isPresetLoadingRef.current = false;
        }, 50);
        return;
      }
    } catch (err) {
      console.warn("Failed to render preview for template:", err);
    } finally {
      setTimeout(() => {
        isPresetLoadingRef.current = false;
      }, 50);
    }
  };

  const [uploadingBlockId, setUploadingBlockId] = useState(null);
  const fileInputRef = useRef(null);
  const blockFileInputRef = useRef(null);
  const htmlInputRef = useRef(null);
  const assetInputRef = useRef(null);
  const [activeUploadBlockId, setActiveUploadBlockId] = useState(null);

  const [isModeDropdownOpen, setIsModeDropdownOpen] = useState(false);
  const modeDropdownRef = useRef(null);

  const [isTemplateDropdownOpen, setIsTemplateDropdownOpen] = useState(false);
  const templateDropdownRef = useRef(null);

  const [isAudienceDropdownOpen, setIsAudienceDropdownOpen] = useState(false);
  const audienceDropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (modeDropdownRef.current && !modeDropdownRef.current.contains(event.target)) {
        setIsModeDropdownOpen(false);
      }
      if (templateDropdownRef.current && !templateDropdownRef.current.contains(event.target)) {
        setIsTemplateDropdownOpen(false);
      }
      if (audienceDropdownRef.current && !audienceDropdownRef.current.contains(event.target)) {
        setIsAudienceDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Block Builder Controls
  const addBlock = (type) => {
    const newId = `b_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`;
    if (type === "text") {
      setBlocks((prev) => [
        ...prev,
        {
          id: newId,
          type: "text",
          content: "",
          align: "center",
          size: "15px",
          color: "#334155",
          bold: false,
          italic: false,
          margin: "16px",
        },
      ]);
    } else if (type === "image") {
      setBlocks((prev) => [
        ...prev,
        {
          id: newId,
          type: "image",
          url: "",
          width: "100%",
          align: "center",
          caption: "",
          margin: "16px",
          linkUrl: "",
        },
      ]);
    } else if (type === "dual_image") {
      setBlocks((prev) => [
        ...prev,
        {
          id: newId,
          type: "dual_image",
          leftUrl: "",
          rightUrl: "",
          ratio: "50/50",
          gap: "16px",
          leftCaption: "",
          rightCaption: "",
          margin: "16px",
          leftLinkUrl: "",
          rightLinkUrl: "",
        },
      ]);
    } else if (type === "text_image") {
      setBlocks((prev) => [
        ...prev,
        {
          id: newId,
          type: "text_image",
          layout: "image_left", // "image_left" | "image_right"
          imageUrl: "",
          linkUrl: "",
          caption: "",
          content: "",
          size: "15px",
          color: "#334155",
          bgColor: "",
          align: "left",
          bold: false,
          italic: false,
          ratio: "50/50",
          verticalAlign: "middle", // "top", "middle", "bottom"
          gap: "16px",
          margin: "16px",
        },
      ]);
    } else if (type === "button") {
      setBlocks((prev) => [
        ...prev,
        {
          id: newId,
          type: "button",
          text: "",
          url: ctaUrl || "",
          align: "center",
          bg_color: "#1865F2",
          margin: "20px",
        },
      ]);
    } else if (type === "divider") {
      setBlocks((prev) => [...prev, { id: newId, type: "divider", margin: "20px" }]);
    }
  };

  const updateBlock = (id, field, value) => {
    setBlocks((prev) =>
      prev.map((b) => (b.id === id ? { ...b, [field]: value } : b))
    );
  };

  // Image Picker Modal State (Support choosing from already uploaded images or uploading new)
  const [imagePickerState, setImagePickerState] = useState({
    isOpen: false,
    targetType: "", // "html_img_tag" | "block_single" | "block_left" | "block_right" | "block_imgtext" | "poster_quick"
    targetId: "",
    targetLabel: "",
  });

  const replaceImageSrcInHtml = (targetSrc, newUrl) => {
    if (!rawHtml || !targetSrc || !newUrl) return;
    const escaped = targetSrc.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`src=["']${escaped}["']`, "g");
    setRawHtml((prev) => prev.replace(regex, `src="${newUrl}"`));
  };

  const handleImagePickerSelect = (selectedUrl, filename) => {
    if (!imagePickerState.targetType) return;

    if (imagePickerState.targetType === "html_img_tag") {
      const originalSrc = imagePickerState.targetId;
      if (originalSrc) {
        replaceImageSrcInHtml(originalSrc, selectedUrl);
      }
    } else if (imagePickerState.targetType === "block_single") {
      updateBlock(imagePickerState.targetId, "url", selectedUrl);
    } else if (imagePickerState.targetType === "block_left") {
      updateBlock(imagePickerState.targetId, "leftUrl", selectedUrl);
    } else if (imagePickerState.targetType === "block_right") {
      updateBlock(imagePickerState.targetId, "rightUrl", selectedUrl);
    } else if (imagePickerState.targetType === "block_imgtext") {
      updateBlock(imagePickerState.targetId, "imageUrl", selectedUrl);
    } else if (imagePickerState.targetType === "poster_quick") {
      setPreviewUrl(selectedUrl);
      setPosterFile({
        name: filename || "uploaded_poster.png",
        size: 0,
        type: "image/png",
        isRemote: true,
        url: selectedUrl,
      });
    }
  };

  // Parses all <img> tags from current template HTML
  const getDetectedHtmlImages = (html, currentMode) => {
    if (!html || currentMode !== "html") return [];
    const imgRegex = /<img\b([^>]*?)>/gi;
    const matches = [];
    let match;
    let count = 0;
    while ((match = imgRegex.exec(html)) !== null) {
      const attrs = match[1];
      const srcMatch = /src=["']([^"']+)["']/i.exec(attrs);
      const src = srcMatch ? srcMatch[1] : "";
      if (!src) continue;

      if ((attrs.includes('width="1"') && attrs.includes('height="1"')) || src.includes("/marketing/track/open")) {
        continue;
      }

      const altMatch = /alt=["']([^"']*)["']/i.exec(attrs);
      const alt = altMatch ? altMatch[1] : "";
      const filename = src.split("/").pop()?.split("?")[0] || `Image #${count + 1}`;

      matches.push({
        index: count,
        src,
        alt: alt || `Image #${count + 1}`,
        filename: decodeURIComponent(filename),
      });
      count++;
    }
    return matches;
  };
  const detectedHtmlImages = getDetectedHtmlImages(rawHtml, mode);

  const removeBlock = (id) => {
    setBlocks((prev) => prev.filter((b) => b.id !== id));
  };

  const duplicateBlock = (id) => {
    const blockToDup = blocks.find((b) => b.id === id);
    if (!blockToDup) return;
    const newId = `b_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`;
    const cloned = { ...blockToDup, id: newId };
    const index = blocks.findIndex((b) => b.id === id);
    const updated = [...blocks];
    updated.splice(index + 1, 0, cloned);
    setBlocks(updated);
  };

  const toggleCollapseBlock = (id) => {
    setCollapsedBlocks((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const moveBlock = (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= blocks.length) return;
    const updated = [...blocks];
    const temp = updated[index];
    updated[index] = updated[targetIndex];
    updated[targetIndex] = temp;
    setBlocks(updated);
  };

  // Helper: compress image file using HTML5 canvas only if file exceeds 15MB max limit
  const compressImageFile = (file) => {
    return new Promise((resolve) => {
      if (file.size <= 15 * 1024 * 1024) {
        resolve(file);
        return;
      }
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        const canvas = document.createElement("canvas");
        let width = img.width;
        let height = img.height;
        const maxDim = 2560;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              resolve(file);
              return;
            }
            const compressedFile = new File([blob], file.name.replace(/\.[^/.]+$/, ".jpg"), {
              type: "image/jpeg",
              lastModified: Date.now(),
            });
            resolve(compressedFile);
          },
          "image/jpeg",
          0.90
        );
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(file);
      };
      img.src = url;
    });
  };

  const handleBlockImageUpload = async (file, blockId) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      const msg = "Please select a valid image file.";
      setFormError(msg);
      alert(msg);
      return;
    }
    setFormError("");
    setUploadingBlockId(blockId);
    try {
      const processFile = await compressImageFile(file);
      const res = await marketingService.uploadImage(processFile);
      if (blockId.endsWith("_left")) {
        const parentId = blockId.replace("_left", "");
        updateBlock(parentId, "leftUrl", res.url);
      } else if (blockId.endsWith("_right")) {
        const parentId = blockId.replace("_right", "");
        updateBlock(parentId, "rightUrl", res.url);
      } else if (blockId.endsWith("_imgtext")) {
        const parentId = blockId.replace("_imgtext", "");
        updateBlock(parentId, "imageUrl", res.url);
      } else {
        updateBlock(blockId, "url", res.url);
      }
    } catch (err) {
      let msg = "Failed to upload image. Please check your network connection.";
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
      setFormError(msg);
      alert(msg);
    } finally {
      setUploadingBlockId(null);
    }
  };

  // Single Poster File handlers
  const handleFileChange = (file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setFormError("Please select a valid image file (PNG, JPG, WEBP, GIF).");
      return;
    }
    const MAX_SIZE_MB = 20;
    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      setFormError(`Poster image file is too large (${(file.size / (1024 * 1024)).toFixed(1)}MB). Maximum allowed size is ${MAX_SIZE_MB}MB.`);
      return;
    }
    setFormError("");
    setPosterFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setPreviewUrl(reader.result);
    reader.readAsDataURL(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  };

  const removePoster = () => {
    setPosterFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const [sendingStatus, setSendingStatus] = useState(null); // 'sending' | 'success' | null
  const [isSendConfirmOpen, setIsSendConfirmOpen] = useState(false);

  const handleHtmlFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setRawHtml(event.target.result);
      };
      reader.readAsText(file);
    }
  };

  const handleAutoMapAssets = async (files) => {
    if (!rawHtml.trim()) {
      setFormError("Please paste or upload your HTML template first before uploading assets.");
      return;
    }
    if (!files || files.length === 0) return;

    setIsMappingAssets(true);
    setFormError("");
    let currentHtml = rawHtml;
    const oversizedFiles = [];

    try {
      const fileList = Array.from(files);
      for (const file of fileList) {
        const filename = file.name;
        try {
          const compressedFile = await compressImageFile(file);
          const result = await marketingService.uploadImage(compressedFile);
          if (result && result.url) {
            const publicUrl = result.url;
            const pattern = new RegExp(`src=["'][^"'\n]*?${filename.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["']`, 'g');
            currentHtml = currentHtml.replace(pattern, `src="${publicUrl}"`);
          }
        } catch (singleErr) {
          console.warn(`Failed to upload ${filename}:`, singleErr);
          oversizedFiles.push(filename);
        }
      }

      setRawHtml(currentHtml);

      if (oversizedFiles.length > 0) {
        setFormError(`⚠️ ${oversizedFiles.length} image(s) (${oversizedFiles.join(", ")}) exceeded the server max limit and could not be uploaded.`);
      }
    } catch (err) {
      let msg = "Failed to upload and map HTML image assets.";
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
      setFormError(msg);
    } finally {
      setIsMappingAssets(false);
    }
  };

  const isRemoteImageUrl = (url) => {
    if (!url || typeof url !== "string") return false;
    const clean = url.trim();
    if (!clean.startsWith("http://") && !clean.startsWith("https://")) return false;
    try {
      const parsed = new URL(clean);
      const apiBase = api?.defaults?.baseURL || (typeof window !== "undefined" ? window.location.origin : "");
      let currentHost = "";
      try {
        currentHost = new URL(apiBase, typeof window !== "undefined" ? window.location.origin : undefined).host.toLowerCase();
      } catch {
        currentHost = typeof window !== "undefined" ? window.location.host.toLowerCase() : "";
      }
      const imgHost = parsed.host.toLowerCase();
      return imgHost !== currentHost || !parsed.pathname.includes("/uploads/");
    } catch {
      return false;
    }
  };

  const handleConvertAllRemoteImages = async () => {
    if (!rawHtml.trim()) return;
    setIsConvertingRemoteImages(true);
    setFormError("");
    setConvertSuccessMsg("");

    try {
      const res = await marketingService.convertRemoteImagesAndMapHtml(rawHtml);
      if (res && res.mapped_html) {
        setRawHtml(res.mapped_html);
        if (res.converted_count > 0) {
          setConvertSuccessMsg(`🎉 Successfully transferred and saved ${res.converted_count} image(s) to this server!`);
          setTimeout(() => setConvertSuccessMsg(""), 6000);
        } else if (res.total_attempted === 0) {
          setConvertSuccessMsg("All detected images are already hosted on this server.");
          setTimeout(() => setConvertSuccessMsg(""), 4000);
        }
      }
      if (res?.failed_urls && res.failed_urls.length > 0) {
        setFormError(`⚠️ ${res.failed_urls.length} image(s) could not be transferred: ${res.failed_urls.map((f) => f.url).join(", ")}`);
      }
    } catch (err) {
      console.error("Failed to convert remote images:", err);
      setFormError(err.response?.data?.detail || "Failed to transfer remote images to this server.");
    } finally {
      setIsConvertingRemoteImages(false);
    }
  };

  const handleConvertSingleRemoteImage = async (targetUrl) => {
    if (!targetUrl || !rawHtml.trim()) return;
    setConvertingSingleUrl(targetUrl);
    setFormError("");
    setConvertSuccessMsg("");

    try {
      const res = await marketingService.convertRemoteImagesAndMapHtml(rawHtml, [targetUrl]);
      if (res && res.mapped_html) {
        setRawHtml(res.mapped_html);
        setConvertSuccessMsg("✅ Image successfully transferred and saved to this server!");
        setTimeout(() => setConvertSuccessMsg(""), 5000);
      }
      if (res?.failed_urls && res.failed_urls.length > 0) {
        setFormError(`Failed to transfer image: ${res.failed_urls[0]?.error || "Network error"}`);
      }
    } catch (err) {
      console.error("Failed to convert single remote image:", err);
      setFormError(err.response?.data?.detail || "Failed to transfer image to this server.");
    } finally {
      setConvertingSingleUrl(null);
    }
  };

  const handleUploadFromUrl = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const urlToUpload = urlUploadInput.trim();
    if (!urlToUpload) return;
    if (!urlToUpload.startsWith("http://") && !urlToUpload.startsWith("https://")) {
      setFormError("Please enter a valid URL starting with http:// or https://");
      return;
    }

    setIsUploadingFromUrl(true);
    setFormError("");
    setConvertSuccessMsg("");

    try {
      const res = await marketingService.uploadImageFromUrl(urlToUpload);
      if (res && res.url) {
        if (mode === "html" && rawHtml.includes(urlToUpload)) {
          setRawHtml((prev) => prev.replaceAll(urlToUpload, res.url));
          setConvertSuccessMsg(`✅ Image transferred to server and mapped into HTML! (${res.filename})`);
        } else {
          setConvertSuccessMsg(`✅ Image successfully uploaded to this server! (${res.filename})`);
        }
        setUrlUploadInput("");
        setTimeout(() => setConvertSuccessMsg(""), 6000);
      }
    } catch (err) {
      console.error("Failed to upload image from URL:", err);
      setFormError(err.response?.data?.detail || "Failed to download and upload image from URL.");
    } finally {
      setIsUploadingFromUrl(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!subject.trim()) {
      setFormError("Email Subject Line is required.");
      return;
    }

    if (mode === "simple" && !posterFile) {
      setFormError("Promotional Poster Image is required in Quick Poster mode.");
      return;
    }

    if (mode === "builder" && blocks.length === 0) {
      setFormError("Please add at least one image or text block to your design.");
      return;
    }

    if (mode === "html" && !rawHtml.trim()) {
      setFormError("Custom HTML template code is required.");
      return;
    }

    if (mode === "text" && !stripHtmlToText(bodyText)) {
      setFormError("Plain text email content is required.");
      return;
    }

    if (audienceType === "custom_list") {
      const parsed = customEmails
        .split(/[\r\n,;\s]+/)
        .map((e) => e.trim())
        .filter((e) => e && e.includes("@"));
      if (parsed.length === 0) {
        setFormError("Please enter or paste at least one valid recipient email address.");
        return;
      }
    }

    setFormError("");
    setIsSendConfirmOpen(true);
  };

  const executeSendBroadcast = async () => {
    setIsSendConfirmOpen(false);
    setSendingStatus("sending");
    try {
      await onSubmit({
        subject: subject.trim(),
        posterFile: mode === "simple" ? posterFile : null,
        bodyText: (mode === "text" || mode === "simple") && stripHtmlToText(bodyText) ? bodyText.trim() : null,
        campusId: activeCampusId || campusId || null,
        ctaUrl: (mode === "simple" || mode === "html") && ctaUrl && ctaUrl.trim() ? ctaUrl.trim() : null,
        blocksJson: mode === "builder" ? JSON.stringify(blocks) : null,
        rawHtml: mode === "html" ? rawHtml : null,
        emailBgColor: emailBgColor || "#f1f5f9",
        audienceType: audienceType || "all",
        targetBelt: audienceType === "belt_level" ? targetBelt : null,
        customEmails: audienceType === "custom_list" ? customEmails.trim() : null,
      });

      setSendingStatus("success");
      setTimeout(() => {
        setSendingStatus(null);
        setSubject("");
        setBodyText("");
        setCampusId(activeCampusId || "");
        setCtaUrl("");
        removePoster();
      }, 2500);
    } catch {
      setSendingStatus(null);
    }
  };

  // Helper to resolve the active/selected campus name reliably
  const getResolvedCampusName = () => {
    if (activeCampus && activeCampus.campus_name) return activeCampus.campus_name;
    const effectiveCampusId = campusId || activeCampusId;
    if (effectiveCampusId && Array.isArray(campuses)) {
      const found = campuses.find((c) => String(c.campus_id) === String(effectiveCampusId));
      if (found && found.campus_name) return found.campus_name;
    }
    const sessionName = sessionStorage.getItem("activeCampusName");
    if (sessionName) return sessionName;
    // Try matching from current URL e.g. /sammamish-campus/... or /sammamish/...
    const pathParts = window.location.pathname.split("/").filter(Boolean);
    if (pathParts.length > 0) {
      const slug = pathParts[0].toLowerCase();
      if (slug.includes("sammamish")) return "LevelUp Academy Sammamish";
      if (slug.includes("lynnwood")) return "LevelUp Academy Lynnwood";
      if (slug.includes("bellevue")) return "LevelUp Academy Bellevue";
      if (slug.includes("redmond")) return "LevelUp Academy Redmond";
    }
    return "LevelUp Academy Campus";
  };

  // Filter templates so presets strictly belong to the active campus (Lynnwood vs Sammamish)
  const rawCampus = (getResolvedCampusName() || "").toLowerCase();
  const isSammamish = rawCampus.includes("sammamish");
  const isLynnwood = rawCampus.includes("lynnwood");

  const REMOVED_KEYS = new Set([
    "python_competition_poster",
    "free_trial",
    "flyer",
    "partnership",
    "holiday_camp",
  ]);

  const displayedTemplates = templates.filter((tpl) => {
    // 1. Filter out completely removed templates
    if (REMOVED_KEYS.has(tpl.archetype_key)) return false;

    // 2. Custom templates created by user in HTML mode
    if (tpl.archetype_key === "custom_html") return true;

    // 3. The Camp Was Just The Beginning! (Master Poster) -> strictly Lynnwood and Sammamish only
    if (
      tpl.archetype_key === "camp_to_belt_poster" ||
      tpl.template_name?.includes("The Camp Was Just The Beginning!")
    ) {
      return isLynnwood || isSammamish;
    }

    return true;
  });

  // Helper to ensure Partnership Marketing poster uses fluid-hybrid mobile responsive stacked cards
  const ensureResponsivePartnershipHtml = (html) => {
    if (!html || typeof html !== "string") return html;
    let updated = html;

    if (updated.includes("partnership_scratch_card.jpg") || updated.includes("Jr Programmer Course") || updated.includes("partnership_ai_card.jpg")) {
      // 1. Ensure responsive CSS in @media query
      if (!updated.includes(".mobile-hide {")) {
        updated = updated.replace(
          /@media only screen and \(max-width: 620px\) \{([\s\S]*?)\}/,
          `@media only screen and (max-width: 620px) {
      .responsive-table { width: 100% !important; max-width: 100% !important; border-radius: 0 !important; }
      .mobile-stack { display: block !important; width: 100% !important; max-width: 340px !important; box-sizing: border-box !important; margin: 0 auto !important; }
      .mobile-center { text-align: center !important; }
      .mobile-padding { padding: 18px 14px !important; }
      .mobile-hero-title { font-size: 26px !important; line-height: 1.2 !important; }
      .mobile-hero-img { width: 100% !important; max-width: 100% !important; height: auto !important; }
      .mobile-card-margin { margin-bottom: 24px !important; }
      .mobile-logo { max-width: 130px !important; height: auto !important; }
      .mobile-hide { display: none !important; width: 0 !important; height: 0 !important; max-height: 0 !important; overflow: hidden !important; }
    }`
        );
      }

    }
    return updated;
  };

  // Render live email content for both split preview and modal
  const renderEmailPreviewContent = () => {
    const resolvedCampusName = getResolvedCampusName();
    
    if (mode === "html") {
      let previewDoc = ensureResponsivePartnershipHtml(rawHtml || "");
      
      let campusPhoneRaw = "4253614125";
      let campusPhoneFormatted = "(425) 361-4125";
      let campusEmail = "lynnwood@levelUpschool.com";
      let campusDisplayName = "Lynnwood & Bothell Campuses";
      if (resolvedCampusName.toLowerCase().includes("sammamish")) {
          campusPhoneRaw = "4252562131";
          campusPhoneFormatted = "(425) 256-2131";
          campusEmail = "sammamish@levelUpschool.com";
          campusDisplayName = "Sammamish Campus";
      }

      // Always replace campus_name so {{campus_name}} is never displayed raw to the user
      if (previewDoc) {
        previewDoc = previewDoc
          .replace(/\{\{campus_name\}\}/g, resolvedCampusName)
          .replace(/\{campus_name\}/g, resolvedCampusName)
          .replace(/\{\{campus_phone_raw\}\}/g, campusPhoneRaw)
          .replace(/\{\{campus_phone_formatted\}\}/g, campusPhoneFormatted)
          .replace(/\{\{campus_email\}\}/g, campusEmail)
          .replace(/\{\{campus_display_name\}\}/g, campusDisplayName);
      }
      if (previewSimulatedData && previewDoc) {
        previewDoc = previewDoc
          .replace(/\{\{parent_name\}\}/g, "Alex Johnson")
          .replace(/\{\{student_name\}\}/g, "Aarav");
      }
      return (
        <div key={`preview_wrap_${previewRefreshKey}`} className="w-full h-full flex-1 flex justify-center transition-all">
          <iframe
            key={`preview_iframe_${previewRefreshKey}_${previewDevice}`}
            title="HTML Email Preview"
            srcDoc={previewDoc}
            className={`w-full h-full min-h-[550px] border border-slate-200/90 rounded-2xl shadow-sm bg-white transition-all ${
              previewDevice === "mobile" ? "max-w-[390px]" : "max-w-[660px]"
            }`}
            style={{ border: 'none', background: emailBgColor }}
          />
        </div>
      );
    }

    return (
      <div
        key={`preview_box_${previewRefreshKey}`}
        className={`mx-auto bg-white rounded-2xl border border-slate-200/90 shadow-md overflow-hidden transition-all duration-300 ${
          previewDevice === "mobile" ? "max-w-[375px]" : "max-w-[600px]"
        }`}
      >
        <div className="p-5 sm:p-6 text-slate-800">
          {mode === "text" && (
            stripHtmlToText(bodyText) ? (
              <div
                className="text-sm text-slate-800 leading-relaxed font-sans py-2 [&_b]:font-bold [&_strong]:font-bold [&_i]:italic [&_em]:italic [&_u]:underline [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_a]:text-[#1865F2] [&_a]:underline"
                dangerouslySetInnerHTML={{ __html: formatPlainTextPreviewHtml(bodyText) }}
              />
            ) : (
              <div className="text-sm text-slate-400 italic font-sans py-2">
                No text content entered yet.
              </div>
            )
          )}

          {mode === "simple" && (
            <>
              {bodyText && (
                <div className="text-sm text-slate-600 leading-relaxed whitespace-pre-line mb-4">
                  {bodyText}
                </div>
              )}
              {previewUrl ? (
                <div className="my-4 text-center">
                  <img
                    src={previewUrl}
                    alt="Poster"
                    className="max-w-full h-auto rounded-xl border border-slate-200 shadow-sm mx-auto"
                  />
                </div>
              ) : (
                <div className="p-8 text-center border-2 border-dashed border-slate-200 rounded-xl text-slate-400 text-xs">
                  Upload a poster image to preview
                </div>
              )}
            </>
          )}

          {mode === "builder" && (
            <div>
              {blocks.length === 0 ? (
                <div className="py-12 text-center text-slate-400 space-y-2">
                  <Layers className="w-8 h-8 mx-auto text-slate-300" />
                  <p className="text-xs font-semibold">No content blocks added yet.</p>
                  <p className="text-[11px] text-slate-400">Click &quot;+ Image&quot;, &quot;+ 2 Side-by-Side Images&quot;, &quot;+ Image + Text&quot;, or &quot;+ Text&quot; to build your email.</p>
                </div>
              ) : (
                blocks.map((b) => {
                  if (b.type === "text") {
                    const isInlinePill = b.bgType === "inline";
                    return (
                      <div
                        key={b.id}
                        style={{
                          textAlign: b.align || "center",
                          marginBottom: b.margin || "16px",
                        }}
                      >
                        <span
                          style={{
                            display: isInlinePill ? "inline-block" : "block",
                            textAlign: b.align || "center",
                            fontSize: b.size || "15px",
                            color: b.color || "#334155",
                            backgroundColor: b.bgColor || "transparent",
                            padding: b.bgColor ? (isInlinePill ? "8px 24px" : "16px 20px") : "0",
                            borderRadius: b.bgColor ? (isInlinePill ? "9999px" : "12px") : "0",
                            fontWeight: b.fontWeight || (b.bold ? "700" : "normal"),
                            fontStyle: b.italic ? "italic" : "normal",
                            lineHeight: b.lineHeight || "1.5",
                            whiteSpace: "pre-line",
                          }}
                          dangerouslySetInnerHTML={{ __html: b.content || "Sample text content..." }}
                        />
                      </div>
                    );
                  }
                  if (b.type === "image") {
                    if (!b.url) {
                      return (
                        <div key={b.id} className="p-4 my-2 border border-dashed border-blue-200 bg-blue-50/50 rounded-xl text-center text-blue-500 text-xs font-medium">
                          Image block (placeholder - image not yet uploaded)
                        </div>
                      );
                    }
                    const imgElement = (
                      <img
                        src={b.url}
                        alt="Campaign"
                        style={{
                          maxWidth: b.width || "100%",
                          height: "auto",
                          display: "inline-block",
                          borderRadius: "8px",
                        }}
                      />
                    );
                    return (
                      <div key={b.id} style={{ textAlign: b.align || "center", marginBottom: b.margin || "0px" }}>
                        {b.linkUrl ? (
                          <a href={b.linkUrl} target="_blank" rel="noopener noreferrer" style={{ textDecoration: "none", cursor: "pointer" }}>
                            {imgElement}
                          </a>
                        ) : (
                          imgElement
                        )}
                        {b.caption && (
                          <p style={{ fontSize: "12px", color: "#64748b", marginTop: "4px", textAlign: b.align || "center" }}>
                            {b.caption}
                          </p>
                        )}
                      </div>
                    );
                  }
                  if (b.type === "dual_image") {
                    const ratio = b.ratio || "50/50";
                    const parts = ratio.split("/").map((r) => r.replace(/%/g, "").trim());
                    const leftW = (parts[0] || "50") + "%";
                    const rightW = (parts[1] || "50") + "%";

                    const leftImg = b.leftUrl ? (
                      <img src={b.leftUrl} alt="Left" style={{ width: "100%", height: "auto", display: "block", borderRadius: "8px" }} />
                    ) : (
                      <div className="h-24 bg-slate-100 border border-dashed border-slate-300 rounded-lg flex items-center justify-center text-[10px] text-slate-400 font-semibold">
                        Left Image
                      </div>
                    );

                    const rightImg = b.rightUrl ? (
                      <img src={b.rightUrl} alt="Right" style={{ width: "100%", height: "auto", display: "block", borderRadius: "8px" }} />
                    ) : (
                      <div className="h-24 bg-slate-100 border border-dashed border-slate-300 rounded-lg flex items-center justify-center text-[10px] text-slate-400 font-semibold">
                        Right Image
                      </div>
                    );

                    return (
                      <div key={b.id} style={{ marginBottom: b.margin || "16px" }}>
                        <table role="presentation" width="100%" border="0" cellSpacing="0" cellPadding="0" style={{ width: "100%" }}>
                          <tbody>
                            <tr>
                              <td width={leftW} valign="top" style={{ width: leftW, verticalAlign: "top", paddingRight: `calc(${b.gap || "16px"} / 2)` }}>
                                {b.leftLinkUrl && b.leftUrl ? (
                                  <a href={b.leftLinkUrl} target="_blank" rel="noopener noreferrer" style={{ textDecoration: "none" }}>
                                    {leftImg}
                                  </a>
                                ) : (
                                  leftImg
                                )}
                                {b.leftCaption && <p style={{ fontSize: "11px", color: "#64748b", marginTop: "4px", textAlign: "center" }}>{b.leftCaption}</p>}
                              </td>
                              <td width={rightW} valign="top" style={{ width: rightW, verticalAlign: "top", paddingLeft: `calc(${b.gap || "16px"} / 2)` }}>
                                {b.rightLinkUrl && b.rightUrl ? (
                                  <a href={b.rightLinkUrl} target="_blank" rel="noopener noreferrer" style={{ textDecoration: "none" }}>
                                    {rightImg}
                                  </a>
                                ) : (
                                  rightImg
                                )}
                                {b.rightCaption && <p style={{ fontSize: "11px", color: "#64748b", marginTop: "4px", textAlign: "center" }}>{b.rightCaption}</p>}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    );
                  }
                  if (b.type === "text_image") {
                    const isImageLeft = (b.layout || "image_left") === "image_left";
                    const ratio = b.ratio || "50/50";
                    const parts = ratio.split("/").map((r) => r.replace(/%/g, "").trim());
                    const col1W = (parts[0] || "50") + "%";
                    const col2W = (parts[1] || "50") + "%";
                    const leftW = col1W;
                    const rightW = col2W;
                    const vAlign = b.verticalAlign || "middle";

                    const imgElement = b.imageUrl ? (
                      <img src={b.imageUrl} alt="Image" style={{ width: "100%", height: "auto", display: "block", borderRadius: "8px" }} />
                    ) : (
                      <div className="h-28 bg-slate-100 border border-dashed border-slate-300 rounded-lg flex items-center justify-center text-[10px] text-slate-400 font-semibold">
                        Image Placeholder
                      </div>
                    );

                    const imgCol = (
                      <div>
                        {b.linkUrl && b.imageUrl ? (
                          <a href={b.linkUrl} target="_blank" rel="noopener noreferrer" style={{ textDecoration: "none" }}>
                            {imgElement}
                          </a>
                        ) : (
                          imgElement
                        )}
                        {b.caption && <p style={{ fontSize: "11px", color: "#64748b", marginTop: "4px", textAlign: "center" }}>{b.caption}</p>}
                      </div>
                    );

                    const textCol = (
                      <div
                        style={{
                          fontSize: b.size || "15px",
                          color: b.color || "#334155",
                          backgroundColor: b.bgColor || "transparent",
                          padding: b.bgColor ? "14px 18px" : "0",
                          borderRadius: b.bgColor ? "10px" : "0",
                          textAlign: b.align || "left",
                          fontWeight: b.bold ? "700" : "normal",
                          fontStyle: b.italic ? "italic" : "normal",
                          lineHeight: "1.5",
                          whiteSpace: "pre-line",
                        }}
                        dangerouslySetInnerHTML={{ __html: b.content || "Sample text description here..." }}
                      />
                    );

                    const leftContent = isImageLeft ? imgCol : textCol;
                    const rightContent = isImageLeft ? textCol : imgCol;

                    return (
                      <div key={b.id} style={{ marginBottom: b.margin || "16px" }}>
                        <table role="presentation" width="100%" border="0" cellSpacing="0" cellPadding="0" style={{ width: "100%" }}>
                          <tbody>
                            <tr>
                              <td width={leftW} valign={vAlign} style={{ width: leftW, verticalAlign: vAlign, paddingRight: `calc(${b.gap || "16px"} / 2)` }}>
                                {leftContent}
                              </td>
                              <td width={rightW} valign={vAlign} style={{ width: rightW, verticalAlign: vAlign, paddingLeft: `calc(${b.gap || "16px"} / 2)` }}>
                                {rightContent}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    );
                  }
                  if (b.type === "button") {
                    return (
                      <div key={b.id} style={{ textAlign: b.align || "center", margin: "20px 0" }}>
                        <a
                          href={b.url || "#"}
                          onClick={(e) => e.preventDefault()}
                          style={{
                            backgroundColor: b.bg_color || "#1865F2",
                            color: "#ffffff",
                            padding: "14px 32px",
                            fontSize: "16px",
                            fontWeight: "700",
                            textDecoration: "none",
                            borderRadius: "10px",
                            display: "inline-block",
                          }}
                        >
                          {b.text || "Action Button"}
                        </a>
                      </div>
                    );
                  }
                  if (b.type === "divider") {
                    return <hr key={b.id} style={{ border: 0, borderTop: "1px solid #E2E8F0", margin: "20px 0" }} />;
                  }
                  return null;
                })
              )}
            </div>
          )}

          {mode === "simple" && ctaUrl && (
            <div className="pt-4 pb-2 text-center">
              <a
                href={ctaUrl || "#"}
                onClick={(e) => e.preventDefault()}
                className="inline-block px-7 py-3.5 bg-gradient-to-r from-[#1865F2] to-[#1151CA] text-white font-bold text-sm rounded-xl shadow-md cursor-pointer hover:shadow-lg transition-all"
              >
                View Camps & Enroll Now ➔
              </a>
            </div>
          )}
        </div>

        <div className="bg-slate-50 border-t border-slate-200/80 p-4 text-center text-[11px] text-slate-500">
          <p className="font-medium mb-1">Have questions? Contact your LevelUp Academy campus team anytime.</p>
          <p>© {new Date().getFullYear()} LevelUp Academy. All rights reserved.</p>
        </div>
      </div>
    );
  };

  const AUDIENCE_OPTIONS = [
    {
      value: "all",
      label: "All Campus Parents",
      desc: "Broadcast to all enrolled families at this campus",
      icon: "🌐",
    },
    {
      value: "camp_only",
      label: "Camp Only",
      desc: "Students who attended camps only (never enrolled in Belt or Partner)",
      icon: "⛺",
    },
    {
      value: "belt_only",
      label: "Belt Only",
      desc: "Students in Belt program only (never attended camps or partner schools)",
      icon: "🥋",
    },
    {
      value: "partnership_only",
      label: "Partnership Only",
      desc: "Students enrolled via Partner Schools only",
      icon: "🤝",
    },
    {
      value: "belt_all",
      label: "All Belt Parents",
      desc: "Filter to families currently or previously enrolled in belt program",
      icon: "🥋",
    },
    {
      value: "belt_level",
      label: "Specific Belt Level",
      desc: "Target specific belt (White, Yellow, Orange...)",
      icon: "🎯",
    },
    {
      value: "camp_all",
      label: "All Camp Families",
      desc: "All students who attended any camp",
      icon: "🏕️",
    },
    {
      value: "partnership_all",
      label: "All Partner Families",
      desc: "All students enrolled in partner school programs",
      icon: "🏫",
    },
    {
      value: "camp_python",
      label: "Python Camp Alumni",
      desc: "Targeted message for Python camp participants",
      icon: "🐍",
    },
    {
      value: "custom_list",
      label: "Paste Email List",
      desc: "Custom comma or newline separated email addresses",
      icon: "📋",
    },
  ];

  const activeAudienceOption =
    AUDIENCE_OPTIONS.find((opt) => opt.value === audienceType) || AUDIENCE_OPTIONS[0];

  const activePreset = displayedTemplates.find(
    (p) => p.template_id === activeTemplateId || p.archetype_key === activeTemplateId
  );

  return (
    <div className="bg-white/95 backdrop-blur-md rounded-2xl border border-slate-200/80 shadow-sm p-5 sm:p-7 transition-all">
      {/* Top Header & Mode Selector */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 mb-5 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#1865F2] flex items-center justify-center font-bold">
              <LayoutTemplate className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 tracking-tight">
                Email Broadcast Studio
              </h2>
              <p className="text-xs text-slate-500">
                Craft, preview, and broadcast marketing campaigns to campus parents
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Mode Dropdown */}
          <div className="relative" ref={modeDropdownRef}>
            <button
              type="button"
              onClick={() => setIsModeDropdownOpen(!isModeDropdownOpen)}
              className="flex items-center justify-between w-40 px-3 py-2 bg-slate-100/90 hover:bg-slate-200/80 rounded-xl text-sm font-bold text-slate-800 transition-all cursor-pointer border border-slate-200/50"
            >
              <div className="flex items-center gap-2">
                {mode === "builder" && <Layers className="w-4 h-4 text-[#1865F2]" />}
                {mode === "simple" && <ImageIcon className="w-4 h-4 text-[#1865F2]" />}
                {mode === "html" && <Code className="w-4 h-4 text-[#1865F2]" />}
                {mode === "text" && <AlignLeft className="w-4 h-4 text-[#1865F2]" />}
                <span>
                  {mode === "builder" && "Block Builder"}
                  {mode === "simple" && "Quick Poster"}
                  {mode === "html" && "HTML"}
                  {mode === "text" && "Text"}
                </span>
              </div>
              <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isModeDropdownOpen ? "rotate-180" : ""}`} />
            </button>

            {isModeDropdownOpen && (
              <div className="absolute top-full left-0 mt-1.5 w-48 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden z-20 py-1 animate-in fade-in slide-in-from-top-2">
                <button
                  type="button"
                  onClick={() => { setMode("builder"); setIsModeDropdownOpen(false); }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm font-semibold transition-colors cursor-pointer ${mode === "builder" ? "bg-blue-50 text-[#1865F2]" : "text-slate-700 hover:bg-slate-50"}`}
                >
                  <Layers className={`w-4 h-4 ${mode === "builder" ? "text-[#1865F2]" : "text-slate-400"}`} />
                  Block Builder
                </button>
                <button
                  type="button"
                  onClick={() => { setMode("simple"); setIsModeDropdownOpen(false); }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm font-semibold transition-colors cursor-pointer ${mode === "simple" ? "bg-blue-50 text-[#1865F2]" : "text-slate-700 hover:bg-slate-50"}`}
                >
                  <ImageIcon className={`w-4 h-4 ${mode === "simple" ? "text-[#1865F2]" : "text-slate-400"}`} />
                  Quick Poster
                </button>
                <button
                  type="button"
                  onClick={() => { setMode("html"); setIsModeDropdownOpen(false); }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm font-semibold transition-colors cursor-pointer ${mode === "html" ? "bg-blue-50 text-[#1865F2]" : "text-slate-700 hover:bg-slate-50"}`}
                >
                  <Code className={`w-4 h-4 ${mode === "html" ? "text-[#1865F2]" : "text-slate-400"}`} />
                  HTML
                </button>
                <button
                  type="button"
                  onClick={() => { setMode("text"); setIsModeDropdownOpen(false); }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm font-semibold transition-colors cursor-pointer ${mode === "text" ? "bg-blue-50 text-[#1865F2]" : "text-slate-700 hover:bg-slate-50"}`}
                >
                  <AlignLeft className={`w-4 h-4 ${mode === "text" ? "text-[#1865F2]" : "text-slate-400"}`} />
                  Text
                </button>
              </div>
            )}
          </div>

          <div className="h-5 w-px bg-slate-200 hidden sm:block" />

          {/* View Mode Toggles */}
          <div className="flex bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setViewMode("editor")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                viewMode === "editor"
                  ? "bg-white text-slate-800 shadow-xs"
                  : "text-slate-500 hover:text-slate-900"
              }`}
              title="Show Editor Only"
            >
              <FileText className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Editor</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("split")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                viewMode === "split"
                  ? "bg-white text-[#1865F2] shadow-xs"
                  : "text-slate-500 hover:text-slate-900"
              }`}
              title="Split Screen Editor & Preview"
            >
              <Columns className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Split</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("preview")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                viewMode === "preview"
                  ? "bg-white text-emerald-600 shadow-xs"
                  : "text-slate-500 hover:text-slate-900"
              }`}
              title="Show Preview Only"
            >
              <Eye className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Preview</span>
            </button>
          </div>


        </div>
      </div>

      {/* Audience Targeting Card */}
      <div className="bg-slate-50/70 border border-slate-200/80 rounded-2xl p-4 sm:p-5 mb-5">
        <div className="flex flex-col lg:flex-row gap-5 items-start">
          {/* Left Column: Audience */}
          <div className="flex-1 w-full space-y-1.5" ref={audienceDropdownRef}>
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider ml-1">
              Select Audience
            </label>
            {/* Custom Modern Audience Dropdown */}
            <div className="relative w-full">
              <button
                type="button"
                onClick={() => {
                  setIsAudienceDropdownOpen((prev) => !prev);
                  setIsTemplateDropdownOpen(false);
                }}
                className={`w-full flex items-center justify-between bg-white border rounded-xl px-4 py-3 text-sm font-bold text-slate-800 shadow-2xs transition-all cursor-pointer group text-left ${
                  isAudienceDropdownOpen
                    ? "border-[#1865F2] ring-2 ring-[#1865F2]/20 shadow-xs"
                    : "border-slate-300 hover:border-[#1865F2]"
                }`}
              >
                <div className="flex items-center gap-2.5 truncate mr-2">
                  <span className="text-lg shrink-0">{activeAudienceOption.icon}</span>
                  <div className="truncate">
                    <span className="text-slate-900 font-bold block truncate">
                      {activeAudienceOption.label}
                    </span>
                  </div>
                </div>
                <ChevronDown
                  className={`w-4 h-4 text-slate-400 transition-transform duration-200 shrink-0 ${
                    isAudienceDropdownOpen ? "rotate-180 text-[#1865F2]" : ""
                  }`}
                />
              </button>

              {isAudienceDropdownOpen && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-white/98 backdrop-blur-md border border-slate-200 rounded-2xl shadow-xl z-50 p-2 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                  <div className="px-2.5 py-1.5 mb-1 border-b border-slate-100 flex items-center justify-between text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    <span>Target Group</span>
                    <span>Reach Scope</span>
                  </div>
                  <div className="max-h-72 overflow-y-auto space-y-1 pr-0.5">
                    {AUDIENCE_OPTIONS.map((opt) => {
                      const isSelected = opt.value === audienceType;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => {
                            setAudienceType(opt.value);
                            setIsAudienceDropdownOpen(false);
                            if (opt.value === "camp_python") {
                              const pyPreset = templates.find(
                                (p) =>
                                  p.archetype_key === "python_competition_poster" ||
                                  p.archetype_key === "python_competition" ||
                                  p.template_name?.includes("Python")
                              );
                              if (pyPreset) {
                                loadPreset(pyPreset);
                              }
                            }
                          }}
                          className={`w-full flex items-center justify-between p-2.5 rounded-xl text-left transition-all cursor-pointer group ${
                            isSelected
                              ? "bg-blue-50/80 text-[#1865F2] border border-blue-200/80 shadow-2xs"
                              : "hover:bg-slate-50 text-slate-700 hover:text-slate-900 border border-transparent"
                          }`}
                        >
                          <div className="flex items-center gap-3 truncate mr-2">
                            <span className="text-xl shrink-0">{opt.icon}</span>
                            <div className="truncate">
                              <p
                                className={`text-xs truncate ${
                                  isSelected ? "font-bold text-[#1865F2]" : "font-semibold text-slate-800"
                                }`}
                              >
                                {opt.label}
                              </p>
                              <p className="text-[11px] text-slate-400 truncate mt-0.5">
                                {opt.desc}
                              </p>
                            </div>
                          </div>
                          {isSelected && (
                            <div className="w-5 h-5 rounded-full bg-[#1865F2] text-white flex items-center justify-center shrink-0 shadow-2xs">
                              <Check className="w-3 h-3 stroke-[3]" />
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Custom Email List Textarea Input when custom_list is active */}
            {audienceType === "custom_list" && (
              <div className="mt-3 p-4 bg-white rounded-xl border border-rose-200 shadow-2xs space-y-2.5 transition-all">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ClipboardPaste className="w-4 h-4 text-rose-600" />
                    <span className="text-xs font-bold text-slate-800">
                      Paste Custom Email List
                    </span>
                    <span className="text-[11px] text-slate-400">
                      (Separated by comma, spaces, or new lines)
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {customEmails && (
                      <button
                        type="button"
                        onClick={() => setCustomEmails("")}
                        className="text-[11px] text-slate-400 hover:text-rose-600 font-medium transition-colors"
                      >
                        Clear
                      </button>
                    )}
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                      {customEmailCount} valid email{customEmailCount === 1 ? "" : "s"} detected
                    </span>
                  </div>
                </div>

                <textarea
                  rows={4}
                  value={customEmails}
                  onChange={(e) => setCustomEmails(e.target.value)}
                  placeholder="parent1@gmail.com, parent2@icloud.com, parent3@yahoo.com&#10;parent4@outlook.com&#10;parent5@hotmail.com"
                  className="w-full text-xs font-mono p-3 bg-slate-50/70 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500 focus:bg-white text-slate-800 placeholder-slate-400 transition-all resize-y"
                />

                <div className="flex flex-col sm:flex-row sm:items-center justify-between text-[11px] text-slate-500 gap-1">
                  <p>
                    💡 Paste emails directly from Excel, CSV, or type them separated by <code className="bg-slate-100 px-1 py-0.5 rounded text-slate-700">,</code> or <code className="bg-slate-100 px-1 py-0.5 rounded text-slate-700">Enter</code>.
                  </p>
                  <p className="text-slate-400 italic">
                    Duplicates are automatically merged.
                  </p>
                </div>
              </div>
            )}

            {/* Specific Belt Level Selector Chips when belt_level is active */}
            {audienceType === "belt_level" && (
              <div className="mt-3 p-3 bg-white rounded-xl border border-purple-200/80 flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-slate-700 mr-2 flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5 text-purple-600" />
                  Target Belt:
                </span>
                {BELT_LEVELS.map((belt) => (
                  <button
                    key={belt.name}
                    type="button"
                    onClick={() => setTargetBelt(belt.name)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                      targetBelt.toLowerCase() === belt.name.toLowerCase()
                        ? "bg-purple-600 text-white shadow-xs"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: belt.color }}
                    />
                    {belt.name} Belt
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Column: Template Preset */}
          <div className="flex-1 w-full space-y-1.5" ref={templateDropdownRef}>
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider ml-1">
                Template Preset
              </label>
              {hasUnsavedDraft && (
                <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                  {activeTemplateId && activeTemplateId !== "__browser_draft__" ? "Unsaved Edits" : "Unsaved Browser Draft"}
                </span>
              )}
            </div>
            <div className="flex flex-col sm:flex-row items-center gap-2 w-full">
              <div className="relative flex-1 w-full">
                <button
                  type="button"
                  onClick={() => {
                    setIsTemplateDropdownOpen((prev) => !prev);
                    setIsAudienceDropdownOpen(false);
                  }}
                  className={`w-full flex items-center justify-between bg-white border rounded-xl px-4 py-3 text-sm font-bold text-slate-800 shadow-2xs transition-all cursor-pointer group text-left ${
                    isTemplateDropdownOpen
                      ? "border-[#1865F2] ring-2 ring-[#1865F2]/20 shadow-xs"
                      : "border-slate-300 hover:border-[#1865F2]"
                  }`}
                >
                  <div className="flex items-center gap-2.5 truncate mr-2">
                    <div className="w-7 h-7 rounded-lg bg-blue-50 text-[#1865F2] flex items-center justify-center shrink-0 border border-blue-100/80 group-hover:scale-105 transition-transform">
                      <LayoutTemplate className="w-3.5 h-3.5" />
                    </div>
                    <div className="truncate">
                      {activeTemplateId === "__browser_draft__" ? (
                        <span className="text-amber-700 font-bold flex items-center gap-1.5 truncate">
                          <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse shrink-0" />
                          [Unsaved Draft] Auto-Saved in Browser
                        </span>
                      ) : activePreset ? (
                        <span className="text-slate-900 font-bold truncate block">
                          {activePreset.template_name}
                        </span>
                      ) : (
                        <span className="text-slate-400 font-medium">
                          {isLoadingTemplates ? "Loading Templates..." : "Choose a Template Preset..."}
                        </span>
                      )}
                    </div>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 transition-transform duration-200 shrink-0 ${
                      isTemplateDropdownOpen ? "rotate-180 text-[#1865F2]" : ""
                    }`}
                  />
                </button>

                {isTemplateDropdownOpen && (
                  <div className="absolute top-full left-0 right-0 mt-2 bg-white/98 backdrop-blur-md border border-slate-200 rounded-2xl shadow-xl z-50 p-2 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                    <div className="px-2.5 py-1.5 mb-1 border-b border-slate-100 flex items-center justify-between text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      <span>Available Templates</span>
                      <span>{displayedTemplates.length} presets</span>
                    </div>

                    {hasUnsavedDraft && (!activeTemplateId || activeTemplateId === "__browser_draft__") && (
                      <button
                        type="button"
                        onClick={() => {
                          handleRestoreDraft();
                          setIsTemplateDropdownOpen(false);
                        }}
                        className="w-full flex items-center justify-between p-2.5 rounded-xl bg-amber-50 hover:bg-amber-100/80 border border-amber-200 text-left transition-all mb-1.5 cursor-pointer group"
                      >
                        <div className="flex items-center gap-2.5 truncate mr-2">
                          <span className="text-base shrink-0">📝</span>
                          <div className="truncate">
                            <p className="text-xs font-bold text-amber-900 truncate">
                              [Unsaved Draft] Auto-Saved in Browser
                            </p>
                            <p className="text-[10px] text-amber-700 mt-0.5">
                              Click to restore latest unsaved changes
                            </p>
                          </div>
                        </div>
                        <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-amber-200 text-amber-900 shrink-0">
                          Draft
                        </span>
                      </button>
                    )}

                    <div className="max-h-72 overflow-y-auto space-y-1 pr-0.5">
                      {displayedTemplates.length === 0 ? (
                        <div className="py-6 text-center text-xs text-slate-400">
                          {isLoadingTemplates ? "Loading templates..." : "No templates available"}
                        </div>
                      ) : (
                        displayedTemplates.map((preset) => {
                          const isSelected =
                            activePreset &&
                            (activePreset.template_id === preset.template_id ||
                              activePreset.archetype_key === preset.archetype_key);
                          return (
                            <button
                              key={preset.template_id || preset.archetype_key}
                              type="button"
                              onClick={() => {
                                loadPreset(preset);
                                setIsTemplateDropdownOpen(false);
                              }}
                              className={`w-full flex items-center justify-between p-2.5 rounded-xl text-left transition-all cursor-pointer group ${
                                isSelected
                                  ? "bg-blue-50/80 text-[#1865F2] border border-blue-200/80 shadow-2xs"
                                  : "hover:bg-slate-50 text-slate-700 hover:text-slate-900 border border-transparent"
                              }`}
                            >
                              <div className="flex items-center gap-3 truncate mr-2">
                                <div
                                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 text-sm transition-colors ${
                                    isSelected
                                      ? "bg-[#1865F2] text-white shadow-2xs"
                                      : "bg-slate-100 text-slate-500 group-hover:bg-blue-100 group-hover:text-[#1865F2]"
                                  }`}
                                >
                                  <LayoutTemplate className="w-4 h-4" />
                                </div>
                                <div className="truncate">
                                  <p
                                    className={`text-xs truncate ${
                                      isSelected ? "font-bold text-[#1865F2]" : "font-semibold text-slate-800"
                                    }`}
                                  >
                                    {preset.template_name}
                                  </p>
                                  <p className="text-[10px] text-slate-400 mt-0.5 truncate">
                                    {preset.archetype_key === "custom_html"
                                      ? "Custom HTML Preset"
                                      : "Official Campus Poster"}
                                  </p>
                                </div>
                              </div>
                              {isSelected ? (
                                <div className="w-5 h-5 rounded-full bg-[#1865F2] text-white flex items-center justify-center shrink-0 shadow-2xs">
                                  <Check className="w-3 h-3 stroke-[3]" />
                                </div>
                              ) : (
                                <span className="text-[11px] font-semibold text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                                  Load ➔
                                </span>
                              )}
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  const found = displayedTemplates.find(
                    (p) => p.template_id === activeTemplateId || p.archetype_key === activeTemplateId
                  );
                  if (found) loadPreset(found);
                }}
                className="px-4 py-3 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 font-bold text-sm rounded-xl shadow-2xs hover:shadow-xs transition-all flex items-center gap-2 cursor-pointer shrink-0 h-full"
                title="Reload current template"
              >
                <RefreshCw className={`w-4 h-4 text-slate-600 ${isLoadingTemplates ? "animate-spin" : ""}`} />
                <span className="hidden sm:inline">Reload</span>
              </button>

              {activeTemplateId && activeTemplateId !== "__browser_draft__" && (
                <button
                  type="button"
                  onClick={() => {
                    const found = templates.find(
                      (p) => p.template_id === activeTemplateId || p.archetype_key === activeTemplateId
                    );
                    if (found) handleDeleteTemplate(found);
                  }}
                  className="px-3.5 py-3 bg-white hover:bg-rose-50 border border-slate-300 hover:border-rose-300 text-rose-600 font-bold text-sm rounded-xl shadow-2xs hover:shadow-xs transition-all flex items-center gap-1.5 cursor-pointer shrink-0 h-full"
                  title="Delete this template from database"
                >
                  <Trash2 className="w-4 h-4 text-rose-500" />
                  <span className="hidden sm:inline">Delete</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {formError && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
            <X className="w-4 h-4 text-rose-500 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        {/* Global Email Properties (Subject Line & Outer Background) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
          <div className="lg:col-span-8">
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Email Subject Line <span className="text-rose-500">*</span>
              </label>

            </div>
            <div className="relative">
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Last Call for LevelUp Academy Summer Camp Early Bird Offer!"
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1865F2]/20 focus:border-[#1865F2] transition-all"
              />
              <FileText className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            </div>
          </div>

          {/* Estimated Reach (Replaced Email Outer Background Color) */}
          <div className="lg:col-span-4">
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Estimated Reach
              </label>
              {audienceType && (
                <span className="text-[10px] font-bold text-slate-400 capitalize">
                  {audienceType.replace(/_/g, " ")}
                </span>
              )}
            </div>
            <div className="flex items-center justify-between h-[42px] px-3.5 bg-slate-50/70 border border-slate-200 rounded-xl">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#1865F2]" />
                <span className="text-xs font-semibold text-slate-600">Estimated Reach:</span>
              </div>
              {isLoadingCount && audienceType !== "custom_list" ? (
                <div className="flex items-center gap-1.5 text-xs text-slate-400">
                  <Loader2 className="w-3.5 h-3.5 text-[#1865F2] animate-spin" />
                  <span>Calculating...</span>
                </div>
              ) : (
                <span className="text-xs font-extrabold text-[#1865F2] bg-blue-50 border border-blue-200/80 px-2.5 py-1 rounded-lg">
                  {effectiveRecipientCount !== null
                    ? `${effectiveRecipientCount} ${audienceType === "custom_list" ? "recipients" : "families"}`
                    : "All campus parents"}
                </span>
              )}
            </div>
          </div>
        </div>



        {/* Main Work Area: Left Editor + Draggable Splitter + Right Preview */}
        <div
          ref={splitContainerRef}
          className={
            viewMode === "split"
              ? "flex flex-col lg:flex-row items-stretch gap-0 relative"
              : "grid grid-cols-1 gap-6"
          }
        >
          {/* Left Column: Editor Controls */}
          {viewMode !== "preview" && (
            <div
              style={
                viewMode === "split"
                  ? { width: `${splitPercent}%` }
                  : undefined
              }
              className={
                viewMode === "split"
                  ? "w-full min-w-0 pr-0 lg:pr-3 space-y-6 shrink-0 transition-[width] duration-75"
                  : "space-y-6"
              }
            >
            {/* MODE 1: MULTI-BLOCK DESIGNER */}
            {mode === "builder" && (
              <div className="space-y-5 bg-slate-50/60 border border-slate-200/80 p-4 sm:p-5 rounded-2xl">
                {/* Builder Header & Add Actions Toolbar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-slate-200/80">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-blue-50 border border-blue-200/70 flex items-center justify-center text-[#1865F2] shadow-2xs shrink-0">
                      <Layers className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-slate-900 leading-none">
                          Email Content Blocks
                        </h3>
                        <span className="text-[10px] font-extrabold text-[#1865F2] bg-blue-50 border border-blue-200/60 px-2 py-0.5 rounded-full">
                          {blocks.length} {blocks.length === 1 ? "block" : "blocks"}
                        </span>
                      </div>
                      <p className="text-[11px] font-medium text-slate-400 mt-0.5">
                        Build your email structure block by block
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 self-start sm:self-auto shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        if (blocks.length === 0 && !subject) {
                          alert("Please enter a subject line or add content blocks before saving template!");
                          return;
                        }
                        const templatePayload = {
                          version: "2.0",
                          subject,
                          emailBgColor,
                          ctaUrl,
                          blocks,
                          rawHtml,
                          mode,
                        };
                        localStorage.setItem("levelUp_email_saved_template", JSON.stringify(templatePayload));
                        alert("Email Subject & Design Template saved successfully!");
                      }}
                      className="px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 text-slate-700 font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-2xs hover:shadow-xs transition-all cursor-pointer active:scale-95"
                      title="Save current layout to local storage"
                    >
                      <Save className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Save</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const saved = localStorage.getItem("levelUp_email_saved_template");
                        if (!saved) {
                          alert("No saved template found. Save a design first!");
                          return;
                        }
                        try {
                          const parsed = JSON.parse(saved);
                          if (Array.isArray(parsed)) {
                            setBlocks(parsed);
                          } else {
                            if (parsed.subject !== undefined) setSubject(parsed.subject);
                            if (parsed.emailBgColor !== undefined) setEmailBgColor(parsed.emailBgColor);
                            if (parsed.ctaUrl !== undefined) setCtaUrl(parsed.ctaUrl);
                            if (parsed.blocks && Array.isArray(parsed.blocks)) setBlocks(parsed.blocks);
                            if (parsed.rawHtml !== undefined) setRawHtml(parsed.rawHtml);
                            if (parsed.mode !== undefined) setMode(parsed.mode);
                          }
                          alert("Email Subject & Design Template loaded successfully!");
                        } catch {
                          alert("Failed to load template.");
                        }
                      }}
                      className="px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 text-slate-700 font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-2xs hover:shadow-xs transition-all cursor-pointer active:scale-95"
                      title="Load saved layout from local storage"
                    >
                      <Bookmark className="w-3.5 h-3.5 text-[#1865F2]" />
                      <span>Load</span>
                    </button>
                  </div>
                </div>

                {/* Modern Component Inserter Bar */}
                <div className="bg-white rounded-2xl border border-slate-200/90 p-3 shadow-2xs space-y-2.5">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                      <Plus className="w-3 h-3 text-[#1865F2]" />
                      Insert Block
                    </span>
                    <span className="text-[11px] text-slate-400 font-medium">Click to add to canvas</span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2">
                    <button
                      type="button"
                      onClick={() => addBlock("image")}
                      className="group flex items-center gap-2 p-2 bg-slate-50/80 hover:bg-blue-50/50 border border-slate-200/90 hover:border-blue-300 rounded-xl transition-all shadow-2xs hover:shadow-xs active:scale-98 cursor-pointer text-left"
                      title="Insert single image block"
                    >
                      <div className="w-6 h-6 rounded-lg bg-blue-100/80 text-[#1865F2] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                        <ImageIcon className="w-3.5 h-3.5" />
                      </div>
                      <span className="text-xs font-bold text-slate-700 group-hover:text-blue-700 truncate">
                        Image
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => addBlock("dual_image")}
                      className="group flex items-center gap-2 p-2 bg-slate-50/80 hover:bg-sky-50/50 border border-slate-200/90 hover:border-sky-300 rounded-xl transition-all shadow-2xs hover:shadow-xs active:scale-98 cursor-pointer text-left"
                      title="Insert 2 side-by-side images"
                    >
                      <div className="w-6 h-6 rounded-lg bg-sky-100/80 text-sky-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                        <LayoutTemplate className="w-3.5 h-3.5" />
                      </div>
                      <span className="text-xs font-bold text-slate-700 group-hover:text-sky-700 truncate">
                        2 Images
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => addBlock("text_image")}
                      className="group flex items-center gap-2 p-2 bg-slate-50/80 hover:bg-indigo-50/50 border border-slate-200/90 hover:border-indigo-300 rounded-xl transition-all shadow-2xs hover:shadow-xs active:scale-98 cursor-pointer text-left"
                      title="Insert split Image & Text column"
                    >
                      <div className="w-6 h-6 rounded-lg bg-indigo-100/80 text-indigo-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                        <ArrowLeftRight className="w-3.5 h-3.5" />
                      </div>
                      <span className="text-xs font-bold text-slate-700 group-hover:text-indigo-700 truncate">
                        Img & Text
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => addBlock("text")}
                      className="group flex items-center gap-2 p-2 bg-slate-50/80 hover:bg-emerald-50/50 border border-slate-200/90 hover:border-emerald-300 rounded-xl transition-all shadow-2xs hover:shadow-xs active:scale-98 cursor-pointer text-left"
                      title="Insert Rich Text block"
                    >
                      <div className="w-6 h-6 rounded-lg bg-emerald-100/80 text-emerald-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                        <Type className="w-3.5 h-3.5" />
                      </div>
                      <span className="text-xs font-bold text-slate-700 group-hover:text-emerald-700 truncate">
                        Text
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => addBlock("button")}
                      className="group flex items-center gap-2 p-2 bg-slate-50/80 hover:bg-purple-50/50 border border-slate-200/90 hover:border-purple-300 rounded-xl transition-all shadow-2xs hover:shadow-xs active:scale-98 cursor-pointer text-left"
                      title="Insert Call to Action Button"
                    >
                      <div className="w-6 h-6 rounded-lg bg-purple-100/80 text-purple-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                        <Link className="w-3.5 h-3.5" />
                      </div>
                      <span className="text-xs font-bold text-slate-700 group-hover:text-purple-700 truncate">
                        Button
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => addBlock("divider")}
                      className="group flex items-center gap-2 p-2 bg-slate-50/80 hover:bg-slate-100 border border-slate-200/90 hover:border-slate-300 rounded-xl transition-all shadow-2xs hover:shadow-xs active:scale-98 cursor-pointer text-left"
                      title="Insert horizontal divider line"
                    >
                      <div className="w-6 h-6 rounded-lg bg-slate-200/80 text-slate-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                        <Minus className="w-3.5 h-3.5" />
                      </div>
                      <span className="text-xs font-bold text-slate-700 group-hover:text-slate-900 truncate">
                        Divider
                      </span>
                    </button>
                  </div>
                </div>

                {/* Hidden Input for Image Block File Pick */}
                <input
                  type="file"
                  ref={blockFileInputRef}
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0] && activeUploadBlockId) {
                      handleBlockImageUpload(e.target.files[0], activeUploadBlockId);
                    }
                  }}
                />

                {/* List of Blocks */}
                <div className="space-y-4">
                  {blocks.length === 0 ? (
                    <div className="p-8 text-center bg-white rounded-2xl border-2 border-dashed border-slate-200">
                      <Layers className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                      <p className="text-xs font-bold text-slate-700">No content blocks yet</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">Click the buttons above to add images, image + text columns, or text</p>
                    </div>
                  ) : (
                    blocks.map((block, idx) => {
                      const isCollapsed = Boolean(collapsedBlocks[block.id]);
                      const blockColorClasses = {
                        image: "bg-blue-50 text-blue-700 border-blue-200",
                        dual_image: "bg-sky-50 text-sky-700 border-sky-200",
                        text_image: "bg-indigo-50 text-indigo-700 border-indigo-200",
                        text: "bg-emerald-50 text-emerald-700 border-emerald-200",
                        button: "bg-purple-50 text-purple-700 border-purple-200",
                        divider: "bg-slate-100 text-slate-600 border-slate-200",
                      }[block.type] || "bg-slate-100 text-slate-600 border-slate-200";

                      return (
                        <div
                          key={block.id}
                          className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-sm relative group hover:border-slate-300 transition-all"
                        >
                          {/* Block Header Controls */}
                          <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100 text-xs">
                            <div className="flex items-center gap-2">
                              <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center text-[10px] font-bold">
                                {idx + 1}
                              </span>
                              <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wider border ${blockColorClasses}`}>
                                {block.type === "dual_image"
                                  ? "2 Side-by-Side Images"
                                  : block.type === "text_image"
                                  ? (block.layout === "image_right" ? "Text Left + Image Right" : "Image Left + Text Right")
                                  : `${block.type} Block`}
                              </span>
                            </div>

                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => toggleCollapseBlock(block.id)}
                                className="p-1 rounded-md text-slate-500 hover:bg-slate-100"
                                title={isCollapsed ? "Expand Block" : "Collapse Block"}
                              >
                                {isCollapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
                              </button>
                              <button
                                type="button"
                                onClick={() => duplicateBlock(block.id)}
                                className="p-1 rounded-md text-slate-500 hover:bg-slate-100"
                                title="Duplicate Block"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => moveBlock(idx, -1)}
                                disabled={idx === 0}
                                className="p-1 rounded-md text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                                title="Move Up"
                              >
                                <MoveUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => moveBlock(idx, 1)}
                                disabled={idx === blocks.length - 1}
                                className="p-1 rounded-md text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                                title="Move Down"
                              >
                                <MoveDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeBlock(block.id)}
                                className="p-1 rounded-md text-rose-500 hover:bg-rose-50"
                                title="Delete Block"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Block Body Content (Collapsible) */}
                          {!isCollapsed && (
                            <div className="space-y-4">
                              {/* BLOCK TYPE: TEXT */}
                              {block.type === "text" && (
                                <div className="space-y-3">
                                  <textarea
                                    rows={Math.max(4, (block.content || "").split("\n").length + 2)}
                                    value={block.content}
                                    onChange={(e) => updateBlock(block.id, "content", e.target.value)}
                                    placeholder="Type formatted message text here..."
                                    style={{
                                      textAlign: block.align || "center",
                                      fontSize: block.size || "15px",
                                      color: block.color || "#334155",
                                      backgroundColor: block.bgColor || "#f8fafc",
                                      fontWeight: block.fontWeight || (block.bold ? "700" : "400"),
                                      fontStyle: block.italic ? "italic" : "normal",
                                      lineHeight: block.lineHeight || "1.5",
                                    }}
                                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1865F2]/20 focus:border-[#1865F2] transition-all resize-y shadow-2xs"
                                  />

                                  {/* Formatting Bar */}
                                  <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 p-2.5 rounded-xl border border-slate-200/80 text-xs">
                                    <div className="flex flex-wrap items-center gap-2">
                                      {/* Alignment */}
                                      <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-slate-200 shadow-2xs">
                                        <button
                                          type="button"
                                          onClick={() => updateBlock(block.id, "align", "left")}
                                          className={`p-1.5 rounded-md transition-all ${block.align === "left" ? "bg-blue-50 text-[#1865F2] font-bold" : "text-slate-500 hover:bg-slate-100"}`}
                                          title="Align Left"
                                        >
                                          <AlignLeft className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => updateBlock(block.id, "align", "center")}
                                          className={`p-1.5 rounded-md transition-all ${block.align === "center" ? "bg-blue-50 text-[#1865F2] font-bold" : "text-slate-500 hover:bg-slate-100"}`}
                                          title="Align Center"
                                        >
                                          <AlignCenter className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => updateBlock(block.id, "align", "right")}
                                          className={`p-1.5 rounded-md transition-all ${block.align === "right" ? "bg-blue-50 text-[#1865F2] font-bold" : "text-slate-500 hover:bg-slate-100"}`}
                                          title="Align Right"
                                        >
                                          <AlignRight className="w-3.5 h-3.5" />
                                        </button>
                                      </div>

                                      {/* Size */}
                                      <div className="flex items-center gap-1.5">
                                        <span className="text-slate-500 font-semibold">Size:</span>
                                        <input
                                          type="text"
                                          value={block.size || "15px"}
                                          onChange={(e) => updateBlock(block.id, "size", e.target.value)}
                                          placeholder="15px"
                                          className="w-14 px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700"
                                        />
                                      </div>

                                      {/* Weight */}
                                      <div className="flex items-center gap-1.5">
                                        <span className="text-slate-500 font-semibold">Weight:</span>
                                        <select
                                          value={block.fontWeight || (block.bold ? "700" : "400")}
                                          onChange={(e) => updateBlock(block.id, "fontWeight", e.target.value)}
                                          className="px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700"
                                        >
                                          <option value="400">Regular (400)</option>
                                          <option value="600">SemiBold (600)</option>
                                          <option value="700">Bold (700)</option>
                                          <option value="800">ExtraBold (800)</option>
                                        </select>
                                      </div>

                                      {/* Bold & Italic */}
                                      <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-slate-200 shadow-2xs">
                                        <button
                                          type="button"
                                          onClick={() => updateBlock(block.id, "bold", !block.bold)}
                                          className={`px-2 py-0.5 rounded-md text-xs font-bold ${block.bold ? "bg-[#1865F2] text-white" : "text-slate-600 hover:bg-slate-100"}`}
                                        >
                                          B
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => updateBlock(block.id, "italic", !block.italic)}
                                          className={`px-2 py-0.5 rounded-md text-xs font-bold italic ${block.italic ? "bg-[#1865F2] text-white" : "text-slate-600 hover:bg-slate-100"}`}
                                        >
                                          I
                                        </button>
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-3">
                                      {/* Text Color */}
                                      <div className="flex items-center gap-1.5">
                                        <span className="text-slate-500 font-semibold">Text:</span>
                                        <input
                                          type="color"
                                          value={block.color || "#334155"}
                                          onChange={(e) => updateBlock(block.id, "color", e.target.value)}
                                          className="w-6 h-6 rounded-md border border-slate-200 cursor-pointer p-0.5 bg-white"
                                        />
                                      </div>
                                      {/* Background Color */}
                                      <div className="flex items-center gap-1.5">
                                        <span className="text-slate-500 font-semibold">Bg:</span>
                                        <input
                                          type="color"
                                          value={block.bgColor || "#f8fafc"}
                                          onChange={(e) => updateBlock(block.id, "bgColor", e.target.value)}
                                          className="w-6 h-6 rounded-md border border-slate-200 cursor-pointer p-0.5 bg-white"
                                        />
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              )}

                              {/* BLOCK TYPE: SINGLE IMAGE WITH INTERACTIVE RESIZING */}
                              {block.type === "image" && (
                                <div className="space-y-4">
                                  {block.url ? (
                                    <div className="relative rounded-2xl border border-slate-200 p-3 bg-slate-50 flex items-center justify-between gap-4">
                                      <div className="flex items-center gap-3 min-w-0">
                                        <img
                                          src={block.url}
                                          alt="Uploaded asset"
                                          className="w-16 h-16 object-contain rounded-xl border border-slate-200 bg-white"
                                        />
                                        <div className="min-w-0">
                                          <p className="text-xs font-bold text-slate-800 truncate">{block.url}</p>
                                          <div className="flex items-center gap-3 mt-1.5">
                                            <button
                                              type="button"
                                              onClick={() => {
                                                setImagePickerState({
                                                  isOpen: true,
                                                  targetType: "block_single",
                                                  targetId: block.id,
                                                  targetLabel: "Single Image Block",
                                                });
                                              }}
                                              className="text-[11px] font-bold text-[#1865F2] hover:underline inline-flex items-center gap-1 cursor-pointer"
                                            >
                                              <Folder className="w-3 h-3" />
                                              <span>Choose from Uploaded</span>
                                            </button>
                                            <span className="text-slate-300">•</span>
                                            <button
                                              type="button"
                                              onClick={() => {
                                                setActiveUploadBlockId(block.id);
                                                blockFileInputRef.current?.click();
                                              }}
                                              className="text-[11px] font-bold text-slate-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
                                            >
                                              <RefreshCw className="w-3 h-3" />
                                              <span>Upload New</span>
                                            </button>
                                          </div>
                                        </div>
                                      </div>

                                      <button
                                        type="button"
                                        onClick={() => updateBlock(block.id, "url", "")}
                                        className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all"
                                        title="Remove Image"
                                      >
                                        <X className="w-4 h-4" />
                                      </button>
                                    </div>
                                  ) : (
                                    <div className="border-2 border-dashed border-blue-200/80 rounded-2xl p-6 text-center bg-white space-y-3">
                                      {uploadingBlockId === block.id ? (
                                        <div className="flex items-center justify-center gap-2 text-xs font-bold text-[#1865F2] py-4">
                                          <Loader2 className="w-4 h-4 animate-spin" />
                                          <span>Uploading image...</span>
                                        </div>
                                      ) : (
                                        <>
                                          <div
                                            onClick={() => {
                                              setActiveUploadBlockId(block.id);
                                              blockFileInputRef.current?.click();
                                            }}
                                            className="cursor-pointer hover:bg-blue-50/40 p-3 rounded-xl transition-all"
                                          >
                                            <Upload className="w-6 h-6 text-[#1865F2] mx-auto mb-1.5" />
                                            <p className="text-xs font-bold text-slate-800">Click to upload new image</p>
                                            <p className="text-[11px] text-slate-400 mt-0.5">PNG, JPG, WEBP, GIF (up to 20MB)</p>
                                          </div>
                                          <div className="flex items-center gap-2 justify-center">
                                            <div className="h-px bg-slate-200 flex-1 max-w-[80px]" />
                                            <span className="text-[10px] uppercase font-bold text-slate-400">or</span>
                                            <div className="h-px bg-slate-200 flex-1 max-w-[80px]" />
                                          </div>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setImagePickerState({
                                                isOpen: true,
                                                targetType: "block_single",
                                                targetId: block.id,
                                                targetLabel: "Single Image Block",
                                              });
                                            }}
                                            className="px-4 py-2 bg-blue-50 hover:bg-blue-100 text-[#1865F2] text-xs font-bold rounded-xl transition-all inline-flex items-center gap-1.5 cursor-pointer"
                                          >
                                            <Folder className="w-3.5 h-3.5" />
                                            <span>Choose from Already Uploaded Images</span>
                                          </button>
                                        </>
                                      )}
                                    </div>
                                  )}

                                  {/* Interactive Sizing & Dimension Controls */}
                                  <div className="p-3.5 bg-slate-50/80 rounded-xl border border-slate-200/80 space-y-3">
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                      <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                                        <Sliders className="w-3.5 h-3.5 text-[#1865F2]" />
                                        <span>Image Width & Sizing Control:</span>
                                      </span>
                                      <span className="text-xs font-mono font-extrabold text-[#1865F2] bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-100">
                                        {block.width || "100%"}
                                      </span>
                                    </div>

                                    {/* Visual Width Pill Presets */}
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      {["25%", "40%", "50%", "60%", "75%", "80%", "100%"].map((pct) => {
                                        const isSelected = (block.width || "100%") === pct;
                                        return (
                                          <button
                                            key={pct}
                                            type="button"
                                            onClick={() => updateBlock(block.id, "width", pct)}
                                            className={`px-2.5 py-1 text-xs font-bold rounded-lg border transition-all cursor-pointer ${
                                              isSelected
                                                ? "bg-[#1865F2] text-white border-[#1865F2] shadow-2xs"
                                                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
                                            }`}
                                          >
                                            {pct}
                                          </button>
                                        );
                                      })}
                                    </div>

                                    {/* Width Range Slider */}
                                    <div className="pt-1">
                                      <input
                                        type="range"
                                        min="15"
                                        max="100"
                                        step="5"
                                        value={parseInt((block.width || "100%").replace("%", ""), 10) || 100}
                                        onChange={(e) => updateBlock(block.id, "width", `${e.target.value}%`)}
                                        className="w-full accent-[#1865F2] cursor-pointer"
                                      />
                                    </div>

                                    {/* Alignment, Section Gap & Caption Grid */}
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
                                      <div>
                                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                                          Alignment:
                                        </label>
                                        <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-slate-200 shadow-2xs">
                                          <button
                                            type="button"
                                            onClick={() => updateBlock(block.id, "align", "left")}
                                            className={`flex-1 py-1 rounded text-center flex items-center justify-center ${block.align === "left" ? "bg-blue-50 text-[#1865F2] font-bold" : "text-slate-400"}`}
                                          >
                                            <AlignLeft className="w-3.5 h-3.5" />
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => updateBlock(block.id, "align", "center")}
                                            className={`flex-1 py-1 rounded text-center flex items-center justify-center ${block.align === "center" || !block.align ? "bg-blue-50 text-[#1865F2] font-bold" : "text-slate-400"}`}
                                          >
                                            <AlignCenter className="w-3.5 h-3.5" />
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => updateBlock(block.id, "align", "right")}
                                            className={`flex-1 py-1 rounded text-center flex items-center justify-center ${block.align === "right" ? "bg-blue-50 text-[#1865F2] font-bold" : "text-slate-400"}`}
                                          >
                                            <AlignRight className="w-3.5 h-3.5" />
                                          </button>
                                        </div>
                                      </div>

                                      <div>
                                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                                          Section Gap (supports -px):
                                        </label>
                                        <input
                                          type="text"
                                          value={block.margin || "16px"}
                                          onChange={(e) => updateBlock(block.id, "margin", e.target.value)}
                                          placeholder="e.g. 16px, -20px"
                                          className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700"
                                        />
                                      </div>

                                      <div>
                                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                                          Optional Caption:
                                        </label>
                                        <input
                                          type="text"
                                          value={block.caption || ""}
                                          onChange={(e) => updateBlock(block.id, "caption", e.target.value)}
                                          placeholder="e.g. Robotics in action"
                                          className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                                        />
                                      </div>
                                    </div>

                                    {/* Destination Link URL */}
                                    <div className="pt-1">
                                      <label className="block text-[11px] font-semibold text-[#1865F2] mb-1 flex items-center gap-1">
                                        <Link className="w-3 h-3 text-[#1865F2]" />
                                        <span>Click Navigation URL (Opens when parents tap image):</span>
                                      </label>
                                      <input
                                        type="text"
                                        value={block.linkUrl || ""}
                                        onChange={(e) => updateBlock(block.id, "linkUrl", e.target.value)}
                                        placeholder="https://levelUpschool.com/camps/"
                                        className="w-full px-3 py-1.5 bg-blue-50/50 border border-blue-200 rounded-lg text-xs font-medium text-blue-900 focus:bg-white"
                                      />
                                    </div>
                                  </div>
                                </div>
                              )}

                              {/* BLOCK TYPE: 2-COLUMN DUAL SIDE-BY-SIDE IMAGES */}
                              {block.type === "dual_image" && (
                                <div className="space-y-4">
                                  {/* Visual Column Ratio Selector */}
                                  <div className="p-3.5 bg-sky-50/60 rounded-xl border border-sky-200/80 space-y-2.5">
                                    <div className="flex items-center justify-between">
                                      <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                                        <LayoutTemplate className="w-3.5 h-3.5 text-sky-700" />
                                        <span>Column Width Ratio Split:</span>
                                      </span>
                                      <span className="text-xs font-mono font-extrabold text-sky-800 bg-sky-100/80 px-2 py-0.5 rounded-full">
                                        {block.ratio || "50/50"}
                                      </span>
                                    </div>

                                    {/* Quick Ratio Presets */}
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                                      {[
                                        { label: "50 / 50 (Equal)", value: "50/50" },
                                        { label: "60 / 40 (Left Focus)", value: "60/40" },
                                        { label: "40 / 60 (Right Focus)", value: "40/60" },
                                        { label: "70 / 30 (Wide Left)", value: "70/30" },
                                        { label: "30 / 70 (Wide Right)", value: "30/70" },
                                        { label: "80 / 20", value: "80/20" },
                                        { label: "20 / 80", value: "20/80" },
                                      ].map((r) => {
                                        const isSelected = (block.ratio || "50/50") === r.value;
                                        return (
                                          <button
                                            key={r.value}
                                            type="button"
                                            onClick={() => updateBlock(block.id, "ratio", r.value)}
                                            className={`px-2 py-1.5 text-[11px] font-bold rounded-lg border transition-all text-left flex flex-col cursor-pointer ${
                                              isSelected
                                                ? "bg-sky-600 text-white border-sky-600 shadow-2xs"
                                                : "bg-white text-slate-700 border-sky-200/80 hover:bg-sky-100/50"
                                            }`}
                                          >
                                            <span>{r.label}</span>
                                          </button>
                                        );
                                      })}
                                    </div>

                                    {/* Visual Distribution Proportional Bar */}
                                    {(() => {
                                      const parts = (block.ratio || "50/50").split("/").map((p) => parseInt(p, 10) || 50);
                                      const leftW = parts[0] || 50;
                                      const rightW = parts[1] || 50;
                                      return (
                                        <div className="w-full h-3 bg-white rounded-full border border-sky-200 overflow-hidden flex">
                                          <div
                                            style={{ width: `${leftW}%` }}
                                            className="h-full bg-sky-500 transition-all duration-200"
                                            title={`Left Column: ${leftW}%`}
                                          />
                                          <div
                                            style={{ width: `${rightW}%` }}
                                            className="h-full bg-blue-600 transition-all duration-200"
                                            title={`Right Column: ${rightW}%`}
                                          />
                                        </div>
                                      );
                                    })()}
                                  </div>

                                  {/* 2 Column Image Upload Targets */}
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    {/* Left Column Box */}
                                    <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5">
                                      <span className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                                        Left Column Image
                                      </span>
                                      {block.leftUrl ? (
                                        <div className="relative flex items-center gap-3 bg-white p-2 rounded-xl border border-slate-200">
                                          <img src={block.leftUrl} alt="Left side" className="w-14 h-14 object-cover rounded-lg border" />
                                          <div className="min-w-0 flex-1 space-y-1">
                                            <p className="text-[11px] font-bold text-slate-800 truncate">{block.leftUrl}</p>
                                            <div className="flex items-center gap-2">
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  setActiveUploadBlockId(`${block.id}_left`);
                                                  blockFileInputRef.current?.click();
                                                }}
                                                className="text-[10px] font-bold text-[#1865F2] hover:underline cursor-pointer"
                                              >
                                                Upload New
                                              </button>
                                              <span className="text-slate-300">•</span>
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  setImagePickerState({
                                                    isOpen: true,
                                                    targetType: "block_left",
                                                    targetId: block.id,
                                                    targetLabel: "Left Column Image",
                                                  });
                                                }}
                                                className="text-[10px] font-bold text-slate-600 hover:text-[#1865F2] hover:underline cursor-pointer flex items-center gap-1"
                                              >
                                                <Folder className="w-2.5 h-2.5" />
                                                <span>Choose Uploaded</span>
                                              </button>
                                            </div>
                                          </div>
                                        </div>
                                      ) : (
                                        <div className="space-y-2">
                                          <div
                                            onClick={() => {
                                              setActiveUploadBlockId(`${block.id}_left`);
                                              blockFileInputRef.current?.click();
                                            }}
                                            className="border-2 border-dashed border-slate-300 rounded-xl p-3 text-center cursor-pointer hover:border-[#1865F2] hover:bg-blue-50/30 transition-all bg-white"
                                          >
                                            <Upload className="w-4 h-4 text-[#1865F2] mx-auto mb-1" />
                                            <p className="text-[11px] font-bold text-slate-700">Upload Left Image</p>
                                          </div>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setImagePickerState({
                                                isOpen: true,
                                                targetType: "block_left",
                                                targetId: block.id,
                                                targetLabel: "Left Column Image",
                                              });
                                            }}
                                            className="w-full py-1.5 bg-blue-50 hover:bg-blue-100 text-[#1865F2] text-[11px] font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer border border-blue-200/50"
                                          >
                                            <Folder className="w-3 h-3" />
                                            <span>Choose from Uploaded</span>
                                          </button>
                                        </div>
                                      )}
                                      <input
                                        type="text"
                                        value={block.leftCaption || ""}
                                        onChange={(e) => updateBlock(block.id, "leftCaption", e.target.value)}
                                        placeholder="Optional Left Caption..."
                                        className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                                      />
                                      <input
                                        type="text"
                                        value={block.leftLinkUrl || ""}
                                        onChange={(e) => updateBlock(block.id, "leftLinkUrl", e.target.value)}
                                        placeholder="🔗 Left Click Link URL"
                                        className="w-full px-2.5 py-1.5 bg-blue-50/40 border border-blue-200 rounded-lg text-xs text-blue-900 font-medium"
                                      />
                                    </div>

                                    {/* Right Column Box */}
                                    <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5">
                                      <span className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                                        Right Column Image
                                      </span>
                                      {block.rightUrl ? (
                                        <div className="relative flex items-center gap-3 bg-white p-2 rounded-xl border border-slate-200">
                                          <img src={block.rightUrl} alt="Right side" className="w-14 h-14 object-cover rounded-lg border" />
                                          <div className="min-w-0 flex-1 space-y-1">
                                            <p className="text-[11px] font-bold text-slate-800 truncate">{block.rightUrl}</p>
                                            <div className="flex items-center gap-2">
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  setActiveUploadBlockId(`${block.id}_right`);
                                                  blockFileInputRef.current?.click();
                                                }}
                                                className="text-[10px] font-bold text-[#1865F2] hover:underline cursor-pointer"
                                              >
                                                Upload New
                                              </button>
                                              <span className="text-slate-300">•</span>
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  setImagePickerState({
                                                    isOpen: true,
                                                    targetType: "block_right",
                                                    targetId: block.id,
                                                    targetLabel: "Right Column Image",
                                                  });
                                                }}
                                                className="text-[10px] font-bold text-slate-600 hover:text-[#1865F2] hover:underline cursor-pointer flex items-center gap-1"
                                              >
                                                <Folder className="w-2.5 h-2.5" />
                                                <span>Choose Uploaded</span>
                                              </button>
                                            </div>
                                          </div>
                                        </div>
                                      ) : (
                                        <div className="space-y-2">
                                          <div
                                            onClick={() => {
                                              setActiveUploadBlockId(`${block.id}_right`);
                                              blockFileInputRef.current?.click();
                                            }}
                                            className="border-2 border-dashed border-slate-300 rounded-xl p-3 text-center cursor-pointer hover:border-[#1865F2] hover:bg-blue-50/30 transition-all bg-white"
                                          >
                                            <Upload className="w-4 h-4 text-[#1865F2] mx-auto mb-1" />
                                            <p className="text-[11px] font-bold text-slate-700">Upload Right Image</p>
                                          </div>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setImagePickerState({
                                                isOpen: true,
                                                targetType: "block_right",
                                                targetId: block.id,
                                                targetLabel: "Right Column Image",
                                              });
                                            }}
                                            className="w-full py-1.5 bg-blue-50 hover:bg-blue-100 text-[#1865F2] text-[11px] font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer border border-blue-200/50"
                                          >
                                            <Folder className="w-3 h-3" />
                                            <span>Choose from Uploaded</span>
                                          </button>
                                        </div>
                                      )}
                                      <input
                                        type="text"
                                        value={block.rightCaption || ""}
                                        onChange={(e) => updateBlock(block.id, "rightCaption", e.target.value)}
                                        placeholder="Optional Right Caption..."
                                        className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                                      />
                                      <input
                                        type="text"
                                        value={block.rightLinkUrl || ""}
                                        onChange={(e) => updateBlock(block.id, "rightLinkUrl", e.target.value)}
                                        placeholder="🔗 Right Click Link URL"
                                        className="w-full px-2.5 py-1.5 bg-blue-50/40 border border-blue-200 rounded-lg text-xs text-blue-900 font-medium"
                                      />
                                    </div>
                                  </div>

                                  {/* Spacing & Gap Controls */}
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
                                    <div>
                                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                                        Horizontal Gap Between Images:
                                      </label>
                                      <input
                                        type="text"
                                        value={block.gap || "16px"}
                                        onChange={(e) => updateBlock(block.id, "gap", e.target.value)}
                                        placeholder="16px"
                                        className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                                        Section Gap Below Row:
                                      </label>
                                      <input
                                        type="text"
                                        value={block.margin || "16px"}
                                        onChange={(e) => updateBlock(block.id, "margin", e.target.value)}
                                        placeholder="16px"
                                        className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700"
                                      />
                                    </div>
                                  </div>
                                </div>
                              )}

                              {/* BLOCK TYPE: IMAGE ON ONE SIDE & TEXT ON THE OTHER (NEW ✨) */}
                              {block.type === "text_image" && (
                                <div className="space-y-4">
                                  {/* Layout Direction Selector */}
                                  <div className="p-3.5 bg-indigo-50/70 rounded-xl border border-indigo-200/80 space-y-3">
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                      <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                                        <ArrowLeftRight className="w-3.5 h-3.5 text-indigo-600" />
                                        <span>Column Alignment & Layout Direction:</span>
                                      </span>
                                      <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-indigo-200">
                                        <button
                                          type="button"
                                          onClick={() => updateBlock(block.id, "layout", "image_left")}
                                          className={`px-2.5 py-1 rounded text-xs font-bold transition-all flex items-center gap-1.5 ${
                                            (block.layout || "image_left") === "image_left"
                                              ? "bg-indigo-600 text-white shadow-2xs"
                                              : "text-slate-600 hover:bg-slate-100"
                                          }`}
                                        >
                                          <span>🖼️ Image Left ➔ ✍️ Text Right</span>
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => updateBlock(block.id, "layout", "image_right")}
                                          className={`px-2.5 py-1 rounded text-xs font-bold transition-all flex items-center gap-1.5 ${
                                            block.layout === "image_right"
                                              ? "bg-indigo-600 text-white shadow-2xs"
                                              : "text-slate-600 hover:bg-slate-100"
                                          }`}
                                        >
                                          <span>✍️ Text Left ➔ 🖼️ Image Right</span>
                                        </button>
                                      </div>
                                    </div>

                                    {/* Ratio Split Presets */}
                                    <div className="space-y-1.5">
                                      <div className="flex items-center justify-between text-xs">
                                        <span className="font-semibold text-slate-600">Column Width Ratio:</span>
                                        <span className="font-mono font-bold text-indigo-700">{block.ratio || "50/50"}</span>
                                      </div>
                                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                                        {[
                                          { label: "50 / 50 (Equal)", value: "50/50" },
                                          { label: "60 / 40 (Left Dominant)", value: "60/40" },
                                          { label: "40 / 60 (Right Dominant)", value: "40/60" },
                                          { label: "70 / 30 (Wide Left)", value: "70/30" },
                                          { label: "30 / 70 (Wide Right)", value: "30/70" },
                                        ].map((r) => {
                                          const isSelected = (block.ratio || "50/50") === r.value;
                                          return (
                                            <button
                                              key={r.value}
                                              type="button"
                                              onClick={() => updateBlock(block.id, "ratio", r.value)}
                                              className={`px-2 py-1 text-[11px] font-bold rounded-lg border transition-all text-center cursor-pointer ${
                                                isSelected
                                                  ? "bg-indigo-600 text-white border-indigo-600 shadow-2xs"
                                                  : "bg-white text-slate-700 border-indigo-200/80 hover:bg-indigo-100/50"
                                              }`}
                                            >
                                              {r.label}
                                            </button>
                                          );
                                        })}
                                      </div>
                                    </div>

                                    {/* Vertical Alignment */}
                                    <div className="flex items-center gap-2 pt-1">
                                      <span className="text-[11px] font-semibold text-slate-600">Vertical Alignment:</span>
                                      <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-indigo-200">
                                        {["top", "middle", "bottom"].map((v) => (
                                          <button
                                            key={v}
                                            type="button"
                                            onClick={() => updateBlock(block.id, "verticalAlign", v)}
                                            className={`px-2 py-0.5 rounded text-[11px] font-bold capitalize ${
                                              (block.verticalAlign || "middle") === v
                                                ? "bg-indigo-600 text-white"
                                                : "text-slate-600 hover:bg-slate-100"
                                            }`}
                                          >
                                            {v}
                                          </button>
                                        ))}
                                      </div>
                                    </div>
                                  </div>

                                  {/* Side by Side Editor: Image Box & Text Box */}
                                  <div className={`grid grid-cols-1 sm:grid-cols-2 gap-4 ${
                                    block.layout === "image_right" ? "sm:grid-flow-dense" : ""
                                  }`}>
                                    {/* Image Column Box */}
                                    <div className={`p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5 ${
                                      block.layout === "image_right" ? "sm:col-start-2" : "sm:col-start-1"
                                    }`}>
                                      <span className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                                        Image Section
                                      </span>
                                      {block.imageUrl ? (
                                        <div className="relative flex items-center gap-3 bg-white p-2 rounded-xl border border-slate-200">
                                          <img src={block.imageUrl} alt="Side asset" className="w-16 h-16 object-cover rounded-lg border" />
                                          <div className="min-w-0 flex-1 space-y-1">
                                            <p className="text-[11px] font-bold text-slate-800 truncate">{block.imageUrl}</p>
                                            <div className="flex items-center gap-2">
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  setActiveUploadBlockId(`${block.id}_imgtext`);
                                                  blockFileInputRef.current?.click();
                                                }}
                                                className="text-[10px] font-bold text-[#1865F2] hover:underline cursor-pointer"
                                              >
                                                Upload New
                                              </button>
                                              <span className="text-slate-300">•</span>
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  setImagePickerState({
                                                    isOpen: true,
                                                    targetType: "block_imgtext",
                                                    targetId: block.id,
                                                    targetLabel: "Image & Text Block",
                                                  });
                                                }}
                                                className="text-[10px] font-bold text-slate-600 hover:text-[#1865F2] hover:underline cursor-pointer flex items-center gap-1"
                                              >
                                                <Folder className="w-2.5 h-2.5" />
                                                <span>Choose Uploaded</span>
                                              </button>
                                            </div>
                                          </div>
                                        </div>
                                      ) : (
                                        <div className="space-y-2">
                                          <div
                                            onClick={() => {
                                              setActiveUploadBlockId(`${block.id}_imgtext`);
                                              blockFileInputRef.current?.click();
                                            }}
                                            className="border-2 border-dashed border-slate-300 rounded-xl p-3 text-center cursor-pointer hover:border-[#1865F2] hover:bg-blue-50/30 transition-all bg-white"
                                          >
                                            <Upload className="w-5 h-5 text-[#1865F2] mx-auto mb-1" />
                                            <p className="text-xs font-bold text-slate-700">Upload Image</p>
                                            <p className="text-[10px] text-slate-400">PNG, JPG, WEBP</p>
                                          </div>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setImagePickerState({
                                                isOpen: true,
                                                targetType: "block_imgtext",
                                                targetId: block.id,
                                                targetLabel: "Image & Text Block",
                                              });
                                            }}
                                            className="w-full py-1.5 bg-blue-50 hover:bg-blue-100 text-[#1865F2] text-[11px] font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer border border-blue-200/50"
                                          >
                                            <Folder className="w-3 h-3" />
                                            <span>Choose from Uploaded</span>
                                          </button>
                                        </div>
                                      )}
                                      <input
                                        type="text"
                                        value={block.caption || ""}
                                        onChange={(e) => updateBlock(block.id, "caption", e.target.value)}
                                        placeholder="Optional caption below image..."
                                        className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                                      />
                                      <input
                                        type="text"
                                        value={block.linkUrl || ""}
                                        onChange={(e) => updateBlock(block.id, "linkUrl", e.target.value)}
                                        placeholder="🔗 Destination Click URL (https://...)"
                                        className="w-full px-2.5 py-1.5 bg-blue-50/40 border border-blue-200 rounded-lg text-xs text-blue-900 font-medium"
                                      />
                                    </div>

                                    {/* Text Column Box */}
                                    <div className={`p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5 ${
                                      block.layout === "image_right" ? "sm:col-start-1" : "sm:col-start-2"
                                    }`}>
                                      <span className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                                        Text Content & Formatting
                                      </span>
                                      <textarea
                                        rows={4}
                                        value={block.content || ""}
                                        onChange={(e) => updateBlock(block.id, "content", e.target.value)}
                                        placeholder="Enter side paragraph or bullet points here..."
                                        style={{
                                          fontSize: block.size || "15px",
                                          color: block.color || "#334155",
                                          textAlign: block.align || "left",
                                          fontWeight: block.bold ? "700" : "400",
                                          fontStyle: block.italic ? "italic" : "normal",
                                        }}
                                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-[#1865F2]/20 focus:border-[#1865F2] transition-all resize-y"
                                      />

                                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1">
                                        <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-slate-200 shadow-2xs">
                                          <button
                                            type="button"
                                            onClick={() => updateBlock(block.id, "align", "left")}
                                            className={`p-1 rounded ${block.align === "left" || !block.align ? "bg-blue-50 text-[#1865F2] font-bold" : "text-slate-400"}`}
                                          >
                                            <AlignLeft className="w-3 h-3" />
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => updateBlock(block.id, "align", "center")}
                                            className={`p-1 rounded ${block.align === "center" ? "bg-blue-50 text-[#1865F2] font-bold" : "text-slate-400"}`}
                                          >
                                            <AlignCenter className="w-3 h-3" />
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => updateBlock(block.id, "align", "right")}
                                            className={`p-1 rounded ${block.align === "right" ? "bg-blue-50 text-[#1865F2] font-bold" : "text-slate-400"}`}
                                          >
                                            <AlignRight className="w-3 h-3" />
                                          </button>
                                        </div>

                                        <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-slate-200 shadow-2xs">
                                          <button
                                            type="button"
                                            onClick={() => updateBlock(block.id, "bold", !block.bold)}
                                            className={`px-2 py-0.5 rounded text-xs font-bold ${block.bold ? "bg-indigo-600 text-white" : "text-slate-600"}`}
                                          >
                                            B
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => updateBlock(block.id, "italic", !block.italic)}
                                            className={`px-2 py-0.5 rounded text-xs font-bold italic ${block.italic ? "bg-indigo-600 text-white" : "text-slate-600"}`}
                                          >
                                            I
                                          </button>
                                        </div>

                                        <div className="flex items-center gap-2">
                                          <div className="flex items-center gap-1">
                                            <span className="text-[10px] font-semibold text-slate-500">Color:</span>
                                            <input
                                              type="color"
                                              value={block.color || "#334155"}
                                              onChange={(e) => updateBlock(block.id, "color", e.target.value)}
                                              className="w-5 h-5 rounded border border-slate-200 cursor-pointer p-0.5 bg-white"
                                            />
                                          </div>
                                          <div className="flex items-center gap-1">
                                            <span className="text-[10px] font-semibold text-slate-500">Bg:</span>
                                            <input
                                              type="color"
                                              value={block.bgColor || "#ffffff"}
                                              onChange={(e) => updateBlock(block.id, "bgColor", e.target.value)}
                                              className="w-5 h-5 rounded border border-slate-200 cursor-pointer p-0.5 bg-white"
                                            />
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  </div>

                                  {/* Horizontal & Section Gap */}
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
                                    <div>
                                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                                        Gap Between Image & Text:
                                      </label>
                                      <input
                                        type="text"
                                        value={block.gap || "16px"}
                                        onChange={(e) => updateBlock(block.id, "gap", e.target.value)}
                                        placeholder="16px"
                                        className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                                        Section Gap Below:
                                      </label>
                                      <input
                                        type="text"
                                        value={block.margin || "16px"}
                                        onChange={(e) => updateBlock(block.id, "margin", e.target.value)}
                                        placeholder="16px"
                                        className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700"
                                      />
                                    </div>
                                  </div>
                                </div>
                              )}

                              {/* BLOCK TYPE: BUTTON */}
                              {block.type === "button" && (
                                <div className="space-y-3">
                                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                                    <div>
                                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                                        Button Label / Text:
                                      </label>
                                      <input
                                        type="text"
                                        value={block.text}
                                        onChange={(e) => updateBlock(block.id, "text", e.target.value)}
                                        placeholder="e.g. Register for Summer Camp"
                                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 focus:bg-white"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                                        Destination Link URL:
                                      </label>
                                      <input
                                        type="url"
                                        value={block.url}
                                        onChange={(e) => updateBlock(block.id, "url", e.target.value)}
                                        placeholder="https://levelUpschool.com/camps/"
                                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:bg-white"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                                        Button Color:
                                      </label>
                                      <div className="flex items-center gap-1.5 pt-0.5">
                                        {[
                                          { name: "LevelUp Academy Blue", color: "#1865F2" },
                                          { name: "Emerald Green", color: "#059669" },
                                          { name: "Warm Orange", color: "#EA580C" },
                                          { name: "Royal Purple", color: "#7C3AED" },
                                          { name: "Dark Slate", color: "#0F172A" },
                                        ].map((preset) => (
                                          <button
                                            key={preset.color}
                                            type="button"
                                            onClick={() => updateBlock(block.id, "bg_color", preset.color)}
                                            className={`w-6 h-6 rounded-full border border-slate-200 transition-all ${
                                              (block.bg_color || "#1865F2").toLowerCase() === preset.color.toLowerCase()
                                                ? "ring-2 ring-offset-1 ring-[#1865F2] scale-110"
                                                : "hover:scale-105 opacity-85"
                                            }`}
                                            style={{ backgroundColor: preset.color }}
                                            title={preset.name}
                                          />
                                        ))}
                                        <input
                                          type="color"
                                          value={block.bg_color || "#1865F2"}
                                          onChange={(e) => updateBlock(block.id, "bg_color", e.target.value)}
                                          className="w-7 h-7 rounded-lg border border-slate-200 cursor-pointer p-0.5 bg-white shadow-2xs ml-1"
                                          title="Custom Color"
                                        />
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              )}

                              {/* BLOCK TYPE: DIVIDER */}
                              {block.type === "divider" && (
                                <div className="py-2 text-center text-xs text-slate-400 italic">
                                  — Horizontal Line Divider —
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* MODE 2: QUICK POSTER */}
            {mode === "simple" && (
              <div className="space-y-4 bg-slate-50/60 border border-slate-200/80 p-5 rounded-2xl">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Intro Greeting / Message Text (Optional)
                  </label>
                  <textarea
                    rows={3}
                    value={bodyText}
                    onChange={(e) => setBodyText(e.target.value)}
                    placeholder="e.g. Join us for exciting robotics and coding camps this summer!"
                    className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1865F2]/20 focus:border-[#1865F2] transition-all resize-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Promotional Poster Image <span className="text-rose-500">*</span>
                  </label>

                  {previewUrl ? (
                    <div className="relative rounded-2xl border border-slate-200 p-4 bg-white flex items-center justify-between gap-4">
                      <div className="flex items-center gap-4 min-w-0">
                        <img
                          src={previewUrl}
                          alt="Poster preview"
                          className="w-20 h-24 object-cover rounded-lg border border-slate-200 shadow-sm shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-800 truncate">{posterFile?.name}</p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {posterFile?.size ? `${(posterFile.size / 1024 / 1024).toFixed(2)} MB • ` : ""}{posterFile?.type || "Image"}
                          </p>
                          <span className="inline-flex items-center gap-1 mt-2 text-[11px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md">
                            <Sparkles className="w-3 h-3" /> Ready to Broadcast
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setImagePickerState({
                              isOpen: true,
                              targetType: "poster_quick",
                              targetId: "poster",
                              targetLabel: "Promotional Poster Image",
                            });
                          }}
                          className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-[#1865F2] text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer border border-blue-200/60"
                        >
                          <Folder className="w-3.5 h-3.5" />
                          <span>Choose Other</span>
                        </button>
                        <button
                          type="button"
                          onClick={removePoster}
                          className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-all shrink-0"
                          title="Remove poster"
                        >
                          <X className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div
                        onDrop={handleDrop}
                        onDragOver={(e) => e.preventDefault()}
                        onClick={() => fileInputRef.current?.click()}
                        className="border-2 border-dashed border-slate-200 hover:border-[#1865F2] rounded-2xl p-6 text-center cursor-pointer hover:bg-blue-50/20 bg-white transition-all group flex flex-col items-center justify-center min-h-[160px]"
                      >
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleFileChange(e.target.files[0])}
                          className="hidden"
                        />
                        <div className="w-11 h-11 rounded-2xl bg-blue-50 text-[#1865F2] flex items-center justify-center mx-auto mb-2 group-hover:scale-105 transition-transform shadow-2xs">
                          <Upload className="w-5 h-5" />
                        </div>
                        <p className="text-xs font-bold text-slate-800">
                          Upload New Poster
                        </p>
                        <p className="text-[11px] text-slate-400 mt-1">
                          Drag & drop or click (PNG, JPG, WEBP)
                        </p>
                      </div>

                      <div
                        onClick={() => {
                          setImagePickerState({
                            isOpen: true,
                            targetType: "poster_quick",
                            targetId: "poster",
                            targetLabel: "Promotional Poster Image",
                          });
                        }}
                        className="border-2 border-dashed border-blue-200 hover:border-[#1865F2] rounded-2xl p-6 text-center cursor-pointer bg-blue-50/30 hover:bg-blue-50/60 transition-all group flex flex-col items-center justify-center min-h-[160px]"
                      >
                        <div className="w-11 h-11 rounded-2xl bg-white text-[#1865F2] border border-blue-200/60 flex items-center justify-center mx-auto mb-2 group-hover:scale-105 transition-transform shadow-2xs">
                          <Folder className="w-5 h-5" />
                        </div>
                        <p className="text-xs font-bold text-[#1865F2]">
                          Choose from Library
                        </p>
                        <p className="text-[11px] text-slate-500 mt-1">
                          Pick from previously uploaded posters
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Enrollment Link / CTA Button URL (Optional)
                  </label>
                  <input
                    type="url"
                    value={ctaUrl}
                    onChange={(e) => setCtaUrl(e.target.value)}
                    placeholder="https://levelUpschool.com/camps/"
                    className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1865F2]/20 focus:border-[#1865F2] transition-all"
                  />
                </div>
              </div>
            )}

            {/* MODE 3: CUSTOM HTML */}
            {mode === "html" && (
              <div className="space-y-6 bg-slate-50/60 border border-slate-200/80 p-5 rounded-2xl">
                <div>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                        Custom Email HTML Template <span className="text-rose-500">*</span>
                      </label>
                      <span className="text-[11px] font-semibold text-slate-500 bg-slate-200/70 px-2 py-0.5 rounded-md">
                        {rawHtml ? `${rawHtml.split('\n').length} lines` : "0 lines"}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setIsFullHeightHtml(!isFullHeightHtml)}
                        className="text-xs font-bold text-slate-700 hover:text-[#1865F2] bg-white border border-slate-200 hover:border-slate-300 px-2.5 py-1 rounded-lg flex items-center gap-1.5 transition-all shadow-2xs cursor-pointer shrink-0"
                        title={isFullHeightHtml ? "Switch to compact height" : "Expand to full height"}
                      >
                        <Maximize2 className="w-3.5 h-3.5 text-[#1865F2]" />
                        <span>{isFullHeightHtml ? "Compact View" : "Full Height View"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (rawHtml) {
                            navigator.clipboard.writeText(rawHtml);
                            alert("HTML code copied to clipboard!");
                          }
                        }}
                        className="text-xs font-bold text-slate-700 hover:text-[#1865F2] bg-white border border-slate-200 hover:border-slate-300 px-2.5 py-1 rounded-lg flex items-center gap-1.5 transition-all shadow-2xs cursor-pointer shrink-0"
                        title="Copy full HTML code to clipboard"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy HTML</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => htmlInputRef.current?.click()}
                        className="text-xs font-bold text-[#1865F2] hover:text-[#1151CA] bg-blue-50/80 border border-blue-200 hover:bg-blue-100 px-2.5 py-1 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload .html</span>
                      </button>

                      {activeTemplateId && activeTemplateId !== "__browser_draft__" ? (
                        <>
                          <button
                            type="button"
                            disabled={isSavingTemplate}
                            onClick={() => handleUpdateExistingTemplate(activeTemplateId)}
                            className="text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 px-2.5 py-1 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs shrink-0"
                            title={`Save edits directly to "${templates.find((t) => t.template_id === activeTemplateId || t.archetype_key === activeTemplateId)?.template_name || 'template'}" in database`}
                          >
                            {isSavingTemplate ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Save className="w-3.5 h-3.5" />
                            )}
                            <span>Update Template</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSaveActionType("new");
                              const cur = templates.find((t) => t.template_id === activeTemplateId || t.archetype_key === activeTemplateId);
                              setSaveTemplateName(`${cur?.template_name || subject || "Template"} (Copy)`);
                              setIsSaveModalOpen(true);
                            }}
                            className="text-xs font-bold text-slate-600 hover:text-slate-800 bg-white border border-slate-200 hover:bg-slate-50 px-2.5 py-1 rounded-lg flex items-center gap-1 transition-colors cursor-pointer shadow-2xs shrink-0"
                            title="Save as a new separate template preset"
                          >
                            <Bookmark className="w-3.5 h-3.5 text-slate-400" />
                            <span>Save as New...</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const cur = templates.find((t) => t.template_id === activeTemplateId || t.archetype_key === activeTemplateId);
                              if (cur) handleDeleteTemplate(cur);
                            }}
                            className="text-xs font-bold text-rose-600 hover:text-rose-700 bg-rose-50/70 border border-rose-200/80 hover:bg-rose-100/80 px-2 py-1 rounded-lg flex items-center gap-1 transition-colors cursor-pointer shadow-2xs shrink-0"
                            title="Delete this template from database"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                            <span>Delete</span>
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setSaveActionType("new");
                            setSaveTemplateName(subject || "");
                            setIsSaveModalOpen(true);
                          }}
                          className="text-xs font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 px-2.5 py-1 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs shrink-0"
                          title="Save HTML directly as a reusable preset template in backend"
                        >
                          <Bookmark className="w-3.5 h-3.5" />
                          <span>Save as Template</span>
                        </button>
                      )}
                      <input
                        ref={htmlInputRef}
                        type="file"
                        accept=".html,.htm"
                        onChange={handleHtmlFileUpload}
                        className="hidden"
                      />
                    </div>
                  </div>

                  {/* Save Template Success Notification */}
                  {saveSuccessMsg && (
                    <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-bold flex items-center justify-between gap-2 shadow-2xs">
                      <div className="flex items-center gap-2">
                        <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>{saveSuccessMsg}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSaveSuccessMsg("")}
                        className="text-emerald-500 hover:text-emerald-700 text-xs font-bold cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  {/* Browser LocalStorage Auto-Saved Draft Alert */}
                  {hasUnsavedDraft && (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 shadow-2xs">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse shrink-0"></span>
                        <span>
                          {activeTemplateId && activeTemplateId !== "__browser_draft__" ? (
                            <>
                              <strong>Unsaved Changes:</strong> You have edited &ldquo;{templates.find((t) => t.template_id === activeTemplateId || t.archetype_key === activeTemplateId)?.template_name || "this template"}&rdquo; (auto-saved in browser). Click <strong>Update Template</strong> to save to database.
                            </>
                          ) : (
                            <>
                              <strong>Unsaved Browser Draft:</strong> Auto-cached in browser
                              {draftTimestamp && ` (${new Date(draftTimestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`}
                              &nbsp;&mdash; not yet saved to backend templates!
                            </>
                          )}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {(!activeTemplateId || activeTemplateId === "__browser_draft__") && (
                          <button
                            type="button"
                            onClick={handleRestoreDraft}
                            className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-bold text-xs shadow-xs transition-colors cursor-pointer"
                          >
                            Restore Draft
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            if (activeTemplateId && activeTemplateId !== "__browser_draft__") {
                              handleUpdateExistingTemplate(activeTemplateId);
                            } else {
                              setSaveActionType("new");
                              setSaveTemplateName(subject || "");
                              setIsSaveModalOpen(true);
                            }
                          }}
                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-xs shadow-xs transition-colors cursor-pointer"
                        >
                          {activeTemplateId && activeTemplateId !== "__browser_draft__" ? "Update Template" : "Save as Template"}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (activeTemplateId && activeTemplateId !== "__browser_draft__") {
                              const baseline = loadedTemplateBaselineRef.current;
                              if (baseline.rawHtml) setRawHtml(baseline.rawHtml);
                              if (baseline.subject) setSubject(baseline.subject);
                              if (baseline.ctaUrl) setCtaUrl(baseline.ctaUrl);
                              handleDiscardDraft();
                            } else {
                              handleDiscardDraft();
                            }
                          }}
                          className="px-2 py-1 text-slate-500 hover:text-rose-600 font-semibold text-xs transition-colors cursor-pointer"
                        >
                          {activeTemplateId && activeTemplateId !== "__browser_draft__" ? "Revert Changes" : "Discard"}
                        </button>
                      </div>
                    </div>
                  )}

                  <textarea
                    value={rawHtml}
                    onChange={(e) => setRawHtml(e.target.value)}
                    placeholder="Paste or upload your HTML digital poster code here..."
                    className={`w-full px-4 py-3 bg-slate-900 text-slate-100 font-mono text-xs border border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1865F2] transition-all resize-y leading-relaxed shadow-inner ${
                      isFullHeightHtml ? "min-h-[680px] h-[720px]" : "min-h-[260px] h-[280px]"
                    }`}
                  />
                </div>

                {/* Detected Images in Template (Select Tag & Swap with Uploaded or New Image) */}
                {detectedHtmlImages.length > 0 && (() => {
                  const remoteImagesCount = detectedHtmlImages.filter((img) => isRemoteImageUrl(img.src)).length;
                  return (
                    <div className="p-3.5 sm:p-4 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-3 overflow-hidden">
                      <div className="space-y-2 pb-2.5 border-b border-slate-100">
                        <div className="flex flex-col min-[520px]:flex-row min-[520px]:items-center justify-between gap-2.5">
                          <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 uppercase tracking-wider">
                              <ImageIcon className="w-4 h-4 text-[#1865F2] shrink-0" />
                              <span>Images Detected in HTML Template</span>
                            </div>
                            <span className="text-[11px] font-bold text-[#1865F2] bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200/60 shrink-0">
                              {detectedHtmlImages.length} {detectedHtmlImages.length === 1 ? "image" : "images"}
                            </span>
                            {remoteImagesCount > 0 && (
                              <span className="text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200/70 shrink-0">
                                {remoteImagesCount} remote / test {remoteImagesCount === 1 ? "server" : "servers"}
                              </span>
                            )}
                          </div>

                          {remoteImagesCount > 0 && (
                            <button
                              type="button"
                              onClick={handleConvertAllRemoteImages}
                              disabled={isConvertingRemoteImages}
                              className="w-full min-[520px]:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 bg-gradient-to-r from-[#1865F2] to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-extrabold rounded-xl shadow-xs transition-all cursor-pointer disabled:opacity-50 shrink-0"
                              title="Download all images from test/external servers and save them directly onto this server's storage"
                            >
                              {isConvertingRemoteImages ? (
                                <>
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  <span>Transferring {remoteImagesCount} Images...</span>
                                </>
                              ) : (
                                <>
                                  <CloudDownload className="w-3.5 h-3.5" />
                                  <span>Transfer All to This Server ({remoteImagesCount})</span>
                                </>
                              )}
                            </button>
                          )}
                        </div>

                        <p className="text-xs text-slate-500 leading-relaxed">
                          Click &ldquo;Change&rdquo; on any image tag, or transfer remote images directly to this server.
                        </p>
                      </div>

                      {convertSuccessMsg && (
                        <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-bold flex items-center gap-2 animate-in fade-in duration-200">
                          <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span>{convertSuccessMsg}</span>
                        </div>
                      )}

                      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,280px),1fr))] gap-2.5 pt-1 max-h-[500px] overflow-y-auto pr-1">
                        {detectedHtmlImages.map((imgItem) => {
                          const isRemote = isRemoteImageUrl(imgItem.src);
                          return (
                            <div
                              key={`${imgItem.index}_${imgItem.src}`}
                              className="p-2.5 bg-slate-50/70 hover:bg-white rounded-xl border border-slate-200 hover:border-blue-300 transition-all flex items-center gap-2.5 shadow-2xs group min-w-0 overflow-hidden"
                            >
                              <a
                                href={imgItem.src}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-13 h-13 rounded-lg bg-slate-50 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0 shadow-2xs relative bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:8px_8px] cursor-zoom-in"
                                title="Click to view full image in a new tab"
                              >
                                <img
                                  src={imgItem.src}
                                  alt={imgItem.alt || "Template asset"}
                                  className="w-full h-full object-contain p-0.5 group-hover:scale-105 transition-transform"
                                  onError={(e) => {
                                    e.currentTarget.style.display = "none";
                                    const fallback = e.currentTarget.nextElementSibling;
                                    if (fallback) fallback.classList.remove("hidden");
                                  }}
                                />
                                <div className="hidden absolute inset-0 flex flex-col items-center justify-center text-slate-400 p-1 text-center bg-slate-100">
                                  <ImageIcon className="w-4 h-4 text-slate-300" />
                                  <span className="text-[8px] font-semibold text-slate-400 mt-0.5">Asset</span>
                                </div>
                              </a>
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span className="text-[10px] font-mono font-extrabold text-blue-700 bg-blue-100/60 px-1.5 py-0.2 rounded shrink-0">
                                    #{imgItem.index + 1}
                                  </span>
                                  <p className="text-xs font-bold text-slate-800 truncate" title={imgItem.filename}>
                                    {imgItem.filename}
                                  </p>
                                </div>
                                <p className="text-[10px] text-slate-400 truncate font-mono" title={imgItem.src}>
                                  {imgItem.src}
                                </p>
                                <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setImagePickerState({
                                        isOpen: true,
                                        targetType: "html_img_tag",
                                        targetId: imgItem.src,
                                        targetLabel: `Image #${imgItem.index + 1} (${imgItem.filename})`,
                                      });
                                    }}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-50 hover:bg-blue-100 text-[#1865F2] text-[11px] font-bold rounded-lg transition-all cursor-pointer border border-blue-200/50 shrink-0"
                                  >
                                    <Folder className="w-3 h-3 shrink-0" />
                                    <span>Change</span>
                                  </button>

                                  {isRemote ? (
                                    <button
                                      type="button"
                                      onClick={() => handleConvertSingleRemoteImage(imgItem.src)}
                                      disabled={convertingSingleUrl === imgItem.src}
                                      className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-bold rounded-lg transition-all cursor-pointer border border-emerald-200/60 shrink-0"
                                      title="Transfer image from test/external server and save directly onto this server"
                                    >
                                      {convertingSingleUrl === imgItem.src ? (
                                        <>
                                          <Loader2 className="w-3 h-3 animate-spin" />
                                          <span>Transferring...</span>
                                        </>
                                      ) : (
                                        <>
                                          <Download className="w-3 h-3 shrink-0" />
                                          <span>Transfer to Server</span>
                                        </>
                                      )}
                                    </button>
                                  ) : (
                                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-bold text-emerald-600 bg-emerald-50 rounded-md border border-emerald-200/50">
                                      <Check className="w-2.5 h-2.5" />
                                      <span>On Server</span>
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                {/* Upload & Convert from URL Box */}
                <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-2.5 overflow-hidden">
                  <div className="space-y-0.5">
                    <label className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                      <Link className="w-3.5 h-3.5 text-[#1865F2] shrink-0" />
                      <span>Upload &amp; Convert Image from URL</span>
                    </label>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      Paste an image URL from a test server or external link to save it directly onto this server&apos;s storage.
                    </p>
                  </div>
                  <form onSubmit={handleUploadFromUrl} className="flex flex-col min-[520px]:flex-row gap-2 w-full">
                    <input
                      type="url"
                      value={urlUploadInput}
                      onChange={(e) => setUrlUploadInput(e.target.value)}
                      placeholder="Paste image URL (e.g. https://test-api.levelUpskools.com/uploads/...)"
                      className="w-full min-w-0 flex-1 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-[#1865F2] focus:border-[#1865F2] focus:bg-white transition-all shadow-inner"
                    />
                    <button
                      type="submit"
                      disabled={isUploadingFromUrl || !urlUploadInput.trim()}
                      className="w-full min-[520px]:w-auto px-3.5 py-1.5 bg-[#1865F2] hover:bg-[#1151CA] text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 disabled:opacity-50 shrink-0 cursor-pointer"
                    >
                      {isUploadingFromUrl ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Uploading...</span>
                        </>
                      ) : (
                        <>
                          <Upload className="w-3.5 h-3.5" />
                          <span>Upload from URL</span>
                        </>
                      )}
                    </button>
                  </form>
                </div>

                {/* Asset Image Upload & Auto-Mapper Box */}
                <div className="p-3.5 sm:p-4 rounded-2xl bg-blue-50/60 border border-blue-200/80 space-y-3 overflow-hidden">
                  <div className="flex flex-col min-[520px]:flex-row min-[520px]:items-center justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5 flex-wrap">
                        <ImageIcon className="w-4 h-4 text-[#1865F2] shrink-0" />
                        <span>Auto-Map Local Image Assets</span>
                      </h4>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        Select local images to auto-upload and automatically map matching source paths into your HTML code.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => assetInputRef.current?.click()}
                      disabled={isMappingAssets}
                      className="w-full min-[520px]:w-auto px-3.5 py-1.5 bg-[#1865F2] text-white text-xs font-bold rounded-xl shadow-xs hover:bg-[#1151CA] transition-all flex items-center justify-center gap-1.5 disabled:opacity-50 shrink-0 cursor-pointer"
                    >
                      {isMappingAssets ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Mapping...</span>
                        </>
                      ) : (
                        <>
                          <Upload className="w-3.5 h-3.5" />
                          <span>Upload Assets</span>
                        </>
                      )}
                    </button>
                    <input
                      ref={assetInputRef}
                      type="file"
                      multiple
                      accept="image/*"
                      onChange={(e) => handleAutoMapAssets(e.target.files)}
                      className="hidden"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* MODE 4: PLAIN TEXT (WITH SELECTIVE FORMATTING) */}
            {mode === "text" && (
              <div className="bg-slate-50/60 border border-slate-200/80 p-5 rounded-2xl">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Email Message Body <span className="text-rose-500">*</span>
                </label>
                <PlainTextRichEditor
                  value={bodyText}
                  onChange={setBodyText}
                  placeholder={"Dear Parents,\n\nWe are excited to announce our upcoming coding and robotics sessions..."}
                />
              </div>
            )}
          </div>
          )}

          {/* Interactive Draggable Splitter Handle (Desktop Only in Split Mode) */}
          {viewMode === "split" && (
            <div
              onMouseDown={handleSplitMouseDown}
              onTouchStart={handleSplitMouseDown}
              className="hidden lg:flex flex-col items-center justify-center w-5 -mx-1 shrink-0 z-20 cursor-col-resize select-none group transition-all"
              title="Drag left/right to resize Code & Preview panels"
            >
              <div
                className={`w-1.5 h-full min-h-[400px] rounded-full transition-all flex items-center justify-center ${
                  isDraggingSplit
                    ? "bg-[#1865F2] ring-4 ring-blue-500/20 shadow-md w-2"
                    : "bg-slate-200 group-hover:bg-[#1865F2]/80 group-hover:w-2"
                }`}
              >
                <div className={`p-0.5 rounded bg-white shadow-xs text-slate-400 group-hover:text-[#1865F2] transition-colors ${isDraggingSplit ? "text-[#1865F2]" : ""}`}>
                  <GripVertical className="w-3.5 h-3.5" />
                </div>
              </div>
            </div>
          )}

          {/* Right Column: Split Screen Real-Time Live Preview */}
          {viewMode !== "editor" && (
            <div
              style={
                viewMode === "split"
                  ? { width: `${100 - splitPercent}%` }
                  : undefined
              }
              className={
                viewMode === "split"
                  ? "w-full min-w-0 pl-0 lg:pl-3 flex flex-col shrink-0 transition-[width] duration-75"
                  : "max-w-4xl mx-auto w-full flex flex-col"
              }
            >
              <div className="sticky top-6 bg-slate-100/80 border border-slate-200 rounded-2xl p-4 flex flex-col shadow-sm">
                {/* Preview Header & Controls */}
                <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-200">
                  <div className="flex items-center gap-1.5">
                    <Eye className="w-4 h-4 text-[#1865F2]" />
                    <span className="text-xs font-extrabold text-slate-800">Live Email Preview</span>
                  </div>

                  {/* Device Switcher */}
                  <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-slate-200 shadow-2xs">
                    <button
                      type="button"
                      onClick={handleRefreshPreview}
                      className="px-2 py-1 rounded text-xs font-bold flex items-center gap-1 text-slate-600 hover:text-[#1865F2] hover:bg-slate-100 transition-all cursor-pointer mr-0.5"
                      title="Refresh live email preview rendering from server"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 text-[#1865F2] ${isRefreshingPreview ? "animate-spin" : ""}`} />
                      <span className="hidden sm:inline">Refresh</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewDevice("desktop")}
                      className={`px-2 py-1 rounded text-xs font-bold flex items-center gap-1 transition-all ${
                        previewDevice === "desktop" ? "bg-blue-50 text-[#1865F2]" : "text-slate-500 hover:bg-slate-100"
                      }`}
                      title="Desktop View (600px)"
                    >
                      <Monitor className="w-3.5 h-3.5" />
                      <span>Desktop</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewDevice("mobile")}
                      className={`px-2 py-1 rounded text-xs font-bold flex items-center gap-1 transition-all ${
                        previewDevice === "mobile" ? "bg-blue-50 text-[#1865F2]" : "text-slate-500 hover:bg-slate-100"
                      }`}
                      title="Mobile View (375px)"
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      <span>Mobile</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleDownloadPreviewImage}
                      disabled={isDownloadingImage}
                      className="px-2 py-1 rounded text-xs font-bold flex items-center gap-1 text-slate-700 bg-slate-100 hover:bg-[#1865F2] hover:text-white transition-all cursor-pointer ml-1"
                      title="Download Preview as PNG Image"
                    >
                      {isDownloadingImage ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Download className="w-3.5 h-3.5" />
                      )}
                      <span>{isDownloadingImage ? "Saving..." : "PNG"}</span>
                    </button>
                  </div>
                </div>

                {/* Live Preview Scroll Area */}
                <div
                  className="p-4 rounded-xl border border-slate-200 overflow-y-auto max-h-[calc(100vh-220px)] transition-all flex justify-center"
                  style={{ backgroundColor: emailBgColor }}
                >
                  {renderEmailPreviewContent()}
                </div>

                <div className="pt-2 text-center">
                  <button
                    type="button"
                    onClick={() => setShowEmailPreview(true)}
                    className="text-[11px] font-bold text-[#1865F2] hover:underline inline-flex items-center gap-1"
                  >
                    <Maximize2 className="w-3 h-3" />
                    <span>Open Full-Screen Modal Preview</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Floating / Sticky Bottom Action Bar */}
        <div className="pt-4 border-t border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => {
              if (blocks.length === 0 && !bodyText && !posterFile && !rawHtml) {
                alert("Please add some content to preview your email.");
                return;
              }
              setShowEmailPreview(true);
            }}
            className="w-full sm:w-auto px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <Eye className="w-4 h-4 text-slate-500" />
            <span>Full-Screen Preview</span>
          </button>

          <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full sm:w-auto px-6 py-3 bg-[#1865F2] hover:bg-blue-600 text-white font-bold text-sm rounded-xl shadow-lg shadow-blue-500/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Broadcasting Emails...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Send Marketing Broadcast to All Parents</span>
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      {/* Full-Screen Live Email Preview Modal */}
      <Modal
        open={showEmailPreview}
        onClose={() => setShowEmailPreview(false)}
        title="Live Parent Email Preview"
        subtitle="Exact rendering parents will see in Gmail / Apple Mail / Outlook"
        icon={Mail}
        size="2xl"
        className="!max-h-[90vh] !h-[90vh] !flex !flex-col"
      >
        <div className="-m-5 sm:-m-7 flex flex-col h-[calc(90vh-80px)]">
          {/* Modal Top Control Bar with Refresh Option & Device Switcher */}
          <div className="px-4 sm:px-6 py-2 bg-slate-50/90 border-b border-slate-200/90 flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRefreshPreview}
                className="px-3 py-1.5 bg-white border border-slate-200 hover:border-[#1865F2] hover:text-[#1865F2] rounded-xl text-xs font-bold text-slate-700 transition-all flex items-center gap-2 shadow-2xs cursor-pointer active:scale-95 group"
                title="Refresh live email preview rendering"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-[#1865F2] transition-transform ${isRefreshingPreview ? "animate-spin" : "group-hover:rotate-180 duration-300"}`} />
                <span>Refresh Preview</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setPreviewSimulatedData(!previewSimulatedData);
                  handleRefreshPreview();
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs ${
                  previewSimulatedData
                    ? "bg-purple-100 text-purple-800 border border-purple-300 ring-2 ring-purple-500/10"
                    : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
                title="Toggle simulated real names for {{parent_name}}, {{student_name}} tags"
              >
                <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                <span>{previewSimulatedData ? "Simulated Names: ON" : "Simulated Names: OFF"}</span>
              </button>
            </div>

            {/* Device View Switcher & Image Download */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadPreviewImage}
                disabled={isDownloadingImage}
                className="px-3 py-1.5 bg-white border border-slate-200 hover:border-emerald-500 hover:text-emerald-700 rounded-xl text-xs font-bold text-slate-700 transition-all flex items-center gap-2 shadow-2xs cursor-pointer active:scale-95"
                title="Download preview as a high-resolution PNG image"
              >
                {isDownloadingImage ? (
                  <Loader2 className="w-3.5 h-3.5 text-emerald-600 animate-spin" />
                ) : (
                  <Download className="w-3.5 h-3.5 text-emerald-600" />
                )}
                <span>{isDownloadingImage ? "Generating Image..." : "Download as Image"}</span>
              </button>

              <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200 shadow-2xs">
                <button
                  type="button"
                  onClick={() => setPreviewDevice("desktop")}
                  className={`px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                    previewDevice === "desktop"
                      ? "bg-[#1865F2] text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" />
                  <span>Desktop View</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDevice("mobile")}
                  className={`px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                    previewDevice === "mobile"
                      ? "bg-[#1865F2] text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Mobile View</span>
                </button>
              </div>
            </div>
          </div>

          {/* Email Preview Scrollable Canvas */}
          <div
            className="flex-1 overflow-y-auto px-4 py-2 transition-all flex justify-center items-start"
            style={{ backgroundColor: emailBgColor }}
          >
            {renderEmailPreviewContent()}
          </div>

        {/* Modal Bottom Bar: Send Test Email */}
        <div className="p-4 border-t border-slate-200 bg-white flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="w-full sm:w-auto flex items-center gap-2">
            <Mail className="w-4 h-4 text-[#1865F2]" />
            <input
              type="text"
              value={testEmail}
              onChange={(e) => setTestEmail(e.target.value)}
              placeholder="e.g. test@example.com"
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1865F2]/20"
            />
            <button
              type="button"
              disabled={isSendingTest}
              onClick={async () => {
                if (!testEmail.trim()) {
                  alert("Please enter at least one test email address!");
                  return;
                }
                setIsSendingTest(true);
                setTestStatusMsg("");
                try {
                  await onSubmit({
                    subject: subject.trim(),
                    posterFile: mode === "simple" ? posterFile : null,
                    bodyText: (mode === "text" || mode === "simple") && stripHtmlToText(bodyText) ? bodyText.trim() : null,
                    campusId: activeCampusId || campusId || null,
                    ctaUrl: (mode === "simple" || mode === "html") && ctaUrl && ctaUrl.trim() ? ctaUrl.trim() : null,
                    blocksJson: mode === "builder" ? JSON.stringify(blocks) : null,
                    rawHtml: mode === "html" ? rawHtml : null,
                    emailBgColor: emailBgColor || "#f1f5f9",
                    testEmail: testEmail.trim(),
                  });
                  setTestStatusMsg("Test mail sent successfully!");
                  alert(`Test email sent successfully to ${testEmail}!`);
                } catch {
                  alert("Failed to send test email. Please check configuration.");
                } finally {
                  setIsSendingTest(false);
                }
              }}
              className="px-3.5 py-1.5 bg-[#1865F2] hover:bg-blue-600 text-white text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
            >
              {isSendingTest ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Sending...</span>
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  <span>Send Test</span>
                </>
              )}
            </button>
            {testStatusMsg && <span className="text-xs font-bold text-emerald-600 ml-2">{testStatusMsg}</span>}
          </div>

          <button
            type="button"
            onClick={() => setShowEmailPreview(false)}
            className="px-5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all"
          >
            Close Preview
          </button>
        </div>
        </div>
      </Modal>

      {/* Save HTML as Template Modal */}
      <Modal
        open={isSaveModalOpen}
        onClose={() => setIsSaveModalOpen(false)}
        title={
          saveActionType === "update" && activeTemplateId && activeTemplateId !== "__browser_draft__"
            ? "Update Existing Template Preset"
            : "Save as New Template Preset"
        }
        subtitle={
          saveActionType === "update" && activeTemplateId && activeTemplateId !== "__browser_draft__"
            ? "Save your latest HTML and changes directly to the existing template in the backend database."
            : "Save this design as a brand-new template preset in the backend database."
        }
        icon={saveActionType === "update" ? Save : Bookmark}
        size="md"
      >
        <form onSubmit={handleSaveAsTemplate} className="p-6 space-y-4">
          {/* Action Choice: Update Existing vs Create New */}
          {activeTemplateId && activeTemplateId !== "__browser_draft__" && (
            <div className="bg-slate-50 border border-slate-200 p-3 rounded-xl space-y-2">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                Save Target Action
              </span>
              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  type="button"
                  onClick={() => setSaveActionType("update")}
                  className={`flex items-center gap-2 p-2.5 rounded-lg border text-xs font-bold cursor-pointer flex-1 transition-all text-left ${
                    saveActionType === "update"
                      ? "bg-emerald-50 border-emerald-300 text-emerald-800 ring-2 ring-emerald-500/20"
                      : "bg-white border-slate-200 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <span className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${saveActionType === "update" ? "border-emerald-600 bg-emerald-600" : "border-slate-300"}`}>
                    {saveActionType === "update" && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                  </span>
                  <div className="min-w-0">
                    <span className="block truncate">Update Existing Template</span>
                    <span className="block text-[10px] font-normal text-slate-500 truncate">
                      {templates.find((t) => t.template_id === activeTemplateId || t.archetype_key === activeTemplateId)?.template_name || "Current Preset"}
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSaveActionType("new");
                    if (!saveTemplateName.endsWith("(Copy)")) {
                      setSaveTemplateName(`${saveTemplateName || subject || "Template"} (Copy)`);
                    }
                  }}
                  className={`flex items-center gap-2 p-2.5 rounded-lg border text-xs font-bold cursor-pointer flex-1 transition-all text-left ${
                    saveActionType === "new"
                      ? "bg-blue-50 border-blue-300 text-[#1865F2] ring-2 ring-blue-500/20"
                      : "bg-white border-slate-200 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <span className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${saveActionType === "new" ? "border-[#1865F2] bg-[#1865F2]" : "border-slate-300"}`}>
                    {saveActionType === "new" && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                  </span>
                  <div className="min-w-0">
                    <span className="block truncate">Save as Brand New</span>
                    <span className="block text-[10px] font-normal text-slate-500 truncate">
                      Creates a separate duplicate preset
                    </span>
                  </div>
                </button>
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Template Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={saveTemplateName}
              onChange={(e) => setSaveTemplateName(e.target.value)}
              placeholder="e.g. Winter Break Coding Camp Flyer"
              className="w-full text-sm font-semibold p-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1865F2]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Default Subject Line
            </label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Exciting New Programs at LevelUp Academy!"
              className="w-full text-sm font-semibold p-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1865F2]"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsSaveModalOpen(false)}
              className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSavingTemplate}
              className="px-5 py-2.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-sm transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isSavingTemplate ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving to Database...</span>
                </>
              ) : saveActionType === "update" && activeTemplateId && activeTemplateId !== "__browser_draft__" ? (
                <>
                  <Save className="w-4 h-4" />
                  <span>Update Template in Database</span>
                </>
              ) : (
                <>
                  <Bookmark className="w-4 h-4" />
                  <span>Save as New Template Preset</span>
                </>
              )}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Template Confirmation Modal */}
      <Modal
        open={Boolean(deleteConfirmTemplate)}
        onClose={() => setDeleteConfirmTemplate(null)}
        title="Delete Template Preset"
        subtitle="Are you sure you want to remove this template preset?"
        icon={Trash2}
        size="md"
      >
        <div className="p-6 space-y-4">
          <div className="p-4 bg-rose-50/80 border border-rose-200 rounded-xl flex items-start gap-3 text-rose-900">
            <Trash2 className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div className="text-xs space-y-1">
              <p className="font-bold text-sm text-rose-800">
                Delete &ldquo;{deleteConfirmTemplate?.template_name}&rdquo;?
              </p>
              <p className="text-rose-700 leading-relaxed">
                This will soft delete this template from your active presets. The underlying record will be safely archived in the database, but it will no longer show up in your template dropdown.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
            <button
              type="button"
              disabled={isDeletingTemplate}
              onClick={() => setDeleteConfirmTemplate(null)}
              className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isDeletingTemplate}
              onClick={handleConfirmDeleteTemplate}
              className="px-5 py-2.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-sm transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isDeletingTemplate ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Deleting...</span>
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4" />
                  <span>Yes, Delete Template</span>
                </>
              )}
            </button>
          </div>
        </div>
      </Modal>

      {/* Send Broadcast Confirmation Modal */}
      <Modal
        open={isSendConfirmOpen}
        onClose={() => setIsSendConfirmOpen(false)}
        size="sm"
        className="rounded-3xl"
      >
        <div className="p-6 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#1865F2] flex items-center justify-center mx-auto">
            <Send className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h3 className="text-lg font-extrabold text-slate-900">
              Confirm Marketing Broadcast
            </h3>
            <p className="text-xs font-medium text-slate-500 leading-relaxed">
              Are you sure you want to send{" "}
              <span className="font-bold text-slate-700">&ldquo;{subject.trim()}&rdquo;</span>{" "}
              to{" "}
              <span className="font-bold text-slate-700">
                {audienceType === "custom_list"
                  ? "the custom email list"
                  : audienceType === "belt_level"
                  ? `all ${targetBelt || "selected"} belt parents`
                  : "all parents"}
              </span>
              ?
            </p>
          </div>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setIsSendConfirmOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={executeSendBroadcast}
              className="px-5 py-2 rounded-xl bg-[#1865F2] text-white text-xs font-bold hover:bg-blue-700 transition-colors shadow-sm flex items-center gap-1.5 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Confirm &amp; Send</span>
            </button>
          </div>
        </div>
      </Modal>

      {/* Sending Animation Status Modal */}
      <Modal
        open={Boolean(sendingStatus)}
        onClose={() => {}}
        closable={false}
        size="md"
      >
        <div className="p-8 text-center space-y-6">
          {sendingStatus === "sending" && (
            <div className="space-y-5">
              <div className="relative w-20 h-20 mx-auto flex items-center justify-center">
                <div className="absolute inset-0 rounded-full bg-[#1865F2]/20 animate-ping" />
                <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-[#1865F2] to-[#3B82F6] flex items-center justify-center text-white shadow-xl shadow-[#1865F2]/30">
                  <Send className="w-9 h-9 animate-bounce" />
                </div>
              </div>

              <div>
                <h3 className="text-lg font-bold text-slate-800 flex items-center justify-center gap-2">
                  <Loader2 className="w-5 h-5 text-[#1865F2] animate-spin" />
                  <span>Dispatching Marketing Broadcast...</span>
                </h3>
                <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                  Sending customized campaign emails & tracking links to parents across all registered channels.
                </p>
              </div>

              <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                <div className="bg-[#1865F2] h-full rounded-full animate-pulse w-4/5 transition-all duration-1000" />
              </div>
            </div>
          )}

          {sendingStatus === "success" && (
            <div className="space-y-4">
              <div className="w-20 h-20 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/20">
                <CheckCircle className="w-12 h-12 stroke-[2.5]" />
              </div>

              <div>
                <h3 className="text-xl font-bold text-slate-800">
                  Broadcast Sent Successfully!
                </h3>
                <p className="text-xs text-emerald-600 font-semibold mt-1">
                  Emails have been queued and sent to all parents!
                </p>
              </div>
            </div>
          )}
        </div>
      </Modal>

      {/* Universal Image Picker Modal (Choose from Uploaded OR Upload New) */}
      <ImagePickerModal
        isOpen={imagePickerState.isOpen}
        onClose={() =>
          setImagePickerState((prev) => ({ ...prev, isOpen: false }))
        }
        onSelectImage={handleImagePickerSelect}
        title={imagePickerState.targetLabel ? `Select Image for ${imagePickerState.targetLabel}` : "Choose or Upload Image"}
        targetLabel={imagePickerState.targetLabel}
        initialCategory={imagePickerState.targetType === "poster_quick" ? "marketing" : "marketing"}
      />
    </div>
  );
}
