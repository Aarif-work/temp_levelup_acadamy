import { useState, useMemo, Fragment, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  Eye,
  Trash2,
  MousePointerClick,
  Mail,
  Image as ImageIcon,
  RefreshCw,
  CheckSquare,
  Square,
  MinusSquare,
  Monitor,
  Smartphone,
  Laptop,
  ExternalLink,
  ChevronDown,
  ChevronRight,
  Layers,
  Search,
  Clock,
  X,
  Maximize2,
  Minimize2,
  Lock
} from "lucide-react";
import { marketingService } from "../services/marketingApi";

const getCampusTeamInfo = (campaign) => {
  const cName = (campaign?.campus_name || "").toLowerCase();
  if (cName.includes("sammamish")) {
    return { name: "LevelUp Academy Sammamish Team", phone: "(425) 256-2131" };
  }
  if (cName.includes("bothell")) {
    return { name: "LevelUp Academy Bothell Team", phone: "(425) 616-8133" };
  }
  return { name: "LevelUp Academy Lynnwood Team", phone: "(425) 361-4125" };
};

function renderClientBlocksToHtml(blocksJson) {
  if (!blocksJson) return "";
  let blocks;
  try {
    blocks = typeof blocksJson === "string" ? JSON.parse(blocksJson) : blocksJson;
  } catch {
    return "";
  }
  if (!Array.isArray(blocks)) return "";

  return blocks.map((b) => {
    if (b.type === "text") {
      const text = (b.content || "").replace(/\n/g, "<br>");
      const align = b.align || "left";
      const size = b.size || "15px";
      const color = b.color || "#334155";
      const margin = b.margin || "16px";
      const fontWeight = b.fontWeight || (b.bold ? "700" : "400");
      const fontStyle = b.italic ? "font-style:italic;" : "";
      const bg = b.bgColor || b.bg_color;
      const bgType = b.bgType || b.bg_type || "block";
      if (bg) {
        if (bgType === "inline") {
          return `<div style="margin-bottom:${margin};text-align:${align};"><span style="display:inline-block;background-color:${bg};padding:8px 24px;border-radius:9999px;font-size:${size};color:${color};font-weight:${fontWeight};${fontStyle}">${text}</span></div>`;
        }
        return `<div style="margin-bottom:${margin};background-color:${bg};padding:16px 20px;border-radius:12px;font-size:${size};color:${color};text-align:${align};font-weight:${fontWeight};${fontStyle}">${text}</div>`;
      }
      return `<div style="margin-bottom:${margin};font-size:${size};color:${color};text-align:${align};font-weight:${fontWeight};${fontStyle}">${text}</div>`;
    }
    if (b.type === "image") {
      const img = b.url;
      if (!img) return "";
      const width = b.width || "100%";
      const align = b.align || "center";
      const margin = b.margin || "16px";
      const caption = b.caption ? `<div style="font-size:12px;color:#64748b;margin-top:6px;text-align:${align};">${b.caption}</div>` : "";
      const link = b.linkUrl || b.link_url;
      const imgTag = `<img src="${img}" alt="Campaign Image" style="max-width:${width};height:auto;display:inline-block;border-radius:8px;border:0;" />`;
      const wrapped = link ? `<a href="${link}" target="_blank" style="text-decoration:none;">${imgTag}</a>` : imgTag;
      return `<div style="text-align:${align};margin-bottom:${margin};">${wrapped}${caption}</div>`;
    }
    if (b.type === "dual_image") {
      const left = b.leftUrl || b.left_url;
      const right = b.rightUrl || b.right_url;
      const margin = b.margin || "16px";
      const gap = b.gap || "16px";
      return `<div style="margin-bottom:${margin};display:flex;gap:${gap};"><div style="flex:1;">${left ? `<img src="${left}" style="width:100%;height:auto;border-radius:8px;" />` : ''}</div><div style="flex:1;">${right ? `<img src="${right}" style="width:100%;height:auto;border-radius:8px;" />` : ''}</div></div>`;
    }
    if (b.type === "button") {
      const text = b.text || "Click Here";
      const url = b.url || "#";
      const align = b.align || "center";
      const bg = b.bgColor || b.bg_color || "#1865F2";
      const color = b.color || "#ffffff";
      const margin = b.margin || "24px";
      return `<div style="text-align:${align};margin-bottom:${margin};"><a href="${url}" target="_blank" style="display:inline-block;background-color:${bg};color:${color};padding:12px 28px;border-radius:10px;text-decoration:none;font-weight:700;font-size:15px;box-shadow:0 4px 12px rgba(24,101,242,0.25);">${text}</a></div>`;
    }
    if (b.type === "divider") {
      const margin = b.margin || "20px";
      return `<hr style="border:0;border-top:1px solid #e2e8f0;margin:${margin} 0;" />`;
    }
    return "";
  }).join("");
}

function prepareEmailHtmlForPreview(html) {
  if (!html) return "";

  // 1. Remove raw alt text like alt="Poster" or alt="Subject" that displays beside broken browser image icon
  let processed = html.replace(/<img([^>]*?)alt=["'][^"']*?["']([^>]*?)>/gi, (match, before, after) => {
    return `<img${before}alt=""${after}>`;
  });

  // 2. Intercept any image loading errors inside the preview iframe and show a clean "Not Available" badge
  const fallbackScript = `
    <style>
      .broken-img-fallback-box {
        display: flex !important;
        flex-direction: column !important;
        align-items: center !important;
        justify-content: center !important;
        padding: 24px 20px !important;
        background: #f8fafc !important;
        border: 1.5px dashed #cbd5e1 !important;
        border-radius: 12px !important;
        color: #64748b !important;
        margin: 16px auto !important;
        max-width: 360px !important;
        text-align: center !important;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
        box-sizing: border-box !important;
      }
    </style>
    <script>
      (function() {
        document.addEventListener('error', function(e) {
          if (e.target && e.target.tagName === 'IMG') {
            var img = e.target;
            img.style.display = 'none';
            if (!img.dataset.hasFallback) {
              img.dataset.hasFallback = 'true';
              var fb = document.createElement('div');
              fb.className = 'broken-img-fallback-box';
              fb.innerHTML = '<svg width="28" height="28" fill="none" stroke="#94a3b8" stroke-width="2" viewBox="0 0 24 24" style="margin-bottom:6px;"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg><span style="font-size:12px;font-weight:700;color:#64748b;letter-spacing:0.02em;">Poster Image Not Available</span>';
              if (img.parentNode) {
                img.parentNode.insertBefore(fb, img.nextSibling);
              }
            }
          }
        }, true);
      })();
    </script>
  `;

  if (processed.includes("</head>")) {
    return processed.replace("</head>", `${fallbackScript}</head>`);
  }
  return `${fallbackScript}${processed}`;
}

function PosterThumbnail({ c, badgeCount = null, onPreview }) {
  return (
    <div className="inline-flex items-center justify-center">
      <button
        type="button"
        onClick={() => onPreview(c, "email")}
        className="relative group w-8 h-8 rounded-xl bg-blue-50/80 hover:bg-[#1865F2] text-[#1865F2] hover:text-white border border-blue-200/70 hover:border-[#1865F2] shadow-2xs hover:shadow-xs transition-all duration-200 flex items-center justify-center cursor-pointer active:scale-95"
        title={badgeCount && badgeCount > 1 ? `Preview broadcast (${badgeCount} sends)` : "Preview email broadcast"}
      >
        <Eye className="w-4 h-4 transition-transform duration-200 group-hover:scale-110" />
        {badgeCount && badgeCount > 1 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-[17px] h-[17px] px-1 bg-[#1865F2] group-hover:bg-white group-hover:text-[#1865F2] text-white text-[9px] font-black rounded-full flex items-center justify-center ring-2 ring-white group-hover:ring-[#1865F2] shadow-2xs leading-none transition-colors">
            {badgeCount}
          </span>
        )}
      </button>
    </div>
  );
}

function PosterOnlyView({ src, onSwitchToEmail }) {
  const [hasError, setHasError] = useState(false);

  if (hasError || !src) {
    return (
      <div className="my-auto py-10 px-8 flex flex-col items-center justify-center text-center max-w-sm bg-white rounded-2xl border border-slate-200 shadow-xl">
        <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 mb-3 border border-slate-200/60">
          <ImageIcon className="w-7 h-7" />
        </div>
        <h4 className="text-sm font-extrabold text-slate-900 mb-1">Poster Not Available</h4>
        <p className="text-xs text-slate-500 mb-5 leading-relaxed">
          The original poster image for this broadcast could not be loaded or is no longer available on the server.
        </p>
        <button
          type="button"
          onClick={onSwitchToEmail}
          className="px-4 py-2 bg-[#1865F2] hover:bg-[#1656d0] text-white text-xs font-bold rounded-xl transition-all shadow-xs cursor-pointer"
        >
          Switch to Email View
        </button>
      </div>
    );
  }

  return (
    <div className="py-2 flex flex-col items-center justify-center my-auto">
      <img
        src={src}
        alt=""
        onError={() => setHasError(true)}
        className="max-h-[80vh] w-auto object-contain rounded-2xl shadow-xl border border-slate-200 bg-white p-1.5"
      />
      <a
        href={src}
        target="_blank"
        rel="noreferrer"
        className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold rounded-xl border border-slate-200 shadow-xs transition-all cursor-pointer"
      >
        <ExternalLink className="w-3.5 h-3.5" />
        <span>Open Original Image</span>
      </a>
    </div>
  );
}

function buildCampaignFullEmailHtml(c) {
  if (!c) return "";
  const team = getCampusTeamInfo(c);

  // 1. If rendered_html is already provided by backend
  if (c.rendered_html && c.rendered_html.trim()) {
    return c.rendered_html
      .replace(/\{\{\s*unsubscribe_url\s*\}\}/g, "#")
      .replace(/\{\{\s*parent_name\s*\}\}/g, "Parent")
      .replace(/\{\{\s*student_name\s*\}\}/g, "Student")
      .replace(/\{\{\s*campus_name\s*\}\}/g, team.name)
      .replace(/\{\{\s*campus_phone\s*\}\}/g, team.phone);
  }

  // 2. If raw_html is present
  if (c.raw_html && c.raw_html.trim()) {
    return c.raw_html
      .replace(/\{\{\s*unsubscribe_url\s*\}\}/g, "#")
      .replace(/\{\{\s*parent_name\s*\}\}/g, "Parent")
      .replace(/\{\{\s*student_name\s*\}\}/g, "Student")
      .replace(/\{\{\s*campus_name\s*\}\}/g, team.name)
      .replace(/\{\{\s*campus_phone\s*\}\}/g, team.phone);
  }

  // 3. Fallback compile from blocks / poster / text
  const bgCol = c.email_bg_color || "#f1f5f9";
  const blocksHtml = renderClientBlocksToHtml(c.blocks_json);
  const posterHtml = c.poster_url
    ? `<div style="text-align:center;margin:16px 0;">
        <img src="${c.poster_url}" alt="" onerror="this.onerror=null;this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='flex';" style="max-width:100%;height:auto;border-radius:12px;display:inline-block;box-shadow:0 4px 14px rgba(0,0,0,0.08);" />
        <div style="display:none;align-items:center;justify-content:center;flex-direction:column;padding:24px 20px;background:#f8fafc;border:1.5px dashed #cbd5e1;border-radius:12px;color:#64748b;margin:16px auto;max-width:360px;text-align:center;">
          <svg width="28" height="28" fill="none" stroke="#94a3b8" stroke-width="2" viewBox="0 0 24 24" style="margin-bottom:6px;"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>
          <span style="font-size:12px;font-weight:700;color:#64748b;letter-spacing:0.02em;">Poster Image Not Available</span>
        </div>
      </div>`
    : "";
  const bodyHtml = c.body_text
    ? `<div style="font-size:15px;color:#334155;line-height:1.6;margin-bottom:20px;white-space:pre-line;">${c.body_text}</div>`
    : "";
  const ctaBtn = c.cta_url
    ? `<div style="text-align:center;margin:28px 0;"><a href="${c.cta_url}" target="_blank" style="background:#1865F2;color:#ffffff;padding:14px 32px;font-size:16px;font-weight:700;text-decoration:none;border-radius:10px;display:inline-block;box-shadow:0 4px 14px rgba(24,101,242,0.35);">View Details & Register ➔</a></div>`
    : "";

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${c.subject || "Email Broadcast"}</title>
</head>
<body style="margin:0;padding:24px 12px;background-color:${bgCol};font-family:'Segoe UI',-apple-system,BlinkMacSystemFont,Roboto,Helvetica,Arial,sans-serif;">
  <div style="max-width:620px;margin:0 auto;background:#ffffff;border-radius:20px;overflow:hidden;border:1px solid #e2e8f0;box-shadow:0 8px 30px rgba(15,23,42,0.06);">
    <div style="padding:28px 24px;">
      <h2 style="font-size:22px;font-weight:800;color:#0f172a;margin:0 0 16px 0;line-height:1.3;">${c.subject || ""}</h2>
      ${bodyHtml}
      ${posterHtml}
      ${blocksHtml}
      ${ctaBtn}
    </div>
    <div style="background:#f8fafc;padding:16px 24px;border-top:1px solid #e2e8f0;text-align:center;font-size:12px;color:#64748b;">
      <p style="margin:0 0 4px 0;font-weight:600;">${team.name} · Phone: ${team.phone}</p>
      <p style="margin:0;">LevelUp Academy Summer Camps & Belt Classes</p>
    </div>
  </div>
</body>
</html>`;
}

export default function CampaignHistoryTable({
  campaigns = [],
  isLoading,
  activeCampus,
  onViewStats,
  onDelete,
  onBulkDelete,
  onRefresh,
}) {
  const [deletingId, setDeletingId] = useState(null);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [expandedGroups, setExpandedGroups] = useState({});
  const [searchQuery, setSearchQuery] = useState("");
  const [previewModal, setPreviewModal] = useState({
    isOpen: false,
    campaign: null,
    html: "",
    device: "desktop", // "desktop" | "tablet" | "mobile"
    viewMode: "email", // "email" | "poster_only"
    isFullscreen: false,
    isLoading: false,
  });

  // State for sleek custom hover card over truncated subjects
  const [hoveredSubjectCard, setHoveredSubjectCard] = useState(null);

  const handleMouseEnterSubject = (data, event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    setHoveredSubjectCard({
      ...data,
      rect: {
        left: rect.left,
        top: rect.top,
        bottom: rect.bottom,
        width: rect.width,
        height: rect.height,
      },
    });
  };

  const handleMouseLeaveSubject = () => {
    setHoveredSubjectCard(null);
  };

  useEffect(() => {
    const handleScrollOrResize = () => {
      setHoveredSubjectCard(null);
    };
    window.addEventListener("scroll", handleScrollOrResize, { passive: true });
    window.addEventListener("resize", handleScrollOrResize, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScrollOrResize);
      window.removeEventListener("resize", handleScrollOrResize);
    };
  }, []);

  const renderSubjectHoverCard = () => {
    if (!hoveredSubjectCard) return null;

    const { subject, body_text, date, sends, isGroup, rect } = hoveredSubjectCard;
    const cardWidth = 360;

    // Constrain horizontally within viewport bounds
    const left = Math.max(16, Math.min(window.innerWidth - cardWidth - 16, rect.left));

    // Flip above if too close to viewport bottom
    const cardEstHeight = body_text ? 150 : 105;
    const showAbove = rect.bottom + cardEstHeight > window.innerHeight && rect.top > cardEstHeight + 20;

    const top = showAbove ? rect.top - 8 : rect.bottom + 8;
    const transform = showAbove ? "translateY(-100%)" : "translateY(0)";

    // Arrow caret horizontal position tracking hovered text
    const arrowLeft = Math.max(16, Math.min(cardWidth - 28, rect.left - left + Math.min(32, rect.width / 2)));

    return createPortal(
      <div
        style={{
          position: "fixed",
          left: `${left}px`,
          top: `${top}px`,
          transform,
          zIndex: 99999,
          width: `${cardWidth}px`,
        }}
        className="pointer-events-none animate-in fade-in-0 zoom-in-95 duration-150 select-none drop-shadow-xl"
      >
        <div className="relative bg-white/98 backdrop-blur-md text-slate-800 rounded-2xl p-3.5 shadow-2xl border border-slate-200/90 ring-1 ring-slate-900/5 space-y-2">
          {/* Subtle Caret Arrow */}
          <div
            style={{ left: `${arrowLeft}px` }}
            className={`absolute w-2.5 h-2.5 bg-white border-slate-200/90 rotate-45 ${
              showAbove
                ? "bottom-[-6px] border-r border-b"
                : "top-[-6px] border-l border-t"
            }`}
          />

          {/* Top Row: Type Badge + Sends Count */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[10.5px] font-bold text-[#1865F2] uppercase tracking-wider">
              <Mail className="w-3.5 h-3.5 text-[#1865F2] shrink-0" />
              <span>Broadcast Subject</span>
            </div>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-extrabold bg-blue-50 text-[#1865F2] border border-blue-200/80">
              <Layers className="w-2.5 h-2.5" />
              {sends} {sends === 1 ? "send" : "sends"}
            </span>
          </div>

          {/* Full Subject Text */}
          <h4 className="text-sm font-extrabold text-slate-900 leading-snug break-words">
            {subject}
          </h4>

          {/* Body Text Snippet if available */}
          {body_text && (
            <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed font-normal bg-slate-50/80 p-2 rounded-xl border border-slate-200/80">
              {body_text}
            </p>
          )}

          {/* Footer Metadata */}
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500 font-medium">
            <div className="flex items-center gap-1.5 text-slate-600">
              <Clock className="w-3 h-3 text-slate-400 shrink-0" />
              <span className="font-semibold text-slate-700">{date}</span>
            </div>
            <span className="text-[#1865F2] font-bold">
              {isGroup ? "Click to view dispatches ▾" : "Click to preview"}
            </span>
          </div>
        </div>
      </div>,
      document.body
    );
  };

  useEffect(() => {
    if (!previewModal.isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setPreviewModal((prev) => ({ ...prev, isOpen: false }));
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [previewModal.isOpen]);

  const toggleGroupExpand = (groupKey) => {
    setExpandedGroups((prev) => ({
      ...prev,
      [groupKey]: !prev[groupKey],
    }));
  };

  // Group campaigns by identical subject
  const groupedCampaigns = useMemo(() => {
    const groups = [];
    const map = new Map();

    campaigns.forEach((c) => {
      const key = (c.subject || "Untitled Broadcast").trim().toLowerCase();
      if (!map.has(key)) {
        const group = {
          key,
          subject: c.subject || "Untitled Broadcast",
          items: [c],
        };
        map.set(key, group);
        groups.push(group);
      } else {
        map.get(key).items.push(c);
      }
    });

    return groups;
  }, [campaigns]);

  // Filter groups by search query
  const filteredGroups = useMemo(() => {
    if (!searchQuery.trim()) return groupedCampaigns;
    const q = searchQuery.toLowerCase().trim();
    return groupedCampaigns.filter(
      (g) =>
        g.subject.toLowerCase().includes(q) ||
        g.items.some((item) => (item.body_text || "").toLowerCase().includes(q))
    );
  }, [groupedCampaigns, searchQuery]);

  const renderPosterCell = (c, badgeCount = null) => {
    return <PosterThumbnail c={c} badgeCount={badgeCount} onPreview={handleOpenPreview} />;
  };

  const handleOpenPreview = async (campaign, preferredMode = "email") => {
    const rawHtml = buildCampaignFullEmailHtml(campaign);
    const localHtml = prepareEmailHtmlForPreview(rawHtml);
    setPreviewModal({
      isOpen: true,
      campaign,
      html: localHtml,
      device: "desktop",
      viewMode: preferredMode,
      isFullscreen: false,
      isLoading: !localHtml || (!campaign.rendered_html && !campaign.raw_html),
    });

    if (!campaign.rendered_html && !campaign.raw_html) {
      try {
        const serverHtml = await marketingService.getCampaignPreview(campaign.campaign_id);
        if (serverHtml && typeof serverHtml === "string" && serverHtml.trim()) {
          setPreviewModal((prev) =>
            prev.campaign?.campaign_id === campaign.campaign_id
              ? { ...prev, html: prepareEmailHtmlForPreview(serverHtml), isLoading: false }
              : prev
          );
        } else {
          setPreviewModal((prev) => ({ ...prev, isLoading: false }));
        }
      } catch (err) {
        console.warn("Could not fetch server-rendered campaign preview, using compiled preview:", err);
        setPreviewModal((prev) => ({ ...prev, isLoading: false }));
      }
    }
  };

  const handleOpenInNewTab = () => {
    if (!previewModal.html) return;
    const newWindow = window.open("", "_blank");
    if (newWindow) {
      newWindow.document.write(previewModal.html);
      newWindow.document.close();
    }
  };

  const allSelected = campaigns.length > 0 && selectedIds.length === campaigns.length;
  const isPartiallySelected = selectedIds.length > 0 && selectedIds.length < campaigns.length;

  const handleSelectAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(campaigns.map((c) => c.campaign_id));
    }
  };

  const handleToggleRow = (campaignId) => {
    setSelectedIds((prev) =>
      prev.includes(campaignId)
        ? prev.filter((id) => id !== campaignId)
        : [...prev, campaignId]
    );
  };

  const handleToggleGroup = (items) => {
    const itemIds = items.map((c) => c.campaign_id);
    const isGroupAll = items.every((c) => selectedIds.includes(c.campaign_id));
    if (isGroupAll) {
      setSelectedIds((prev) => prev.filter((id) => !itemIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...itemIds])));
    }
  };

  const handleBulkDeleteGroup = async (items) => {
    const ids = items.map((c) => c.campaign_id);
    const msg = `Are you sure you want to delete all ${ids.length} dispatches for "${items[0]?.subject || 'this campaign'}"?`;
    if (window.confirm(msg)) {
      setIsBulkDeleting(true);
      try {
        if (onBulkDelete) {
          await onBulkDelete(ids);
        } else {
          for (const id of ids) {
            await onDelete(id);
          }
        }
        setSelectedIds((prev) => prev.filter((id) => !ids.includes(id)));
      } finally {
        setIsBulkDeleting(false);
      }
    }
  };

  const handleDelete = async (campaignId) => {
    if (window.confirm("Are you sure you want to delete this marketing campaign from history?")) {
      setDeletingId(campaignId);
      try {
        await onDelete(campaignId);
        setSelectedIds((prev) => prev.filter((id) => !id !== campaignId ? false : id !== campaignId));
      } finally {
        setDeletingId(null);
      }
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    const msg = `Are you sure you want to delete ${selectedIds.length} selected campaign${selectedIds.length === 1 ? "" : "s"}?`;
    if (window.confirm(msg)) {
      setIsBulkDeleting(true);
      try {
        if (onBulkDelete) {
          await onBulkDelete(selectedIds);
        } else {
          for (const id of selectedIds) {
            await onDelete(id);
          }
        }
        setSelectedIds([]);
      } finally {
        setIsBulkDeleting(false);
      }
    }
  };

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

  const formatDate = (dateStr, tz) => {
    const d = parseUtcDate(dateStr);
    if (!d) return "N/A";
    
    const targetTz = tz || activeCampus?.timezone || "America/Los_Angeles";
    return d.toLocaleDateString("en-US", {
      timeZone: targetTz,
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="bg-white/90 backdrop-blur-md rounded-2xl border border-slate-200/80 shadow-sm p-6 lg:p-8 flex-1 min-h-[calc(100vh-215px)] flex flex-col">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="text-lg font-bold text-slate-800">Campaign History & Analytics Log</h2>
            {isLoading ? (
              <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-slate-100 text-slate-400 border border-slate-200/80 animate-pulse">
                Loading campaigns...
              </span>
            ) : (
              <span className="px-2.5 py-0.5 text-xs font-bold rounded-full bg-blue-50 text-[#1865F2] border border-blue-200/80">
                {groupedCampaigns.length} campaigns • {campaigns.length} dispatches
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Grouped by campaign subject • Track delivery, click rates, and recipient engagement
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          {/* Quick Search Input */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search campaigns..."
              className="pl-8 pr-7 py-1.5 text-xs rounded-xl border border-slate-200 bg-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1865F2]/20 focus:border-[#1865F2] w-48 sm:w-56 transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Bulk Delete Button when items are selected */}
          {selectedIds.length > 0 && (
            <button
              onClick={handleBulkDelete}
              disabled={isBulkDeleting}
              className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition-all flex items-center gap-1.5 text-xs font-bold cursor-pointer disabled:opacity-50 shadow-2xs animate-in fade-in"
              title="Delete Selected Campaigns"
            >
              <Trash2 className={`w-3.5 h-3.5 text-rose-600 ${isBulkDeleting ? "animate-spin" : ""}`} />
              <span>
                {isBulkDeleting ? "Deleting..." : `Delete (${selectedIds.length})`}
              </span>
            </button>
          )}

          <button
            onClick={onRefresh}
            className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-all flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
            title="Refresh List"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin text-[#1865F2]" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="overflow-x-auto border border-slate-200/80 rounded-xl bg-white shadow-2xs">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200/80 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <th className="py-3.5 px-3 w-10 text-center">
                  <div className="w-4 h-4 rounded bg-slate-200 mx-auto animate-pulse" />
                </th>
                <th className="py-3.5 px-3 w-16 text-center">Preview</th>
                <th className="py-3.5 px-4">Subject & Campaign</th>
                <th className="py-3.5 px-4 text-center">Dispatch Status</th>
                <th className="py-3.5 px-4 text-center">Opens / Rate</th>
                <th className="py-3.5 px-4 text-center">Clicks / CTR</th>
                <th className="py-3.5 px-4 text-right pr-6">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {[1, 2, 3, 4, 5].map((idx) => (
                <tr key={idx} className="animate-pulse">
                  <td className="py-4 px-3 text-center">
                    <div className="w-4 h-4 rounded bg-slate-200 mx-auto" />
                  </td>
                  <td className="py-4 px-3 text-center">
                    <div className="w-8 h-8 rounded-xl bg-slate-200 mx-auto" />
                  </td>
                  <td className="py-4 px-4 space-y-1.5">
                    <div className="h-3 w-28 bg-slate-200 rounded-md" />
                    <div
                      className="h-4 bg-slate-200 rounded-md"
                      style={{
                        width:
                          idx === 1
                            ? "68%"
                            : idx === 2
                            ? "82%"
                            : idx === 3
                            ? "54%"
                            : idx === 4
                            ? "72%"
                            : "60%",
                      }}
                    />
                    <div className="h-3 w-36 bg-slate-100 rounded-md" />
                  </td>
                  <td className="py-4 px-4 text-center">
                    <div className="h-6 w-24 bg-slate-200 rounded-full mx-auto" />
                  </td>
                  <td className="py-4 px-4 text-center space-y-1">
                    <div className="h-4 w-14 bg-slate-200 rounded-md mx-auto" />
                    <div className="h-3 w-10 bg-slate-100 rounded-md mx-auto" />
                  </td>
                  <td className="py-4 px-4 text-center space-y-1">
                    <div className="h-4 w-14 bg-slate-200 rounded-md mx-auto" />
                    <div className="h-3 w-10 bg-slate-100 rounded-md mx-auto" />
                  </td>
                  <td className="py-4 px-4 text-right pr-6">
                    <div className="flex items-center justify-end gap-1.5">
                      <div className="w-8 h-8 rounded-lg bg-slate-200" />
                      <div className="w-8 h-8 rounded-lg bg-slate-200" />
                      <div className="w-8 h-8 rounded-lg bg-slate-100" />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : campaigns.length === 0 ? (
        <div className="flex-1 min-h-[300px] flex flex-col items-center justify-center py-16 text-center border-2 border-dashed border-slate-200 rounded-xl bg-slate-50/50 my-auto">
          <Mail className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-bold text-slate-700">No Marketing Broadcasts Sent Yet</p>
          <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1">
            Create your first promotional poster campaign above to broadcast emails to parents.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200/80 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                {/* Select All Checkbox Header */}
                <th className="py-3.5 px-3 rounded-l-xl w-10 text-center">
                  <button
                    type="button"
                    onClick={handleSelectAll}
                    className="cursor-pointer text-slate-400 hover:text-[#1865F2] transition-colors inline-flex items-center justify-center p-0.5"
                    title={allSelected ? "Deselect All" : "Select All"}
                  >
                    {allSelected ? (
                      <CheckSquare className="w-4 h-4 text-[#1865F2]" />
                    ) : isPartiallySelected ? (
                      <MinusSquare className="w-4 h-4 text-[#1865F2]" />
                    ) : (
                      <Square className="w-4 h-4 text-slate-400" />
                    )}
                  </button>
                </th>
                <th className="py-3.5 px-3 w-16 text-center">Preview</th>
                <th className="py-3.5 px-4">Subject & Campaign</th>
                <th className="py-3.5 px-4 text-center">Dispatch Status</th>
                <th className="py-3.5 px-4 text-center">Opens / Rate</th>
                <th className="py-3.5 px-4 text-center">Clicks / CTR</th>
                <th className="py-3.5 px-4 text-right rounded-r-xl">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredGroups.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400 text-xs">
                    No campaigns found matching "{searchQuery}".
                  </td>
                </tr>
              ) : (
                filteredGroups.map((group) => {
                  // If subject only appears once, show directly as a single row
                  if (group.items.length === 1) {
                    const c = group.items[0];
                    const isSelected = selectedIds.includes(c.campaign_id);
                    const sent = c.total_sent || 0;
                    const failed = c.total_failed || 0;
                    const opens = c.unique_opens || 0;
                    const clicks = c.total_clicks || 0;
                    const openRate = sent > 0 ? ((opens / sent) * 100).toFixed(1) : "0.0";
                    const ctr = sent > 0 ? ((clicks / sent) * 100).toFixed(1) : "0.0";

                    return (
                      <tr
                        key={c.campaign_id}
                        className={`transition-all ${
                          isSelected ? "bg-blue-50/70 hover:bg-blue-50" : "hover:bg-slate-50/70"
                        }`}
                      >
                        {/* Row Select Checkbox */}
                        <td className="py-4 px-3 text-center">
                          <button
                            type="button"
                            onClick={() => handleToggleRow(c.campaign_id)}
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

                        {/* Poster */}
                        <td className="py-4 px-3 text-center">{renderPosterCell(c)}</td>

                        {/* Subject & Body Preview with Broadcast Date on Top */}
                        <td className="py-4 px-4 min-w-[200px] max-w-[280px] sm:max-w-sm">
                          <div className="overflow-hidden">
                            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 mb-1">
                              <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                              <span className="text-slate-700 font-bold">
                                {formatDate(c.created_at, c.campus_timezone || activeCampus?.timezone)}
                              </span>
                            </div>
                            <div
                              onClick={() => handleOpenPreview(c, "email")}
                              onMouseEnter={(e) =>
                                handleMouseEnterSubject(
                                  {
                                    subject: c.subject,
                                    body_text: c.body_text,
                                    date: formatDate(c.created_at, c.campus_timezone || activeCampus?.timezone),
                                    sends: 1,
                                    isGroup: false,
                                  },
                                  e
                                )
                              }
                              onMouseLeave={handleMouseLeaveSubject}
                              className="cursor-pointer group/sub min-w-0"
                            >
                              <p className="font-bold text-slate-900 group-hover/sub:text-[#1865F2] truncate leading-snug text-sm transition-colors underline decoration-transparent group-hover/sub:decoration-[#1865F2]/40 underline-offset-4">
                                {c.subject}
                              </p>
                            </div>
                            {c.body_text && (
                              <p className="text-xs text-slate-400 truncate mt-0.5 leading-relaxed" title={c.body_text}>
                                {c.body_text}
                              </p>
                            )}
                          </div>
                        </td>

                        {/* Total Sent & Failed Status */}
                        <td className="py-4 px-4 text-center whitespace-nowrap">
                          <div className="inline-flex flex-col items-center">
                            <span className="font-extrabold text-xs text-slate-800">{sent.toLocaleString()} Sent</span>
                            {failed > 0 && (
                              <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200 mt-0.5">
                                {failed.toLocaleString()} failed
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Opens & Open Rate */}
                        <td className="py-4 px-4 text-center whitespace-nowrap">
                          <div className="inline-flex flex-col items-center">
                            <span className="text-xs font-bold text-blue-600 flex items-center gap-1 bg-blue-50/70 px-2.5 py-0.5 rounded-md border border-blue-100">
                              <Mail className="w-3 h-3 text-blue-500" />
                              {opens.toLocaleString()}
                            </span>
                            <span className="text-[10px] font-semibold text-slate-400 mt-0.5">
                              {openRate}% Rate
                            </span>
                          </div>
                        </td>

                        {/* Clicks & CTR */}
                        <td className="py-4 px-4 text-center whitespace-nowrap">
                          <div className="inline-flex flex-col items-center">
                            <span className="text-xs font-bold text-emerald-700 flex items-center gap-1 bg-emerald-50/70 px-2.5 py-0.5 rounded-md border border-emerald-100">
                              <MousePointerClick className="w-3 h-3 text-emerald-600" />
                              {clicks.toLocaleString()}
                            </span>
                            <span className="text-[10px] font-semibold text-slate-400 mt-0.5">
                              {ctr}% CTR
                            </span>
                          </div>
                        </td>

                        {/* Actions */}
                        <td className="py-4 px-4 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => onViewStats(c.campaign_id)}
                              className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#1865F2] font-semibold text-xs flex items-center gap-1.5 transition-all cursor-pointer border border-blue-200/60"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>View Stats</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDelete(c.campaign_id)}
                              disabled={deletingId === c.campaign_id}
                              className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-all disabled:opacity-50 cursor-pointer"
                              title="Delete Campaign"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  }

                  // Multiple dispatches with identical subject: Modern Expandable Accordion
                  const isExpanded = !!expandedGroups[group.key];
                  const latestCampaign = group.items[0];
                  const displayPosterCampaign = group.items.find((item) => item.poster_url || item.blocks_json) || latestCampaign;
                  
                  const totalSent = group.items.reduce((sum, item) => sum + (item.total_sent || 0), 0);
                  const totalFailed = group.items.reduce((sum, item) => sum + (item.total_failed || 0), 0);
                  const totalOpens = group.items.reduce((sum, item) => sum + (item.unique_opens || 0), 0);
                  const totalClicks = group.items.reduce((sum, item) => sum + (item.total_clicks || 0), 0);
                  const avgOpenRate = totalSent > 0 ? ((totalOpens / totalSent) * 100).toFixed(1) : "0.0";
                  const avgCtr = totalSent > 0 ? ((totalClicks / totalSent) * 100).toFixed(1) : "0.0";

                  const isGroupAll = group.items.every((c) => selectedIds.includes(c.campaign_id));
                  const isGroupPartial = group.items.some((c) => selectedIds.includes(c.campaign_id)) && !isGroupAll;

                  return (
                    <Fragment key={group.key}>
                      {/* Parent Group Row */}
                      <tr
                        className={`transition-all ${
                          isExpanded
                            ? "bg-blue-50/30 border-b border-blue-100/60"
                            : isGroupAll
                            ? "bg-blue-50/70 hover:bg-blue-50/90"
                            : "hover:bg-slate-50/80"
                        }`}
                      >
                        {/* Group Checkbox */}
                        <td className="py-4 px-3 text-center">
                          <button
                            type="button"
                            onClick={() => handleToggleGroup(group.items)}
                            className="cursor-pointer text-slate-400 hover:text-[#1865F2] transition-colors inline-flex items-center justify-center p-0.5"
                            title={isGroupAll ? "Deselect group" : "Select all dispatches"}
                          >
                            {isGroupAll ? (
                              <CheckSquare className="w-4 h-4 text-[#1865F2]" />
                            ) : isGroupPartial ? (
                              <MinusSquare className="w-4 h-4 text-[#1865F2]" />
                            ) : (
                              <Square className="w-4 h-4 text-slate-300 hover:text-slate-400" />
                            )}
                          </button>
                        </td>

                        {/* Poster Thumbnail with Count Badge */}
                        <td className="py-4 px-3 text-center">
                          {renderPosterCell(displayPosterCampaign, group.items.length)}
                        </td>

                        {/* Subject with Interactive Chevron, Date on Top & Badge */}
                        <td className="py-4 px-4 min-w-[200px] max-w-[280px] sm:max-w-sm">
                          <div className="flex items-start gap-2.5 overflow-hidden">
                            <button
                              type="button"
                              onClick={() => toggleGroupExpand(group.key)}
                              className={`w-6 h-6 rounded-lg mt-0.5 shrink-0 flex items-center justify-center transition-all cursor-pointer border ${
                                isExpanded
                                  ? "bg-[#1865F2] text-white border-[#1865F2] shadow-xs"
                                  : "bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-700 border-slate-200"
                              }`}
                              title={isExpanded ? "Collapse dispatches" : `View ${group.items.length} dispatches`}
                            >
                              <ChevronRight className={`w-3.5 h-3.5 transition-transform duration-200 ${isExpanded ? "rotate-90" : ""}`} />
                            </button>

                            <div className="min-w-0 flex-1 overflow-hidden">
                              {/* Broadcast Date on Top */}
                              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 mb-1">
                                <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                                <span className="text-slate-700 font-bold">
                                  {formatDate(latestCampaign.created_at, latestCampaign.campus_timezone || activeCampus?.timezone)}
                                </span>
                              </div>

                              <div
                                onClick={() => toggleGroupExpand(group.key)}
                                onMouseEnter={(e) =>
                                  handleMouseEnterSubject(
                                    {
                                      subject: group.subject,
                                      body_text: latestCampaign.body_text,
                                      date: formatDate(latestCampaign.created_at, latestCampaign.campus_timezone || activeCampus?.timezone),
                                      sends: group.items.length,
                                      isGroup: true,
                                    },
                                    e
                                  )
                                }
                                onMouseLeave={handleMouseLeaveSubject}
                                className="flex items-center gap-2 cursor-pointer group/sub min-w-0"
                              >
                                <span className="font-bold text-slate-900 group-hover/sub:text-[#1865F2] text-sm truncate min-w-0 leading-snug transition-colors underline decoration-transparent group-hover/sub:decoration-[#1865F2]/40 underline-offset-4">
                                  {group.subject}
                                </span>
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-50 group-hover/sub:bg-blue-100 text-[#1865F2] border border-blue-200/80 shrink-0 transition-colors">
                                  <Layers className="w-3 h-3" />
                                  {group.items.length} sends
                                </span>
                              </div>
                              {latestCampaign.body_text && (
                                <p className="text-xs text-slate-400 truncate mt-0.5" title={latestCampaign.body_text}>
                                  {latestCampaign.body_text}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Dispatch Status */}
                        <td className="py-4 px-4 text-center whitespace-nowrap">
                          <div className="inline-flex flex-col items-center">
                            <span className="font-extrabold text-xs text-slate-900">{totalSent.toLocaleString()} Sent</span>
                            {totalFailed > 0 ? (
                              <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200 mt-0.5">
                                {totalFailed.toLocaleString()} failed
                              </span>
                            ) : (
                              <span className="text-[10px] text-emerald-600 font-semibold mt-0.5">100% delivered</span>
                            )}
                          </div>
                        </td>

                        {/* Opens */}
                        <td className="py-4 px-4 text-center whitespace-nowrap">
                          <div className="inline-flex flex-col items-center">
                            <span className="text-xs font-bold text-blue-600 flex items-center gap-1 bg-blue-50/70 px-2.5 py-0.5 rounded-md border border-blue-100">
                              <Mail className="w-3 h-3 text-blue-500" />
                              {totalOpens.toLocaleString()}
                            </span>
                            <span className="text-[10px] font-semibold text-slate-400 mt-0.5">
                              {avgOpenRate}% Avg
                            </span>
                          </div>
                        </td>

                        {/* Clicks */}
                        <td className="py-4 px-4 text-center whitespace-nowrap">
                          <div className="inline-flex flex-col items-center">
                            <span className="text-xs font-bold text-emerald-700 flex items-center gap-1 bg-emerald-50/70 px-2.5 py-0.5 rounded-md border border-emerald-100">
                              <MousePointerClick className="w-3 h-3 text-emerald-600" />
                              {totalClicks.toLocaleString()}
                            </span>
                            <span className="text-[10px] font-semibold text-slate-400 mt-0.5">
                              {avgCtr}% Avg
                            </span>
                          </div>
                        </td>

                        {/* Parent Actions */}
                        <td className="py-4 px-4 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => toggleGroupExpand(group.key)}
                              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer border ${
                                isExpanded
                                  ? "bg-[#1865F2] text-white border-[#1865F2] shadow-xs"
                                  : "bg-white hover:bg-slate-50 text-slate-700 border-slate-200 shadow-2xs hover:border-slate-300"
                              }`}
                            >
                              <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isExpanded ? "rotate-180" : ""}`} />
                              <span>{isExpanded ? "Hide" : "Dispatches"} ({group.items.length})</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleBulkDeleteGroup(group.items)}
                              className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-all cursor-pointer"
                              title={`Delete all ${group.items.length} dispatches`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* Nested Dispatch History Drawer */}
                      {isExpanded && (
                        <tr key={`${group.key}-expanded`} className="bg-slate-50/60 border-b border-slate-200/90">
                          <td colSpan={7} className="py-3 px-4 sm:px-6">
                            <div className="ml-8 bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden">
                              {/* Sub-table Header */}
                              <div className="bg-gradient-to-r from-slate-50 to-blue-50/30 px-4 py-2.5 border-b border-slate-200/80 flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <Layers className="w-3.5 h-3.5 text-[#1865F2]" />
                                  <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                                    Dispatch History ({group.items.length} sends)
                                  </span>
                                </div>
                                <span className="text-[11px] text-slate-400">
                                  Individual broadcast metrics & recipient logs
                                </span>
                              </div>

                              {/* Dispatches List */}
                              <div className="divide-y divide-slate-100">
                                {group.items.map((c, idx) => {
                                  const isSelected = selectedIds.includes(c.campaign_id);
                                  const sent = c.total_sent || 0;
                                  const failed = c.total_failed || 0;
                                  const opens = c.unique_opens || 0;
                                  const clicks = c.total_clicks || 0;
                                  const openRate = sent > 0 ? ((opens / sent) * 100).toFixed(1) : "0.0";
                                  const ctr = sent > 0 ? ((clicks / sent) * 100).toFixed(1) : "0.0";

                                  return (
                                    <div
                                      key={c.campaign_id}
                                      className={`px-4 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3 transition-colors ${
                                        isSelected ? "bg-blue-50/70" : "hover:bg-slate-50/80"
                                      }`}
                                    >
                                      {/* Left: Checkbox + Dispatch Tag + Date */}
                                      <div className="flex items-center gap-3 min-w-0">
                                        <button
                                          type="button"
                                          onClick={() => handleToggleRow(c.campaign_id)}
                                          className="cursor-pointer text-slate-400 hover:text-[#1865F2] transition-colors inline-flex items-center justify-center p-0.5 shrink-0"
                                          title={isSelected ? "Deselect dispatch" : "Select dispatch"}
                                        >
                                          {isSelected ? (
                                            <CheckSquare className="w-4 h-4 text-[#1865F2]" />
                                          ) : (
                                            <Square className="w-4 h-4 text-slate-300 hover:text-slate-400" />
                                          )}
                                        </button>

                                        <div className="flex items-center gap-2">
                                          <span className="px-2 py-0.5 text-[10px] font-extrabold rounded-md bg-slate-100 text-slate-700 border border-slate-200 shrink-0">
                                            #{group.items.length - idx}
                                          </span>
                                          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                                            <Clock className="w-3.5 h-3.5 text-slate-400" />
                                            <span>{formatDate(c.created_at, c.campus_timezone || activeCampus?.timezone)}</span>
                                          </div>
                                        </div>
                                      </div>

                                      {/* Middle: Metrics Chips */}
                                      <div className="flex items-center gap-4 text-xs font-medium pl-7 md:pl-0">
                                        {/* Sent / Failed */}
                                        <div className="flex items-center gap-1.5">
                                          <span className="font-bold text-slate-800">{sent.toLocaleString()} Sent</span>
                                          {failed > 0 && (
                                            <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded-full border border-rose-200">
                                              {failed.toLocaleString()} failed
                                            </span>
                                          )}
                                        </div>

                                        <span className="text-slate-200">|</span>

                                        {/* Opens */}
                                        <div className="flex items-center gap-1 text-blue-600">
                                          <Mail className="w-3.5 h-3.5 text-blue-500" />
                                          <span className="font-bold">{opens.toLocaleString()}</span>
                                          <span className="text-[11px] text-slate-400 font-semibold">({openRate}%)</span>
                                        </div>

                                        <span className="text-slate-200">|</span>

                                        {/* Clicks */}
                                        <div className="flex items-center gap-1 text-emerald-700">
                                          <MousePointerClick className="w-3.5 h-3.5 text-emerald-600" />
                                          <span className="font-bold">{clicks.toLocaleString()}</span>
                                          <span className="text-[11px] text-slate-400 font-semibold">({ctr}%)</span>
                                        </div>
                                      </div>

                                      {/* Right: Actions */}
                                      <div className="flex items-center gap-2 self-end md:self-auto pl-7 md:pl-0">
                                        <button
                                          type="button"
                                          onClick={() => onViewStats(c.campaign_id)}
                                          className="px-2.5 py-1 rounded-lg bg-blue-50 text-[#1865F2] hover:bg-blue-100 font-semibold text-xs flex items-center gap-1.5 transition-all cursor-pointer border border-blue-200/50"
                                        >
                                          <Eye className="w-3 h-3" />
                                          <span>View Stats</span>
                                        </button>

                                        <button
                                          type="button"
                                          onClick={() => handleDelete(c.campaign_id)}
                                          disabled={deletingId === c.campaign_id}
                                          className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-all disabled:opacity-50 cursor-pointer"
                                          title="Delete this dispatch"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Floating Rich Hover Card for Campaign Subjects */}
      {renderSubjectHoverCard()}

      {/* Comprehensive Sent Campaign Email Preview Modal */}
      {previewModal.isOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[120] bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 md:p-6 animate-fade-in"
            onClick={() => setPreviewModal((prev) => ({ ...prev, isOpen: false }))}
          >
            <div
              className={`relative bg-white border border-slate-200 shadow-2xl shadow-slate-900/20 flex flex-col overflow-hidden transition-all duration-300 animate-scale-in ${
                previewModal.isFullscreen
                  ? "fixed inset-0 w-screen h-screen max-w-none rounded-none border-none"
                  : "w-[96vw] max-w-[1400px] h-[94vh] max-h-[96vh] rounded-3xl"
              }`}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Studio Header (Light Theme) */}
              <div className="flex flex-wrap items-center justify-between px-5 sm:px-6 py-3.5 bg-white border-b border-slate-200/90 gap-3 shrink-0">
                {/* Left: Branding & Campaign Info */}
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#1865F2] border border-blue-200/70 flex items-center justify-center shadow-2xs shrink-0">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm tracking-tight text-slate-900 truncate max-w-xs sm:max-w-md">
                        {previewModal.campaign?.subject || "Sent Email Campaign Preview"}
                      </span>
                      {previewModal.isLoading && (
                        <span className="flex items-center gap-1 text-[10px] font-bold text-[#1865F2] bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200 animate-pulse">
                          <RefreshCw className="w-2.5 h-2.5 animate-spin" />
                          <span>Fetching Server HTML...</span>
                        </span>
                      )}
                    </div>
                    {/* Metadata chips */}
                    <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5 flex-wrap">
                      <span className="font-semibold text-slate-700">
                        {getCampusTeamInfo(previewModal.campaign).name}
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1 font-mono text-[11px] text-slate-500">
                        <Clock className="w-3 h-3 text-slate-400" />
                        {formatDate(previewModal.campaign?.created_at, previewModal.campaign?.campus_timezone || activeCampus?.timezone)}
                      </span>
                      {previewModal.campaign?.total_sent != null && (
                        <>
                          <span>•</span>
                          <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                            {previewModal.campaign.total_sent.toLocaleString()} Delivered
                          </span>
                        </>
                      )}
                      {previewModal.campaign?.unique_opens != null && previewModal.campaign.total_sent > 0 && (
                        <span className="text-[11px] font-bold text-[#1865F2] bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
                          {((previewModal.campaign.unique_opens / previewModal.campaign.total_sent) * 100).toFixed(0)}% Open Rate
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Center / Right Controls */}
                <div className="flex items-center gap-2 flex-wrap ml-auto">
                  {/* Poster vs Email toggle if poster exists */}
                  {previewModal.campaign?.poster_url && (
                    <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200/80">
                      <button
                        type="button"
                        onClick={() => setPreviewModal((prev) => ({ ...prev, viewMode: "email" }))}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                          previewModal.viewMode === "email"
                            ? "bg-white text-[#1865F2] shadow-2xs border border-slate-200/50"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>Email View</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewModal((prev) => ({ ...prev, viewMode: "poster_only" }))}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                          previewModal.viewMode === "poster_only"
                            ? "bg-white text-[#1865F2] shadow-2xs border border-slate-200/50"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        <ImageIcon className="w-3.5 h-3.5" />
                        <span>Poster Image</span>
                      </button>
                    </div>
                  )}

                  {/* Device View Switcher */}
                  {previewModal.viewMode === "email" && (
                    <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200/80">
                      <button
                        type="button"
                        onClick={() => setPreviewModal((prev) => ({ ...prev, device: "desktop" }))}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                          previewModal.device === "desktop"
                            ? "bg-white text-[#1865F2] shadow-2xs border border-slate-200/50"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                        title="Desktop view (880px email canvas)"
                      >
                        <Monitor className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Desktop</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewModal((prev) => ({ ...prev, device: "tablet" }))}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                          previewModal.device === "tablet"
                            ? "bg-white text-[#1865F2] shadow-2xs border border-slate-200/50"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                        title="Tablet view (640px)"
                      >
                        <Laptop className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Tablet</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewModal((prev) => ({ ...prev, device: "mobile" }))}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                          previewModal.device === "mobile"
                            ? "bg-white text-[#1865F2] shadow-2xs border border-slate-200/50"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                        title="Mobile Phone view (390px)"
                      >
                        <Smartphone className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Mobile</span>
                      </button>
                    </div>
                  )}

                  {/* Open in Separate Tab */}
                  <button
                    type="button"
                    onClick={handleOpenInNewTab}
                    className="p-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 hover:text-slate-900 transition-all cursor-pointer shadow-2xs"
                    title="Open in new browser tab"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </button>

                  {/* Toggle Full Screen Modal */}
                  <button
                    type="button"
                    onClick={() => setPreviewModal((prev) => ({ ...prev, isFullscreen: !prev.isFullscreen }))}
                    className="p-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 hover:text-slate-900 transition-all cursor-pointer shadow-2xs"
                    title={previewModal.isFullscreen ? "Exit Full Screen" : "Enter Full Screen"}
                  >
                    {previewModal.isFullscreen ? (
                      <Minimize2 className="w-4 h-4" />
                    ) : (
                      <Maximize2 className="w-4 h-4" />
                    )}
                  </button>

                  {/* Close Modal */}
                  <button
                    type="button"
                    onClick={() => setPreviewModal((prev) => ({ ...prev, isOpen: false }))}
                    className="p-2 rounded-xl bg-slate-50 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 text-slate-500 hover:text-rose-600 transition-all cursor-pointer shadow-2xs ml-1"
                    title="Close preview (Esc)"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Studio Canvas Area (Clean Light Studio Grid) */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-100/90 [background-image:radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:20px_20px] flex justify-center items-start">
                {previewModal.viewMode === "poster_only" && previewModal.campaign?.poster_url ? (
                  <PosterOnlyView
                    src={previewModal.campaign.poster_url}
                    onSwitchToEmail={() => setPreviewModal((prev) => ({ ...prev, viewMode: "email" }))}
                  />
                ) : previewModal.device === "mobile" ? (
                  /* Realistic iPhone Phone Mockup (Silver / Slate Style) */
                  <div className="my-auto w-[390px] h-[820px] max-h-[82vh] rounded-[48px] bg-slate-800 p-3 shadow-2xl border-4 border-slate-300 ring-1 ring-slate-400/20 relative flex flex-col transition-all duration-300 shrink-0">
                    {/* Dynamic Island Pill */}
                    <div className="w-24 h-5 bg-black rounded-full mx-auto mb-2 shrink-0 flex items-center justify-end px-2">
                      <div className="w-2 h-2 rounded-full bg-slate-800" />
                    </div>

                    {/* Phone Screen */}
                    <div className="rounded-[36px] overflow-hidden bg-white flex-1 relative flex flex-col shadow-inner">
                      {/* Mobile status bar */}
                      <div className="bg-slate-100 px-5 py-1.5 flex items-center justify-between text-[11px] font-bold text-slate-700 shrink-0 border-b border-slate-200/60">
                        <span>9:41</span>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-bold text-slate-500">5G</span>
                          <div className="w-4 h-2 rounded-xs border border-slate-600 p-0.5 flex items-center">
                            <div className="w-full h-full bg-slate-800 rounded-2xs" />
                          </div>
                        </div>
                      </div>

                      {/* Mobile Mail app bar */}
                      <div className="bg-slate-50 px-3 py-2 border-b border-slate-200/80 flex items-center justify-between shrink-0">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-6 h-6 rounded-full bg-[#1865F2] text-white flex items-center justify-center text-[10px] font-black shrink-0">
                            iC
                          </div>
                          <div className="min-w-0">
                            <p className="text-[11px] font-bold text-slate-800 truncate leading-tight">
                              {getCampusTeamInfo(previewModal.campaign).name}
                            </p>
                            <p className="text-[9px] text-slate-400 truncate leading-tight">
                              {previewModal.campaign?.subject}
                            </p>
                          </div>
                        </div>
                        <span className="text-[10px] font-bold text-[#1865F2] bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200/50 shrink-0">
                          Mobile View
                        </span>
                      </div>

                      {/* Mobile iframe */}
                      <div className="flex-1 bg-white overflow-hidden relative">
                        <iframe
                          title="Mobile Sent Email Preview"
                          srcDoc={previewModal.html}
                          className="w-full h-full border-0 bg-white"
                          sandbox="allow-same-origin allow-popups allow-forms"
                        />
                      </div>

                      {/* Bottom iOS Home Indicator */}
                      <div className="h-4 bg-white flex items-center justify-center shrink-0">
                        <div className="w-28 h-1 bg-slate-400 rounded-full" />
                      </div>
                    </div>
                  </div>
                ) : (
                  /* Desktop / Tablet Webmail Mockup (Clean Light Window) */
                  <div
                    className={`my-auto bg-white rounded-2xl shadow-xl border border-slate-300/80 overflow-hidden flex flex-col transition-all duration-300 ${
                      previewModal.device === "tablet"
                        ? "w-[660px] h-[82vh]"
                        : "w-full max-w-[900px] h-[84vh]"
                    }`}
                  >
                    {/* Chrome / Mac style Window Top Bar (Light) */}
                    <div className="bg-slate-100 border-b border-slate-200 px-4 py-2.5 flex items-center justify-between shrink-0 select-none">
                      {/* Mac traffic light buttons */}
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-[#ff5f56] border border-[#e0443e]/50" />
                        <div className="w-3 h-3 rounded-full bg-[#ffbd2e] border border-[#dea123]/50" />
                        <div className="w-3 h-3 rounded-full bg-[#27c93f] border border-[#1aab29]/50" />
                      </div>

                      {/* URL / Email subject address bar */}
                      <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-mono text-slate-600 max-w-sm sm:max-w-md w-full justify-center truncate mx-3 shadow-2xs">
                        <Lock className="w-3 h-3 text-emerald-600 shrink-0" />
                        <span className="text-slate-500">https://mail.google.com/mail/u/0/#inbox/</span>
                        <span className="text-slate-400 truncate">{previewModal.campaign?.campaign_id?.slice(0, 8)}</span>
                      </div>

                      {/* Open In New Window */}
                      <button
                        type="button"
                        onClick={handleOpenInNewTab}
                        className="p-1 text-slate-400 hover:text-slate-700 rounded hover:bg-slate-200 transition-colors cursor-pointer"
                        title="Open in new window"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Simulated Email Client Top Bar */}
                    <div className="bg-slate-50/80 border-b border-slate-200/80 px-5 py-3 shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-slate-900 text-sm truncate">
                            {previewModal.campaign?.subject || "Email Broadcast"}
                          </span>
                          <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200 shrink-0">
                            Inbox
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-slate-500 text-[11px] mt-0.5 flex-wrap">
                          <span className="font-semibold text-slate-700">
                            {getCampusTeamInfo(previewModal.campaign).name}
                          </span>
                          <span>&lt;marketing@levelUpskools.com&gt;</span>
                          <span>•</span>
                          <span>To: <strong className="text-slate-700">Campus Families</strong></span>
                        </div>
                      </div>
                      <div className="text-[11px] text-slate-400 shrink-0 font-medium">
                        {formatDate(previewModal.campaign?.created_at, previewModal.campaign?.campus_timezone || activeCampus?.timezone)}
                      </div>
                    </div>

                    {/* Actual Email Content iframe */}
                    <div className="flex-1 bg-white overflow-hidden relative">
                      <iframe
                        title="Sent Email Broadcast Preview"
                        srcDoc={previewModal.html}
                        className="w-full h-full border-0 bg-white"
                        sandbox="allow-same-origin allow-popups allow-forms"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
