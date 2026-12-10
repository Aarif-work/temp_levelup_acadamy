import { useState, useMemo } from "react";
import {
  UploadCloud,
  FileCheck,
  AlertCircle,
  CheckCircle,
  Trash2,
  Play,
  Code,
  Plus,
  X,
  Table,
  Columns3,
  Shield,
  ClipboardList,
  FileText,
  ShieldAlert,
  Settings,
  Save,
  FolderOpen
} from "lucide-react";
import { useDataStore } from "../../store/useDataStore";
import api from "../../utils/api";
import { Button } from "../../components/ui/Button";
import { Modal } from "../../components/ui/Modal";

const SHEET_ROLES = {
  roster: {
    label: "Roster",
    Icon: ClipboardList,
    iconColor: "text-blue-600",
    color: "from-blue-500/10 to-indigo-500/10",
    border: "border-blue-200/60",
    badge: "bg-blue-50 text-blue-700 border-blue-100",
    matchBy: "Name",
    defaultColumns: {
      Name: ["Name", "Student Name", "Child's Name"],
      camp_name: ["Camp Name", "Camp Preference"],
      Dates: ["Dates", "Date"]
    },
    defaultChecks: [
      { field_name: "Camp Name", csv_field: "camp_name", db_path: "camp.camp_name", comparison: "contains", severity: "ERROR" }
    ]
  },
  registration: {
    label: "Registration",
    Icon: FileText,
    iconColor: "text-emerald-600",
    color: "from-emerald-500/10 to-teal-500/10",
    border: "border-emerald-200/60",
    badge: "bg-emerald-50 text-emerald-700 border-emerald-100",
    matchBy: "Name",
    defaultColumns: {
      Name: ["Student Name", "Child Name"],
      "Email 1": ["Email 1", "Parent Email"],
      "Phone 1": ["Phone 1", "Contact Phone"],
      Date: ["Dates", "Date"]
    },
    defaultChecks: [
      { field_name: "Parent Email 1", csv_field: "Email 1", db_path: "student.parent.parent_email", comparison: "email", severity: "WARNING" },
      { field_name: "Parent Phone", csv_field: "Phone 1", db_path: "student.parent.parent_phone", comparison: "phone", severity: "ERROR" }
    ]
  },
  responses: {
    label: "Consent Form",
    Icon: ShieldAlert,
    iconColor: "text-amber-600",
    color: "from-amber-500/10 to-orange-500/10",
    border: "border-amber-200/60",
    badge: "bg-amber-50 text-amber-700 border-amber-100",
    matchBy: "Name",
    defaultColumns: {
      Name: ["Child's Name", "Student Name"],
      "Parent Email": ["Parent Email", "Email Address"]
    },
    defaultChecks: [
      { field_name: "Parent Email", csv_field: "Parent Email", db_path: "student.parent.parent_email", comparison: "email", severity: "WARNING" }
    ]
  },
  custom: {
    label: "Custom",
    Icon: Settings,
    iconColor: "text-violet-600",
    color: "from-violet-500/10 to-purple-500/10",
    border: "border-violet-200/60",
    badge: "bg-violet-50 text-violet-700 border-violet-100",
    matchBy: "Name",
    defaultColumns: {
      Name: ["Student Name", "Name"]
    },
    defaultChecks: []
  }
};

const generateConfigForCount = (count) => {
  const roles = ["roster", "registration", "responses", "custom", "custom"];
  const config = { sheets: [] };
  for (let i = 0; i < count; i++) {
    const role = roles[i] || "custom";
    const def = SHEET_ROLES[role];
    config.sheets.push({
      file_index: i,
      sheet_type: role,
      match_by: def.matchBy,
      column_mapping: { ...def.defaultColumns },
      checks: [...def.defaultChecks]
    });
  }
  return JSON.stringify(config, null, 2);
};

export default function CsvValidation({ campId, campusId }) {
  const { campuses, camps } = useDataStore();

  const activeCampus = campuses.find((c) => String(c.campus_id || c.id) === String(campusId));
  const activeCamp = camps.find((c) => String(c.id) === String(campId));

  const initialCampusName = useMemo(() => {
    if (activeCampus) return activeCampus.campus_name || activeCampus.name || "";
    return "";
  }, [activeCampus]);

  const initialWeekDate = useMemo(() => {
    if (activeCamp) {
      const dateStr = activeCamp.weekStartDate || activeCamp.startDate || activeCamp.week_start_date || "";
      if (dateStr) return dateStr.split("T")[0];
    }
    return "";
  }, [activeCamp]);

  const [campusName, setCampusName] = useState("");
  const [weekStartDate, setWeekStartDate] = useState("");
  const [numSheets, setNumSheets] = useState(2);
  const [configStr, setConfigStr] = useState(generateConfigForCount(2));
  const [uploadedFiles, setUploadedFiles] = useState({});
  const [showJson, setShowJson] = useState(false);
  const [activeSheetTab, setActiveSheetTab] = useState(0);

  const [isValidating, setIsValidating] = useState(false);
  const [validationResult, setValidationResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [activeFilter, setActiveFilter] = useState("ALL");
  const [searchTerm, setSearchTerm] = useState("");

  // Drag-and-drop state
  const [isDragging, setIsDragging] = useState(false);

  // Template state
  const [templates, setTemplates] = useState(() => {
    try {
      const saved = localStorage.getItem("csv_validation_templates");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [selectedTemplateName, setSelectedTemplateName] = useState("");
  const [newTemplateName, setNewTemplateName] = useState("");
  const [showSaveTemplateModal, setShowSaveTemplateModal] = useState(false);

  // Sync campus name when activeCampus changes
  const [lastCampusId, setLastCampusId] = useState(null);
  const currentCampusId = activeCampus?.campus_id || activeCampus?.id || null;
  if (currentCampusId !== lastCampusId) {
    setLastCampusId(currentCampusId);
    if (initialCampusName) setCampusName(initialCampusName);
  }

  // Sync week date when activeCamp changes
  const [lastCampId, setLastCampId] = useState(null);
  const currentCampId = activeCamp?.id || null;
  if (currentCampId !== lastCampId) {
    setLastCampId(currentCampId);
    if (initialWeekDate) setWeekStartDate(initialWeekDate);
  }

  let parsedConfig = null;
  try { parsedConfig = JSON.parse(configStr); } catch { /* ignore */ }
  const configSheets = parsedConfig?.sheets || [];

  const updateSheetConfig = (fileIdx, updater) => {
    try {
      const parsed = JSON.parse(configStr);
      const nextSheets = parsed.sheets.map(s =>
        s.file_index === fileIdx ? updater(s) : s
      );
      setConfigStr(JSON.stringify({ ...parsed, sheets: nextSheets }, null, 2));
    } catch { /* ignore */ }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e, fileIndex) => {
    e.preventDefault();
    setIsDragging(false);
    const f = e.dataTransfer.files?.[0];
    if (f && f.name.endsWith('.csv')) {
      setUploadedFiles(prev => ({ ...prev, [fileIndex]: f }));
      parseCSVHeaders(f, fileIndex);
    }
  };

  const saveTemplate = () => {
    if (!newTemplateName.trim()) return;
    const name = newTemplateName.trim();
    const newTpl = {
      name,
      numSheets,
      config: configStr
    };
    const nextTemplates = [...templates.filter(t => t.name !== name), newTpl];
    setTemplates(nextTemplates);
    localStorage.setItem("csv_validation_templates", JSON.stringify(nextTemplates));
    setSelectedTemplateName(name);
    setNewTemplateName("");
    setShowSaveTemplateModal(false);
  };

  const loadTemplate = (name) => {
    const tpl = templates.find(t => t.name === name);
    if (tpl) {
      setNumSheets(tpl.numSheets);
      setConfigStr(tpl.config);
      setSelectedTemplateName(name);
      setActiveSheetTab(0);
    }
  };

  const deleteTemplate = (name, e) => {
    e.stopPropagation();
    const nextTemplates = templates.filter(t => t.name !== name);
    setTemplates(nextTemplates);
    localStorage.setItem("csv_validation_templates", JSON.stringify(nextTemplates));
    if (selectedTemplateName === name) {
      setSelectedTemplateName("");
    }
  };

  // Parse CSV header row from an uploaded file
  const parseCSVHeaders = (file, fileIndex) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target.result;
      const firstLine = text.split(/\r?\n/)[0];
      if (!firstLine) return;

      // Parse CSV header — handles quoted fields with commas inside
      const headers = [];
      let current = "";
      let inQuotes = false;
      for (let i = 0; i < firstLine.length; i++) {
        const ch = firstLine[i];
        if (ch === '"') {
          inQuotes = !inQuotes;
        } else if (ch === "," && !inQuotes) {
          headers.push(current.trim());
          current = "";
        } else {
          current += ch;
        }
      }
      headers.push(current.trim());

      // Filter out empty headers
      const cleanHeaders = headers.filter(h => h.length > 0);
      if (cleanHeaders.length === 0) return;

      // Merge CSV headers with existing column mappings
      updateSheetConfig(fileIndex, (s) => {
        const existingMapping = s.column_mapping || {};
        const mergedMapping = { ...existingMapping };
        cleanHeaders.forEach(h => {
          if (!(h in mergedMapping)) {
            mergedMapping[h] = [];
          }
        });
        return { ...s, column_mapping: mergedMapping };
      });
    };
    reader.readAsText(file.slice(0, 4096));
  };

  const handleRunValidation = async () => {
    setErrorMsg("");
    setValidationResult(null);

    for (const sheet of configSheets) {
      if (!uploadedFiles[String(sheet.file_index)]) {
        setErrorMsg("Please upload a CSV file for: " + (SHEET_ROLES[sheet.sheet_type]?.label || sheet.sheet_type).toUpperCase());
        return;
      }
    }

    try { JSON.parse(configStr); } catch {
      setErrorMsg("Invalid JSON configuration. Please correct the syntax.");
      return;
    }

    setIsValidating(true);
    const formData = new FormData();
    const sortedSheets = [...configSheets].sort((a, b) => a.file_index - b.file_index);

    // Sanitize config before sending to remove ghost state mappings
    const sanitizedConfig = {
      ...parsedConfig,
      sheets: sortedSheets.map(s => {
        const validChecks = (s.checks || []).map(chk => {
          if (chk.csv_field && s.column_mapping && !(chk.csv_field in s.column_mapping)) {
            return { ...chk, csv_field: "" };
          }
          return chk;
        });
        return { ...s, checks: validChecks };
      })
    };
    const finalConfigStr = JSON.stringify(sanitizedConfig);

    for (const sheet of sortedSheets) {
      const file = uploadedFiles[String(sheet.file_index)];
      if (file) {
        formData.append("files", file);
      }
    }
    formData.append("config", finalConfigStr);

    const cleanCampusName = campusName.trim();

    try {
      const response = await api.post(
        "/admin/validate-camp-data-csv?campus_name=" + encodeURIComponent(cleanCampusName) + "&week_start_date=" + encodeURIComponent(weekStartDate),
        formData
      );
      setValidationResult(response.data);
    } catch (err) {
      console.error("Validation API error:", err.response?.data);
      const detail = err.response?.data?.detail;
      if (typeof detail === "string") {
        setErrorMsg(detail);
      } else if (Array.isArray(detail)) {
        setErrorMsg(detail.map(d => d.msg || JSON.stringify(d)).join("; "));
      } else {
        setErrorMsg(err.response?.data?.message || err.message || "An unexpected error occurred.");
      }
    } finally {
      setIsValidating(false);
    }
  };

  const mismatches = validationResult?.mismatches || [];
  const perfectMatches = validationResult?.perfect_matches || [];
  
  const filteredMismatches = mismatches.filter((m) => {
    if (activeFilter === "PERFECT") return false;
    const matchesFilter = activeFilter === "ALL" ? true : m.severity === activeFilter;
    const matchesSearch = searchTerm ? m.student_name?.toLowerCase().includes(searchTerm.toLowerCase()) : true;
    return matchesFilter && matchesSearch;
  });

  const filteredPerfectMatches = perfectMatches.filter((m) => {
    if (activeFilter !== "ALL" && activeFilter !== "PERFECT") return false;
    const matchesSearch = searchTerm ? m.student_name?.toLowerCase().includes(searchTerm.toLowerCase()) : true;
    return matchesSearch;
  });

  const activeSheet = configSheets[activeSheetTab] || configSheets[0];
  const activeRole = activeSheet ? SHEET_ROLES[activeSheet.sheet_type] || SHEET_ROLES.custom : SHEET_ROLES.custom;

  return (
    <div className="space-y-6 font-sans pb-12">
      {/* Top Bar: Metadata + Controls */}
      <div className="bg-white/80 backdrop-blur-xl border border-slate-200/80 rounded-2xl shadow-3xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-end gap-4">
          <div className="flex-1 min-w-[160px]">
            <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Campus</label>
            <input
              type="text"
              value={campusName}
              onChange={(e) => setCampusName(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-[#1865F2]/40 focus:bg-white transition-all font-semibold"
            />
          </div>
          <div className="min-w-[150px]">
            <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Week Start (Monday)</label>
            <input
              type="date"
              value={weekStartDate}
              onChange={(e) => setWeekStartDate(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-[#1865F2]/40 focus:bg-white transition-all font-semibold"
            />
          </div>
          <div className="min-w-[120px]">
            <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Sheets</label>
            <select
              value={numSheets}
              onChange={(e) => {
                const val = parseInt(e.target.value);
                setNumSheets(val);
                setConfigStr(generateConfigForCount(val));
                setActiveSheetTab(0);
              }}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl outline-none font-semibold"
            >
              {[1, 2, 3, 4, 5].map(n => (
                <option key={n} value={n}>{n} {n === 1 ? "Sheet" : "Sheets"}</option>
              ))}
            </select>
          </div>

          {/* Templates Section */}
          <div className="min-w-[180px]">
            <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5 flex items-center gap-1">
              <FolderOpen className="w-2.5 h-2.5" /> Rule Template
            </label>
            <div className="flex gap-1.5">
              <select
                value={selectedTemplateName}
                onChange={(e) => loadTemplate(e.target.value)}
                className="flex-1 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl outline-none font-semibold"
              >
                <option value="">-- Custom Config --</option>
                {templates.map(t => (
                  <option key={t.name} value={t.name}>{t.name}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setShowSaveTemplateModal(true)}
                className="p-2 bg-slate-50 text-slate-500 hover:text-[#1865F2] hover:bg-[#1865F2]/5 border border-slate-200 rounded-xl transition-all"
                title="Save current config as template"
              >
                <Save className="w-4 h-4" />
              </button>
              {selectedTemplateName && (
                <button
                  type="button"
                  onClick={(e) => deleteTemplate(selectedTemplateName, e)}
                  className="p-2 bg-slate-50 text-slate-500 hover:text-rose-600 hover:bg-rose-50 border border-slate-200 rounded-xl transition-all"
                  title="Delete selected template"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div className="flex items-end gap-2">
            <button
              onClick={() => setShowJson(!showJson)}
              className={"flex items-center gap-1.5 px-3 py-2 text-[10px] font-bold rounded-xl border transition-all " + (
                showJson
                  ? "bg-slate-900 text-white border-slate-700"
                  : "bg-slate-50 text-slate-500 border-slate-200 hover:border-slate-300"
              )}
            >
              <Code className="w-3 h-3" />
              JSON
            </button>
          </div>
        </div>
      </div>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">

        {/* Left Panel: Sheet Tabs + Config */}
        <div className="xl:col-span-5 space-y-5">

          {/* Sheet Tab Bar */}
          <div className="flex items-center gap-1.5 bg-white/70 backdrop-blur-xl border border-slate-200/80 rounded-xl p-1 shadow-3xs overflow-x-auto">
            {configSheets.map((sheet, idx) => {
              const role = SHEET_ROLES[sheet.sheet_type] || SHEET_ROLES.custom;
              const isActive = idx === activeSheetTab;
              return (
                <button
                  key={idx}
                  onClick={() => setActiveSheetTab(idx)}
                  className={"flex items-center gap-1.5 px-3 py-2 rounded-lg text-[10px] font-bold transition-all whitespace-nowrap " + (
                    isActive
                      ? "bg-white text-slate-800 shadow-sm border border-slate-200/80"
                      : "text-slate-500 hover:text-slate-700 hover:bg-slate-50"
                  )}
                >
                  <role.Icon className={"w-3.5 h-3.5 " + role.iconColor} />
                  <span>{role.label}</span>
                </button>
              );
            })}
          </div>

          {showJson ? (
            <div className="bg-white/70 backdrop-blur-xl border border-slate-200/80 rounded-2xl p-4 shadow-3xs">
              <textarea
                value={configStr}
                onChange={(e) => setConfigStr(e.target.value)}
                rows={16}
                className="w-full p-3 text-[10.5px] font-mono bg-slate-900 text-slate-100 rounded-xl outline-none focus:ring-1 focus:ring-[#1865F2]/40 transition-all leading-normal"
              />
            </div>
          ) : activeSheet ? (
            <div className={"bg-gradient-to-br " + activeRole.color + " backdrop-blur-xl border " + activeRole.border + " rounded-2xl overflow-hidden shadow-3xs"}>
              {/* Sheet Header */}
              <div className="px-5 py-3.5 border-b border-slate-200/40 bg-white/50 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <activeRole.Icon className={"w-5 h-5 " + activeRole.iconColor} />
                  <div>
                    <h3 className="text-[13px] font-black text-slate-800">{activeRole.label}</h3>
                    <p className="text-[9px] text-slate-450 font-semibold mt-0.5">File Index {activeSheet.file_index}</p>
                  </div>
                </div>
                <select
                  value={activeSheet.sheet_type}
                  onChange={(e) => {
                    const newRole = e.target.value;
                    const def = SHEET_ROLES[newRole] || SHEET_ROLES.custom;
                    updateSheetConfig(activeSheet.file_index, (s) => ({
                      ...s,
                      sheet_type: newRole,
                      match_by: def.matchBy,
                      column_mapping: { ...def.defaultColumns },
                      checks: [...def.defaultChecks]
                    }));
                  }}
                  className="px-2.5 py-1.5 text-[10px] font-bold bg-white border border-slate-200 rounded-lg outline-none cursor-pointer shadow-sm"
                >
                  {Object.entries(SHEET_ROLES).map(([key, val]) => (
                    <option key={key} value={key}>{val.label}</option>
                  ))}
                </select>
              </div>

              {/* File Drag-and-Drop Upload Slot */}
              <div className="px-5 py-3 border-b border-slate-200/30 bg-white/30">
                {uploadedFiles[activeSheet.file_index] ? (
                  <div className="flex items-center justify-between p-2.5 bg-white/80 border border-emerald-200/60 rounded-xl animate-in fade-in zoom-in-95 duration-150">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                      <span className="text-[11px] font-bold text-slate-700 truncate">{uploadedFiles[activeSheet.file_index].name}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setUploadedFiles(prev => { const n = { ...prev }; delete n[activeSheet.file_index]; return n; })}
                      className="p-1 hover:bg-rose-50 rounded-lg text-slate-400 hover:text-rose-600 transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <label
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={(e) => handleDrop(e, activeSheet.file_index)}
                    className={`flex flex-col items-center justify-center gap-1.5 p-4 border-2 border-dashed rounded-xl transition-all cursor-pointer ${
                      isDragging
                        ? "border-[#1865F2] bg-[#1865F2]/5"
                        : "border-slate-350 bg-white/40 hover:bg-white/70 hover:border-[#1865F2]/30"
                    }`}
                  >
                    <UploadCloud className="w-5 h-5 text-slate-400" />
                    <div className="text-[10px] font-bold text-slate-600 text-center">
                      <span className="text-[#1865F2] underline">Click to upload</span> or drag and drop
                    </div>
                    <span className="text-[8px] text-slate-400 font-semibold uppercase">{activeRole.label} CSV</span>
                    <input
                      type="file"
                      accept=".csv"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          setUploadedFiles(prev => ({ ...prev, [activeSheet.file_index]: f }));
                          parseCSVHeaders(f, activeSheet.file_index);
                        }
                      }}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              {/* Match By */}
              <div className="px-5 py-3 border-b border-slate-200/30 bg-white/20">
                <label className="block text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1.5">
                  Which column contains the Student's Name?
                </label>
                <input
                  type="text"
                  value={activeSheet.match_by || ""}
                  onChange={(e) => {
                    const val = e.target.value;
                    updateSheetConfig(activeSheet.file_index, (s) => ({
                      ...s,
                      match_by: val
                    }));
                  }}
                  placeholder="e.g. Student Name, Child's Full Name"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-205 rounded-xl outline-none focus:border-[#1865F2]/40 transition-all font-semibold"
                />
              </div>

              {/* Column Mapping Table */}
              <div className="px-5 py-3 border-b border-slate-200/20 space-y-2 bg-white/10">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-[9px] font-black text-slate-500 uppercase tracking-widest">
                    <Columns3 className="w-3 h-3" />
                    CSV Column Headers
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      let base = "New Column";
                      let counter = 1;
                      const mapping = activeSheet.column_mapping || {};
                      while (mapping[base + " " + counter] !== undefined) counter++;
                      updateSheetConfig(activeSheet.file_index, (s) => ({
                        ...s,
                        column_mapping: { ...s.column_mapping, [base + " " + counter]: [] }
                      }));
                    }}
                    className="flex items-center gap-1 text-[9px] font-black text-[#1865F2] hover:underline"
                  >
                    <Plus className="w-3 h-3" /> Add Column
                  </button>
                </div>

                <div className="bg-white/70 rounded-xl border border-slate-200/50 divide-y divide-slate-100/80 overflow-hidden max-h-[160px] overflow-y-auto">
                  {Object.keys(activeSheet.column_mapping || {}).length === 0 ? (
                    <p className="text-[10px] text-slate-400 font-semibold italic p-3 text-center">No columns mapped yet. Upload a CSV to autopopulate.</p>
                  ) : (
                    Object.keys(activeSheet.column_mapping || {}).map((fieldKey, colIdx) => (
                      <div key={fieldKey} className="flex items-center gap-0 group">
                        <span className="w-7 text-center text-[9px] font-black text-slate-300 shrink-0">{colIdx + 1}</span>
                        <input
                          type="text"
                          defaultValue={fieldKey}
                          onBlur={(e) => {
                            const newKey = e.target.value.trim();
                            if (newKey && newKey !== fieldKey) {
                              updateSheetConfig(activeSheet.file_index, (s) => {
                                const nextMap = { ...s.column_mapping };
                                nextMap[newKey] = nextMap[fieldKey];
                                delete nextMap[fieldKey];
                                const nextChecks = (s.checks || []).map(c =>
                                  c.csv_field === fieldKey ? { ...c, csv_field: newKey } : c
                                );
                                return { ...s, column_mapping: nextMap, checks: nextChecks };
                              });
                            }
                          }}
                          className="flex-1 px-3 py-2 text-[11px] font-semibold text-slate-700 bg-transparent outline-none border-none focus:bg-blue-50/30 transition-all"
                          placeholder="Column header name"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            updateSheetConfig(activeSheet.file_index, (s) => {
                              const nextMap = { ...s.column_mapping };
                              delete nextMap[fieldKey];
                              const nextChecks = (s.checks || []).filter(c => c.csv_field !== fieldKey);
                              return { ...s, column_mapping: nextMap, checks: nextChecks };
                            });
                          }}
                          className="p-2 text-slate-300 hover:text-rose-500 transition-colors opacity-0 group-hover:opacity-100 shrink-0"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Interactive Rule Builder */}
              <div className="px-5 pb-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-[9px] font-black text-slate-500 uppercase tracking-widest">
                    <Shield className="w-3 h-3" />
                    Validation Rules
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      updateSheetConfig(activeSheet.file_index, (s) => {
                        const newRule = {
                          field_name: "Check Field",
                          csv_field: Object.keys(s.column_mapping || {})[0] || "",
                          db_path: "student.full_name",
                          comparison: "equals",
                          severity: "ERROR"
                        };
                        const nextMap = { ...s.column_mapping };
                        if (newRule.csv_field && !(newRule.csv_field in nextMap)) {
                          nextMap[newRule.csv_field] = [newRule.csv_field];
                        }
                        return {
                          ...s,
                          checks: [...(s.checks || []), newRule],
                          column_mapping: nextMap
                        };
                      });
                    }}
                    className="flex items-center gap-1 text-[9px] font-black text-[#1865F2] hover:underline"
                  >
                    <Plus className="w-3 h-3" /> Add Rule
                  </button>
                </div>

                {(activeSheet.checks || []).length === 0 ? (
                  <p className="text-[10px] text-slate-400 font-semibold italic text-center py-2">No validation rules configured for this sheet.</p>
                ) : (
                  <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                    {(activeSheet.checks || []).map((check, cIdx) => (
                      <div key={cIdx} className="space-y-3 p-3 bg-white/80 border border-slate-200/50 rounded-xl relative group shadow-3xs animate-in fade-in zoom-in-95 duration-100">
                        <button
                          type="button"
                          onClick={() => {
                            updateSheetConfig(activeSheet.file_index, (s) => {
                              const nextChecks = (s.checks || []).filter((_, idx) => idx !== cIdx);
                              return { ...s, checks: nextChecks };
                            });
                          }}
                          className="absolute top-2.5 right-2.5 p-1 text-slate-400 hover:text-rose-600 transition-colors"
                          title="Delete Rule"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[8px] font-black text-slate-450 uppercase mb-1">Rule Name</label>
                            <input
                              type="text"
                              value={check.field_name || ""}
                              onChange={(e) => {
                                const val = e.target.value;
                                updateSheetConfig(activeSheet.file_index, (s) => {
                                  const nextChecks = [...(s.checks || [])];
                                  nextChecks[cIdx] = { ...nextChecks[cIdx], field_name: val };
                                  return { ...s, checks: nextChecks };
                                });
                              }}
                              placeholder="e.g. Check Parent Phone"
                              className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-[#1865F2]/40 focus:bg-white transition-all font-semibold"
                            />
                          </div>

                          <div>
                            <label className="block text-[8px] font-black text-slate-455 uppercase mb-1">CSV Column</label>
                            <select
                              value={(activeSheet.column_mapping && check.csv_field in activeSheet.column_mapping) ? check.csv_field : ""}
                              onChange={(e) => {
                                const val = e.target.value;
                                updateSheetConfig(activeSheet.file_index, (s) => {
                                  const nextChecks = [...(s.checks || [])];
                                  nextChecks[cIdx] = { ...nextChecks[cIdx], csv_field: val };
                                  const nextMap = { ...s.column_mapping };
                                  if (val && !(val in nextMap)) {
                                    nextMap[val] = [val];
                                  }
                                  return { ...s, checks: nextChecks, column_mapping: nextMap };
                                });
                              }}
                              className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg outline-none cursor-pointer font-semibold"
                            >
                              <option value="">-- Select --</option>
                              {Object.keys(activeSheet.column_mapping || {}).map((header) => (
                                <option key={header} value={header}>{header}</option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-1.5">
                          <div>
                            <label className="block text-[8px] font-black text-slate-450 uppercase mb-1">Compare DB</label>
                            <select
                              value={check.db_path || "student.full_name"}
                              onChange={(e) => {
                                const val = e.target.value;
                                updateSheetConfig(activeSheet.file_index, (s) => {
                                  const nextChecks = [...(s.checks || [])];
                                  nextChecks[cIdx] = { ...nextChecks[cIdx], db_path: val };
                                  return { ...s, checks: nextChecks };
                                });
                              }}
                              className="w-full px-1.5 py-1.5 text-[10px] bg-slate-50 border border-slate-200 rounded-lg outline-none cursor-pointer font-semibold"
                            >
                              <option value="student.age">Student Age</option>
                              <option value="student.first_name">Student First Name</option>
                              <option value="student.full_name">Student Full Name</option>
                              <option value="student.parent.full_name">Parent Full Name</option>
                              <option value="student.parent.parent_phone">Parent 1 Phone</option>
                              <option value="student.parent.parent_email">Parent 1 Email</option>
                              <option value="student.parent.parent_phone_2">Parent 2 Phone</option>
                              <option value="student.parent.parent_email_2">Parent 2 Email</option>
                              <option value="camp.camp_name">Camp Name</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-[8px] font-black text-slate-450 uppercase mb-1">Strictness</label>
                            <select
                              value={check.comparison || "equals"}
                              onChange={(e) => {
                                const val = e.target.value;
                                updateSheetConfig(activeSheet.file_index, (s) => {
                                  const nextChecks = [...(s.checks || [])];
                                  nextChecks[cIdx] = { ...nextChecks[cIdx], comparison: val };
                                  return { ...s, checks: nextChecks };
                                });
                              }}
                              className="w-full px-1.5 py-1.5 text-[10px] bg-slate-50 border border-slate-200 rounded-lg outline-none cursor-pointer font-semibold"
                            >
                              <option value="equals">Exact Text</option>
                              <option value="phone">Phone Match</option>
                              <option value="email">Smart Email</option>
                              <option value="contains">Contains Text</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-[8px] font-black text-slate-450 uppercase mb-1">Severity</label>
                            <select
                              value={check.severity || "ERROR"}
                              onChange={(e) => {
                                const val = e.target.value;
                                updateSheetConfig(activeSheet.file_index, (s) => {
                                  const nextChecks = [...(s.checks || [])];
                                  nextChecks[cIdx] = { ...nextChecks[cIdx], severity: val };
                                  return { ...s, checks: nextChecks };
                                });
                              }}
                              className="w-full px-1.5 py-1.5 text-[10px] bg-slate-50 border border-slate-200 rounded-lg outline-none cursor-pointer font-semibold"
                            >
                              <option value="ERROR">Critical Error</option>
                              <option value="WARNING">Minor Warning</option>
                            </select>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : null}

          {/* Error Message */}
          {errorMsg && (
            <div className="flex items-start gap-2.5 p-3.5 bg-rose-50 border border-rose-150 text-rose-750 text-xs font-bold rounded-2xl text-left">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-500 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Run Button */}
          <Button
            variant="primary"
            onClick={handleRunValidation}
            disabled={isValidating}
            className="w-full !rounded-2xl h-12 text-xs font-extrabold shadow-sm hover:scale-[1.01] transition-transform"
          >
            {isValidating ? (
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                <span>Validating Data...</span>
              </div>
            ) : (
              <div className="flex items-center justify-center gap-2">
                <Play className="w-4 h-4 fill-current" />
                <span>Run Validation Engine</span>
              </div>
            )}
          </Button>
        </div>

        {/* Right Panel: Results */}
        <div className="xl:col-span-7">
          {!validationResult && !isValidating && (
            <div className="bg-white/60 backdrop-blur-xl border border-slate-200/80 rounded-2xl py-24 px-6 text-center shadow-3xs">
              <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-4">
                <Table className="w-7 h-7 text-slate-300" />
              </div>
              <h4 className="text-sm font-bold text-slate-700">Awaiting CSV Data</h4>
              <p className="text-xs text-slate-400 mt-1 max-w-[280px] mx-auto">
                Upload your CSV files, configure validation rules, and click Run to start validation.
              </p>
            </div>
          )}

          {isValidating && (
            <div className="bg-white/60 backdrop-blur-xl border border-slate-200/80 rounded-2xl py-24 px-6 text-center shadow-3xs">
              <div className="w-12 h-12 border-3 border-[#1865F2]/20 border-t-[#1865F2] rounded-full animate-spin mx-auto mb-4" />
              <h4 className="text-sm font-bold text-slate-700">Analysing Sheets</h4>
              <p className="text-xs text-slate-400 mt-1">
                Matching rows and executing validation queries against database records...
              </p>
            </div>
          )}

          {validationResult && (
            <div className="bg-white/70 backdrop-blur-xl border border-slate-200/80 rounded-2xl p-5 shadow-3xs text-left space-y-5 animate-in fade-in duration-200">
              {/* Status Header */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 border rounded-2xl bg-slate-50/50">
                <div className="flex items-center gap-3">
                  {validationResult.is_correct ? (
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-150 flex items-center justify-center text-emerald-500 shrink-0">
                      <CheckCircle className="w-5 h-5" />
                    </div>
                  ) : (
                    <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-150 flex items-center justify-center text-rose-500 shrink-0">
                      <AlertCircle className="w-5 h-5" />
                    </div>
                  )}
                  <div>
                    <h4 className="text-xs font-black text-slate-800">
                      {validationResult.is_correct ? "All Data Validated ✓" : "Discrepancies Found"}
                    </h4>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      {mismatches.length} issue{mismatches.length !== 1 ? "s" : ""} detected across {configSheets.length} sheet{configSheets.length !== 1 ? "s" : ""}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-3">
                  <input
                    type="text"
                    placeholder="Search students..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full sm:w-48 px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg outline-none focus:border-[#1865F2]/40 transition-all font-semibold"
                  />
                  <div className="flex items-center gap-1.5 bg-slate-100 p-0.5 rounded-lg border border-slate-200/50">
                    {["ALL", "ERROR", "WARNING", "PERFECT"].map((filter) => (
                      <button
                        key={filter}
                        onClick={() => setActiveFilter(filter)}
                        className={"px-2.5 py-1 rounded-md text-[9px] font-black transition-all " + (
                          activeFilter === filter
                            ? (filter === "PERFECT" ? "bg-emerald-500 text-white shadow-sm" : "bg-white text-slate-800 shadow-sm")
                            : "text-slate-450 hover:text-slate-700"
                        )}
                      >
                        {filter}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Mismatches and Perfect Matches */}
              {(filteredMismatches.length === 0 && filteredPerfectMatches.length === 0) ? (
                <div className="text-center py-16 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                  <CheckCircle className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
                  <p className="text-xs font-bold text-slate-600">All clear!</p>
                  <p className="text-[10px] text-slate-455 mt-0.5">No results match your current filter.</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-[calc(100vh-250px)] overflow-y-auto pr-0.5">
                  {filteredMismatches.map((m, idx) => (
                    <div
                      key={`mis-${idx}`}
                      className={"p-4 border rounded-2xl bg-white shadow-3xs hover:shadow-sm transition-all " + (
                        m.severity === "ERROR" ? "border-l-4 border-l-rose-500" : "border-l-4 border-l-amber-500"
                      )}
                    >
                      <div className="space-y-1.5 text-left">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-black text-slate-800">{m.student_name}</span>
                          <span className={"px-1.5 py-0.5 rounded text-[8px] font-extrabold tracking-wider " + (
                            m.severity === "ERROR"
                              ? "bg-rose-50 text-rose-700 border border-rose-100"
                              : "bg-amber-50 text-amber-700 border border-amber-100"
                          )}>
                            {m.severity}
                          </span>
                          {m.issue_in && (
                            <span className="text-[9px] font-extrabold text-slate-455 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200 uppercase tracking-wider">
                              {m.issue_in}
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-slate-500 font-semibold leading-relaxed">
                          {m.message || ("Discrepancy in " + m.field)}
                        </p>
                        
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-1">
                          <div className="flex items-center gap-1">
                            <span className="text-[9px] font-extrabold text-slate-400 tracking-wider uppercase">CSV:</span>
                            <span className="text-[10.5px] font-extrabold text-rose-600 bg-rose-50/50 border border-rose-100/50 px-1.5 py-0.5 rounded-md">
                              {m.sheet_value || m.csv_value || "Empty"}
                            </span>
                          </div>
                          <div className="flex items-center gap-1">
                            <span className="text-[9px] font-extrabold text-slate-400 tracking-wider uppercase">DB:</span>
                            <span className="text-[10.5px] font-extrabold text-emerald-600 bg-emerald-50/50 border border-emerald-100/50 px-1.5 py-0.5 rounded-md">
                              {m.database_value || m.db_value || "Empty"}
                            </span>
                          </div>
                        </div>

                        {/* Correct Fields */}
                        {m.correct_fields && m.correct_fields.length > 0 && (
                          <div className="mt-2 pt-2 border-t border-slate-100">
                            <span className="text-[8px] font-black text-slate-400 uppercase tracking-wider block mb-1">Also Verified as Correct for this Student:</span>
                            <div className="flex flex-wrap gap-1">
                              {m.correct_fields.map((field, i) => (
                                <span key={i} className="text-[9px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-100">✓ {field}</span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}

                  {/* Render Perfect Matches */}
                  {filteredPerfectMatches.map((p, idx) => (
                    <div key={`perf-${idx}`} className="p-4 border rounded-2xl bg-white shadow-3xs hover:shadow-sm transition-all border-l-4 border-l-emerald-500">
                      <div className="space-y-1.5 text-left">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-black text-slate-800">{p.student_name}</span>
                          <span className="px-1.5 py-0.5 rounded text-[8px] font-extrabold tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-100">
                            PERFECT MATCH
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-500 font-semibold leading-relaxed">
                          All data matches the database perfectly for {p.camp_name}.
                        </p>

                        {/* Breakdown Table for Perfect Matches */}
                        <div className="mt-2 flex flex-col sm:flex-row items-stretch overflow-hidden rounded-lg border border-emerald-200/60 bg-emerald-50/30">
                          <div className="flex-1 p-2 sm:border-r border-emerald-200/60 flex flex-col justify-center">
                            <span className="text-[8px] font-black text-emerald-600/70 uppercase tracking-wider block mb-1">Successfully Verified On</span>
                            <div className="flex flex-wrap gap-1">
                              {p.verified_sheets && p.verified_sheets.length > 0 ? p.verified_sheets.map((sheet, i) => (
                                <span key={i} className="text-[9px] font-bold text-emerald-700 bg-emerald-100/80 px-1.5 py-0.5 rounded">✓ {sheet}</span>
                              )) : (
                                <span className="text-[9px] font-bold text-slate-400 italic">None</span>
                              )}
                            </div>
                          </div>
                          <div className="flex-1 p-2 flex flex-col justify-center bg-white/50">
                            <span className="text-[8px] font-black text-slate-400 uppercase tracking-wider block mb-1">Missing From</span>
                            <div className="flex flex-wrap gap-1">
                              {p.missing_sheets && p.missing_sheets.length > 0 ? p.missing_sheets.map((sheet, i) => (
                                <span key={i} className="text-[9px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">? {sheet}</span>
                              )) : (
                                <span className="text-[9px] font-bold text-emerald-600 italic">Fully present on all {p.total_sheets} sheets!</span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Save Template Modal */}
      <Modal
        open={showSaveTemplateModal}
        onClose={() => setShowSaveTemplateModal(false)}
        title="Save Template"
        subtitle="Save the current validation configuration rules for reuse next time."
      >
        <div className="space-y-4">
          <div>
            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-2">Template Name</label>
            <input
              type="text"
              value={newTemplateName}
              onChange={(e) => setNewTemplateName(e.target.value)}
              placeholder="e.g. Standard Bothell Summer Camp Rules"
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-[#1865F2]/40 focus:bg-white transition-all font-semibold"
            />
          </div>
          <div className="flex gap-2 justify-end">
            <Button variant="ghost" size="sm" onClick={() => setShowSaveTemplateModal(false)}>Cancel</Button>
            <Button variant="primary" size="sm" onClick={saveTemplate} disabled={!newTemplateName.trim()}>Save Template</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
