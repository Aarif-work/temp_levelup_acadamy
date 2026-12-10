import { useState, useEffect } from 'react';
import { useConsolidation } from '../ConsolidationContext';
import { ArrowLeft, ArrowRight, Wand2, CheckCircle2, ChevronRight, AlertCircle, Sparkles, FileSpreadsheet } from 'lucide-react';
import * as XLSX from 'xlsx';
import api from '../../../utils/api';

// The expected master schema fields for our application
const MASTER_SCHEMA = [
  { key: "student_full_name", label: "Student Full Name", required: true },
  { key: "student_age", label: "Age", required: false },
  { key: "parent_1_full_name", label: "Parent 1 Name", required: false },
  { key: "parent_1_email", label: "Parent 1 Email", required: true },
  { key: "parent_1_phone", label: "Parent 1 Phone", required: false },
  { key: "parent_1_work_email", label: "Parent 1 Work Email", required: false },
  { key: "parent_2_full_name", label: "Parent 2 Name", required: false },
  { key: "parent_2_email", label: "Parent 2 Email", required: false },
  { key: "parent_2_phone", label: "Parent 2 Phone", required: false },
  { key: "parent_2_work_email", label: "Parent 2 Work Email", required: false },
  { key: "scheduled_days", label: "Schedule Dates", required: false },
  { key: "teacher", label: "Instructor", required: false },
];

export default function Step3_HeaderMapping() {
  const { files, nextStep, prevStep, setParsedRecords, mappings, setMappings } = useConsolidation();
  const [isAnalyzing, setIsAnalyzing] = useState(true);
  const [detectedHeaders, setDetectedHeaders] = useState([]);
  const [error, setError] = useState(null);
  const [activeSheetIdx, setActiveSheetIdx] = useState(0);

  useEffect(() => {
    const analyzeFiles = async () => {
      setIsAnalyzing(true);
      try {
        const allSheets = [];
        
        // 1. Convert all uploaded files to raw 2D grids
        for (const fileObj of files) {
          const data = await fileObj.file.arrayBuffer();
          const workbook = XLSX.read(data);
          
          for (const sheetName of fileObj.sheets) {
            if (!workbook.SheetNames.includes(sheetName)) continue; // Safety check
            const worksheet = workbook.Sheets[sheetName];
            const rawJson = XLSX.utils.sheet_to_json(worksheet, { header: 1, blankrows: true, defval: "" });
            allSheets.push({ name: `${fileObj.name} - ${sheetName}`, grid: rawJson });
          }
        }
        
        // 2. Send to our new Python Smart Parser Engine
        const response = await api.post('/consolidation/parse-sheet', { sheets: allSheets });
        const result = response.data;
        
        if (result.records) {
          setParsedRecords(result.records);
        
          // 3. Extract unique headers grouped by their source sheets
          const sourceGroups = {};
          const globalHeaders = new Set();
          
          result.records.forEach(record => {
            const source = record._source || "Unknown Sheet";
            if (!sourceGroups[source]) sourceGroups[source] = new Set();
            
            Object.keys(record).forEach(k => {
              if (k !== "_source" && k !== "_status" && k !== "_conflicts") {
                sourceGroups[source].add(k);
                globalHeaders.add(k);
              }
            });
          });
          
          // Convert to array of groups for UI
          const grouped = Object.entries(sourceGroups).map(([source, headersSet]) => ({
            source,
            headers: Array.from(headersSet)
          }));
          setDetectedHeaders(grouped);
          

          // 4. Auto-map based on exact/fuzzy matches scoped by source sheet
          const sortedSchema = [...MASTER_SCHEMA].sort((a, b) => b.key.length - a.key.length);
          
          // Build a set of valid source names from current sheets
          const validSources = new Set(grouped.map(g => g.source));
          
          const autoMap = {};
          grouped.forEach(g => {
            g.headers.forEach(h => {
              const fullKey = `${g.source}::${h}`;
              const normalized = h.toLowerCase().replace(/[^a-z0-9]/g, '');
              let bestMatch = null;
              let bestMatchLen = 0;
              
              sortedSchema.forEach(field => {
                const fieldNormalized = field.label.toLowerCase().replace(/[^a-z0-9]/g, '');
                const keyNormalized = field.key.toLowerCase().replace(/[^a-z0-9]/g, '');
                
                // Ignore long policy/waiver/agreement paragraphs from matching
                const isPolicyHeader = normalized.includes("policy") || normalized.includes("permission") || normalized.includes("acknowledgement") || normalized.includes("agreement") || normalized.includes("authorization") || normalized.includes("release") || h.length > 70;
                
                let match = false;
                if (!isPolicyHeader && (normalized.includes("email") || normalized.includes("mail"))) {
                  if (normalized.includes("work") || normalized.includes("office") || normalized.includes("company") || normalized.includes("business")) {
                    bestMatch = "parent_1_work_email";
                  } else if (normalized.includes("2") || normalized.includes("secondary") || normalized.includes("alt")) {
                    bestMatch = "parent_2_email";
                  } else {
                    bestMatch = "parent_1_email";
                  }
                } else if (!isPolicyHeader && (normalized.includes("phone") || normalized.includes("mobile") || normalized.includes("cell"))) {
                  if (normalized.includes("2") || normalized.includes("secondary") || normalized.includes("alt")) {
                    bestMatch = "parent_2_phone";
                  } else {
                    bestMatch = "parent_1_phone";
                  }
                } else if (!isPolicyHeader && field.key === "student_full_name" && (normalized === "name" || normalized === "studentname" || normalized === "childname" || normalized === "childsfullname" || normalized === "studentfullname" || normalized === "fullname")) {
                  bestMatch = "student_full_name";
                  bestMatchLen = 999; // Highest priority over parent name
                } else if (!isPolicyHeader && field.key === "parent_1_full_name" && (normalized === "parentname" || normalized === "parent1name" || normalized === "parent1fullname" || normalized === "parentfullname" || normalized === "guardianname" || normalized === "mothername" || normalized === "fathername")) {
                  bestMatch = "parent_1_full_name";
                  bestMatchLen = 998;
                } else if (!isPolicyHeader && field.key === "scheduled_days") {
                  match = (normalized.includes("schedule") || normalized.includes("scheduled") || normalized === "scheduleddays" || normalized === "scheduledates" || normalized === "dates" || normalized === "date");
                } else {
                  if (normalized === keyNormalized || normalized === fieldNormalized) {
                    match = true;
                  } else if (normalized.includes(fieldNormalized) || fieldNormalized.includes(normalized) || keyNormalized.includes(normalized) || normalized.includes(keyNormalized)) {
                    match = true;
                  }
                }
                
                if (match && keyNormalized.length > bestMatchLen) {
                  bestMatch = field.key;
                  bestMatchLen = keyNormalized.length;
                }
              });
              
              if (bestMatch) {
                autoMap[fullKey] = bestMatch;
                autoMap[h] = bestMatch; // Always set bare key (last sheet wins for shared headers)
              }
            });
          });
          
          // Apply fresh auto-mappings for the current files, preserving user overrides only for matching scoped/bare keys
          setMappings(prev => {
            const result = { ...autoMap };
            // Allow explicit user overrides from current session if the key exists in autoMap or current headers
            Object.entries(prev).forEach(([k, v]) => {
              if (k.includes("::")) {
                const source = k.split("::")[0];
                if (validSources.has(source)) {
                  result[k] = v;
                }
              }
            });
            return result;
          });
        }
      } catch (err) {
        console.error("Smart Parser Error:", err);
        setError(err.message);
      } finally {
        setIsAnalyzing(false);
      }
    };
    
    if (files.length > 0) {
      analyzeFiles();
    }
  }, [files, setMappings, setParsedRecords]);

  const handleMap = (detectedHeader, schemaKey) => {
    setMappings(prev => ({
      ...prev,
      [detectedHeader]: schemaKey
    }));
  };

  const getMappedCount = () => Object.values(mappings).filter(Boolean).length;
  const missingRequired = MASTER_SCHEMA.filter(f => f.required && !Object.values(mappings).includes(f.key));
  const isReady = missingRequired.length === 0;

  if (isAnalyzing) {
    return (
      <div className="w-full max-w-xl mx-auto flex flex-col items-center justify-center p-16 bg-white rounded-3xl border border-slate-150 shadow-md text-center space-y-6">
        <div className="relative">
          <div className="absolute inset-0 bg-[#1865F2]/20 blur-xl opacity-40 rounded-full animate-pulse" />
          <div className="w-20 h-20 bg-white border border-slate-150 rounded-2xl flex items-center justify-center shadow-lg relative z-10">
            <Wand2 className="w-10 h-10 text-[#1865F2] animate-bounce" />
          </div>
        </div>
        <div>
          <h3 className="text-lg font-black text-slate-800 mb-1">Scanning Columns</h3>
          <p className="text-xs font-bold text-slate-400 max-w-sm leading-relaxed mx-auto">
            Our Smart Parser is identifying columns, stripping blank data rows, and preparing fields for validation.
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full max-w-xl mx-auto flex flex-col items-center justify-center p-12 bg-white rounded-3xl border border-slate-150 shadow-md text-center">
        <AlertCircle className="w-12 h-12 text-rose-500 mb-4" />
        <h3 className="text-lg font-black text-slate-800">Layout Parse Failure</h3>
        <p className="text-xs font-bold text-slate-400 mt-1">{error}</p>
        <button 
          onClick={prevStep} 
          className="mt-6 px-6 py-2.5 bg-slate-900 text-white text-xs font-black uppercase tracking-wider rounded-xl hover:bg-slate-800 transition-all"
        >
          Go Back
        </button>
      </div>
    );
  }

  return (
    <div className="w-full bg-white rounded-3xl shadow-[0_4px_30px_rgba(0,0,0,0.015)] border border-slate-200/80 overflow-hidden flex flex-col h-[calc(100vh-110px)] min-h-[500px] animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex items-center justify-between p-6 border-b border-slate-100 bg-slate-50/30 shrink-0">
        <div>
          <h2 className="text-xl font-black text-slate-800 flex items-center gap-2">
            Header Mapping
            <Sparkles className="w-5 h-5 text-blue-500" />
          </h2>
        </div>
        <div className="flex items-center space-x-3">
          <button 
            onClick={prevStep}
            className="px-5 py-2.5 bg-white text-slate-700 text-xs font-black uppercase tracking-wider rounded-xl hover:bg-slate-50 border border-slate-200 transition-colors flex items-center space-x-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
          <button 
            onClick={nextStep}
            disabled={!isReady}
            className={`px-5 py-2.5 text-white text-xs font-black uppercase tracking-wider rounded-xl transition-all flex items-center space-x-2 ${
              isReady 
                ? 'bg-[#1865F2] hover:bg-[#1452c9] shadow-md shadow-blue-500/10' 
                : 'bg-slate-250 text-slate-400 cursor-not-allowed'
            }`}
          >
            <span>Proceed to Preview</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Auto-mapping notification bar */}
      <div className="p-4 bg-slate-50/50 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
        <div className="flex items-center space-x-2 text-xs font-black text-slate-600">
          <Wand2 className="w-4 h-4 text-[#1865F2]" />
          <span>Smart mapped {getMappedCount()} columns automatically.</span>
        </div>
        {!isReady && (
          <div className="flex items-center space-x-2">
            <span className="text-[10px] font-black text-amber-600 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200/50">
              Missing Required: {missingRequired.map(f => f.label).join(", ")}
            </span>
          </div>
        )}
      </div>

      {/* Mapping Grid */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6 bg-[#f8fafc]/30">
        <div className="w-full flex flex-col md:flex-row gap-6 items-start">
          
          {/* Left Sidebar Sheet Selector */}
          <div className="w-full md:w-64 shrink-0 bg-white border border-slate-150 rounded-2xl p-4 shadow-[0_2px_12px_rgba(0,0,0,0.01)] space-y-2 md:sticky md:top-4">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block px-1 mb-2">Imported Sheets</span>
            <div className="space-y-1">
              {detectedHeaders.map((group, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveSheetIdx(idx)}
                  className={`w-full text-left p-3 rounded-xl transition-all cursor-pointer flex flex-col gap-1 border ${
                    activeSheetIdx === idx
                      ? 'bg-blue-50/40 border-blue-200/50 text-[#1865F2] shadow-3xs'
                      : 'bg-white border-transparent hover:bg-slate-50 text-slate-600 hover:text-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <FileSpreadsheet className={`w-4 h-4 shrink-0 ${activeSheetIdx === idx ? 'text-[#1865F2]' : 'text-slate-400'}`} />
                    <span className="text-xs font-black truncate">{group.source.split(' - ').slice(0, -1).join(' - ') || group.source}</span>
                  </div>
                  <div className="text-[10px] font-bold text-slate-400 flex items-center justify-between px-1">
                    <span>{group.headers.length} columns</span>
                    {group.source.includes(' - ') && (
                      <span className="bg-slate-100 px-1.5 py-0.5 rounded text-[8px] font-black max-w-[80px] truncate">
                        {group.source.split(' - ').slice(-1)[0]}
                      </span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Right Selected Sheet Mapping Panel */}
          <div className="flex-1 min-w-0 w-full">
            {detectedHeaders[activeSheetIdx] && (() => {
              const group = detectedHeaders[activeSheetIdx];
              return (
                <div className="bg-white border border-slate-150 rounded-2xl overflow-hidden shadow-[0_4px_20px_rgba(0,0,0,0.02)]">
                  {/* Sheet Title / Stats Bar */}
                  <div className="bg-slate-50/75 border-b border-slate-100 px-5 py-3.5 flex items-center justify-between">
                    <div className="flex items-center space-x-2.5 min-w-0">
                      <FileSpreadsheet className="w-4 h-4 text-[#1865F2] shrink-0" />
                      <span className="text-xs font-black text-slate-700 truncate">{group.source}</span>
                    </div>
                    <span className="text-[10px] font-extrabold text-slate-450 bg-white px-2.5 py-0.5 rounded-full border border-slate-150 shrink-0">
                      {group.headers.length} columns detected
                    </span>
                  </div>

                  {/* Table Header */}
                  <div className="hidden md:grid grid-cols-12 gap-4 px-6 py-2.5 bg-slate-50/30 border-b border-slate-100 text-[10px] font-black text-slate-400 uppercase tracking-wider">
                    <div className="col-span-5">Source Excel Column</div>
                    <div className="col-span-1 text-center"></div>
                    <div className="col-span-5">Target Database Field</div>
                    <div className="col-span-1 text-right">Status</div>
                  </div>

                  {/* Mapping Rows */}
                  <div className="divide-y divide-slate-100">
                    {group.headers.map(header => {
                      const mappedTo = mappings[header];
                      const isValidMap = MASTER_SCHEMA.some(f => f.key === mappedTo);
                      const isMapped = !!mappedTo && isValidMap;

                      return (
                        <div
                          key={header}
                          className={`grid grid-cols-1 md:grid-cols-12 items-center gap-2 md:gap-4 px-6 py-3.5 transition-colors hover:bg-slate-50/50 ${
                            isMapped ? 'bg-blue-50/5' : 'bg-white'
                          }`}
                        >
                          {/* Source Column */}
                          <div className="col-span-5 min-w-0">
                            <span className="md:hidden text-[9px] font-black text-slate-400 uppercase tracking-wider block mb-1">Source Column</span>
                            <div className="text-xs font-black text-slate-755 truncate">{header}</div>
                          </div>

                          {/* Connection Indicator */}
                          <div className="col-span-1 hidden md:flex items-center justify-center text-slate-350">
                            <ChevronRight className="w-4 h-4" />
                          </div>

                          {/* Destination Field Selector */}
                          <div className="col-span-5">
                            <span className="md:hidden text-[9px] font-black text-slate-400 uppercase tracking-wider block mb-1">Destination Field</span>
                            <div className="relative flex items-center">
                              <select
                                value={isMapped ? mappedTo : ""}
                                onChange={(e) => handleMap(header, e.target.value)}
                                className={`w-full p-2 rounded-xl border text-xs font-black outline-none transition-all cursor-pointer appearance-none pr-9 ${
                                  isMapped
                                    ? 'border-blue-200 bg-white text-[#1865F2] focus:border-[#1865F2] shadow-3xs'
                                    : 'border-slate-200 bg-slate-50/50 text-slate-450 focus:border-slate-300'
                                }`}
                              >
                                <option value="">-- Ignore this column --</option>
                                {MASTER_SCHEMA.map(field => {
                                  const isSelectedByOtherInSameSheet = group.headers.some(
                                    h => h !== header && mappings[h] === field.key
                                  );

                                  return (
                                    <option key={field.key} value={field.key} disabled={isSelectedByOtherInSameSheet}>
                                      {field.label} {field.required ? '*' : ''}
                                    </option>
                                  );
                                })}
                              </select>
                              <div className="absolute right-3.5 pointer-events-none text-slate-400">
                                <ChevronRight className="w-3.5 h-3.5 rotate-90" />
                              </div>
                            </div>
                          </div>

                          {/* Status Icon */}
                          <div className="col-span-1 flex items-center justify-end">
                            {isMapped ? (
                              <div className="p-1 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-100/50" title="Mapped">
                                <CheckCircle2 className="w-4 h-4" />
                              </div>
                            ) : (
                              <div className="p-1 rounded-full bg-slate-50 text-slate-350 border border-slate-150/50" title="Ignored">
                                <CheckCircle2 className="w-4 h-4 opacity-40" />
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </div>

        </div>
      </div>
    </div>
  );
}
