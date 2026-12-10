import { useState } from 'react';
import { useConsolidation } from '../ConsolidationContext';
import { ArrowLeft, Play, Database, FileSpreadsheet, AlertTriangle, Sparkles } from 'lucide-react';
import api from '../../../utils/api';

export default function Step4_ImportPreview() {
  const { files, parsedRecords, mappings, setMasterDataset, setStats, setGlobalStats, nextStep, prevStep } = useConsolidation();
  const [isMerging, setIsMerging] = useState(false);
  const [error, setError] = useState(null);

  const mappedColumnsCount = Object.values(mappings).filter(Boolean).length;

  const runConsolidationEngine = async () => {
    setIsMerging(true);
    setError(null);
    try {
      // Clean up records to drastically reduce payload size and avoid NGINX 413 errors
      // Build a set of bare header names that have any mapping (scoped or bare)
      const mappedBareHeaders = new Set();
      Object.entries(mappings).forEach(([k, v]) => {
        if (!v) return; // skip unmapped
        if (k.includes("::")) {
          // Extract the bare header from scoped key "source::header"
          const bareKey = k.split("::").slice(1).join("::");
          mappedBareHeaders.add(bareKey);
        } else {
          mappedBareHeaders.add(k);
        }
      });
      
      const cleanedRecords = parsedRecords.map(rec => {
        const cleanRec = { _source: rec._source }; // Keep metadata
        Object.keys(rec).forEach(k => {
          if (k.startsWith("_")) return; // Already handled _source
          // Include this key if it's mapped (either bare key is in mappings, or the record's source-scoped key is)
          if (mappedBareHeaders.has(k) && rec[k] !== undefined && rec[k] !== null && rec[k] !== "") {
            cleanRec[k] = rec[k];
          }
        });
        return cleanRec;
      });

      const response = await api.post('/consolidation/merge', {
        records: cleanedRecords,
        mappings: mappings
      }, {
        timeout: 300000 // 5 minutes timeout for heavy matching operations
      });

      const result = response.data;
      const patchedDataset = result.master_dataset.map(masterRec => {
        return {
          ...masterRec,
          _source: masterRec._source || 'Unknown Sheet',
          _sources_list: masterRec._sources_list || []
        };
      });
      setStats(result.stats);
      setMasterDataset(patchedDataset);
      setGlobalStats({
        totalRows: result.stats.total_rows || 0,
        validRows: result.stats.valid_rows || 0,
        errorRows: result.stats.error_rows || 0,
        warningRows: result.stats.warning_rows || 0,
        duplicateRows: result.stats.duplicate_rows || 0,
        mergedRows: result.stats.merged_rows || 0,
        conflictRows: result.stats.conflict_rows || 0,
      });
      
      // Move to Step 5
      nextStep();
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setIsMerging(false);
    }
  };

  if (isMerging) {
    return (
      <div className="w-full max-w-xl mx-auto flex flex-col items-center justify-center p-16 bg-white rounded-3xl border border-slate-150 shadow-md text-center space-y-6">
        <div className="relative">
          <div className="absolute inset-0 bg-[#1865F2]/20 blur-xl opacity-40 rounded-full animate-pulse" />
          <div className="w-20 h-20 bg-white border border-slate-150 rounded-2xl flex items-center justify-center shadow-lg relative z-10">
            <Database className="w-10 h-10 text-[#1865F2] animate-pulse" />
          </div>
        </div>
        <div>
          <h3 className="text-lg font-black text-slate-800 mb-1">Merging Records...</h3>
          <p className="text-xs font-bold text-slate-400 max-w-sm leading-relaxed mx-auto">
            Our engine is linking records, merging duplicate student rows, and generating data profiles.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-5xl mx-auto flex flex-col space-y-8 animate-in fade-in duration-300">
      {/* Header Panel */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-800 flex items-center gap-2">
            Ready to Consolidate
            <Sparkles className="w-5 h-5 text-blue-500" />
          </h2>
        </div>
        <button 
          onClick={prevStep}
          className="px-5 py-2.5 bg-white text-slate-700 text-xs font-black uppercase tracking-wider rounded-xl hover:bg-slate-50 border border-slate-200 transition-colors flex items-center space-x-2 shrink-0 self-start sm:self-auto shadow-3xs"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Mapping</span>
        </button>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200/50 rounded-2xl flex items-start space-x-3 text-rose-700">
          <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <div className="text-xs font-bold">{error}</div>
        </div>
      )}

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Files Card */}
        <div className="bg-white border border-slate-150 rounded-2xl p-6 flex flex-col items-center justify-center text-center shadow-3xs hover:shadow-2xs transition-all hover:translate-y-[-1px]">
          <div className="w-12 h-12 bg-emerald-50 border border-emerald-100 text-emerald-600 rounded-xl flex items-center justify-center mb-4">
            <FileSpreadsheet className="w-5.5 h-5.5" />
          </div>
          <div className="text-3xl font-black text-slate-800 mb-1">{files.length}</div>
          <div className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Source Files</div>
        </div>

        {/* Records Card */}
        <div className="bg-white border border-slate-150 rounded-2xl p-6 flex flex-col items-center justify-center text-center shadow-3xs hover:shadow-2xs transition-all hover:translate-y-[-1px]">
          <div className="w-12 h-12 bg-blue-50 border border-blue-100 text-[#1865F2] rounded-xl flex items-center justify-center mb-4">
            <Database className="w-5.5 h-5.5" />
          </div>
          <div className="text-3xl font-black text-slate-800 mb-1">{parsedRecords.length}</div>
          <div className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Raw Records</div>
        </div>

        {/* Mapped Columns Card */}
        <div className="bg-white border border-slate-150 rounded-2xl p-6 flex flex-col items-center justify-center text-center shadow-3xs hover:shadow-2xs transition-all hover:translate-y-[-1px]">
          <div className="w-12 h-12 bg-purple-50 border border-purple-100 text-purple-600 rounded-xl flex items-center justify-center mb-4">
            <Database className="w-5.5 h-5.5" />
          </div>
          <div className="text-3xl font-black text-slate-800 mb-1">{mappedColumnsCount}</div>
          <div className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Mapped Columns</div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto w-full text-center space-y-8 pt-4">
        <div className="text-left space-y-4 bg-slate-50/50 border border-slate-150 rounded-3xl p-6">
          <h3 className="text-xs font-black text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <span>Processing Highlights</span>
          </h3>
          <ul className="text-xs font-bold text-slate-500 space-y-4">
            <li className="flex items-start">
              <span className="w-5 h-5 bg-[#1865F2]/10 text-[#1865F2] rounded-full flex items-center justify-center text-[10px] font-black mr-3 flex-shrink-0">1</span>
              <span className="leading-relaxed">Verify students automatically: The engine handles fuzzy string matching to group records from multiple sheets.</span>
            </li>
            <li className="flex items-start">
              <span className="w-5 h-5 bg-[#1865F2]/10 text-[#1865F2] rounded-full flex items-center justify-center text-[10px] font-black mr-3 flex-shrink-0">2</span>
              <span className="leading-relaxed">Merge overlapping rows: Consolidate rosters and registration forms into a clean, uniform list.</span>
            </li>
            <li className="flex items-start">
              <span className="w-5 h-5 bg-[#1865F2]/10 text-[#1865F2] rounded-full flex items-center justify-center text-[10px] font-black mr-3 flex-shrink-0">3</span>
              <span className="leading-relaxed">Isolate issues: Highlight data conflicts and flag missing critical parent or student fields.</span>
            </li>
          </ul>
        </div>

        <div className="flex justify-center">
          <button 
            type="button"
            onClick={runConsolidationEngine}
            className="w-full sm:w-auto px-10 py-4 bg-[#1865F2] text-white text-xs font-black uppercase tracking-wider rounded-2xl hover:bg-[#1452c9] hover:shadow-[0_8px_24px_rgba(24,101,242,0.25)] transition-all flex items-center justify-center space-x-2.5 shadow-md active:scale-[0.98]"
          >
            <Play className="w-4 h-4" fill="currentColor" />
            <span>Run Consolidation Engine</span>
          </button>
        </div>
      </div>
    </div>
  );
}
