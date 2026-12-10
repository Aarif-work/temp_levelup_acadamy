import { useState, useEffect } from 'react';
import { useConsolidation } from '../ConsolidationContext';
import { FileSpreadsheet, ArrowLeft, ArrowRight, Table, AlertCircle, Info, ChevronRight, Eye, Loader2 } from 'lucide-react';
import * as XLSX from 'xlsx';

export default function Step2_WorkbookPreview() {
  const { files, setFiles, nextStep, prevStep } = useConsolidation();
  const [selectedFileId, setSelectedFileId] = useState(files[0]?.id);
  const [selectedSheet, setSelectedSheet] = useState(files[0]?.sheets[0]);
  const [checkedSheets, setCheckedSheets] = useState(() => {
    const initial = {};
    files.forEach(f => {
      if (f.sheets.length === 1) {
        initial[f.id] = [f.sheets[0]];
      }
    });
    return initial;
  });
  const [previewData, setPreviewData] = useState({ headers: [], rows: [] });
  const [isLoading, setIsLoading] = useState(false);
  const [isCurrentSheetAligned, setIsCurrentSheetAligned] = useState(true);

  const activeFile = files.find(f => f.id === selectedFileId);
  
  const checkSheetAlignment = async (fileObj, sheetName) => {
    try {
      const data = await fileObj.file.arrayBuffer();
      const workbook = XLSX.read(data);
      const worksheet = workbook.Sheets[sheetName];
      const rawJson = XLSX.utils.sheet_to_json(worksheet, { header: 1, blankrows: false, defval: "" });
      
      let isAligned = true;
      let firstDenseRowIdx = -1;
      for (let i = 0; i < Math.min(20, rawJson.length); i++) {
        const row = rawJson[i] || [];
        const filled = row.filter(c => c !== undefined && c !== null && c.toString().trim() !== "").length;
        if (filled >= 3) { firstDenseRowIdx = i; break; }
      }
      
      if (firstDenseRowIdx !== -1) {
        const headerRow = rawJson[firstDenseRowIdx];
        let blockSeparators = 0;
        for (let i = firstDenseRowIdx + 1; i < Math.min(rawJson.length, 1000); i++) {
          const row = rawJson[i] || [];
          const filled = row.filter(c => c !== undefined && c !== null && c.toString().trim() !== "").length;
          
          if (filled === 1) {
            const val = row.find(c => c !== undefined && c !== null && c.toString().trim() !== "");
            if (typeof val === 'string' && val.length > 3) blockSeparators++;
          }
          
          if (filled >= 3 && row[0] == headerRow[0] && row[1] == headerRow[1] && row[0]) {
            isAligned = false;
            break;
          }
        }
        if (blockSeparators >= 2) isAligned = false;
      }
      return isAligned;
    } catch(err) {
      console.error(err);
      return true; 
    }
  };

  // Load preview data when sheet changes
  useEffect(() => {
    if (!activeFile || !selectedSheet) return;
    
    const loadSheet = async () => {
      setIsLoading(true);
      try {
        const data = await activeFile.file.arrayBuffer();
        const workbook = XLSX.read(data);
        const worksheet = workbook.Sheets[selectedSheet];
        
        const aligned = await checkSheetAlignment(activeFile, selectedSheet);
        setIsCurrentSheetAligned(aligned);
        
        // Parse raw data (header is row 1 by default, but we take raw array)
        const rawJson = XLSX.utils.sheet_to_json(worksheet, { header: 1, blankrows: false, defval: "" });
        
        if (rawJson.length > 0) {
          setPreviewData({
            headers: rawJson[0],
            rows: rawJson.slice(1, 21) // First 20 rows
          });
        } else {
          setPreviewData({ headers: [], rows: [] });
        }
      } catch (err) {
        console.error("Error reading sheet:", err);
      }
      setIsLoading(false);
    };
    
    loadSheet();
  }, [activeFile, selectedSheet]);

  if (files.length === 0) {
    return (
      <div className="w-full max-w-xl mx-auto flex flex-col items-center justify-center p-12 bg-white rounded-3xl border border-slate-150 shadow-md text-center">
        <AlertCircle className="w-12 h-12 text-rose-500 mb-4" />
        <h3 className="text-lg font-black text-slate-800">No Files Uploaded</h3>
        <p className="text-xs font-bold text-slate-400 mt-1">Please go back and upload spreadsheets to preview.</p>
        <button 
          onClick={prevStep} 
          className="mt-6 px-6 py-2.5 bg-slate-900 text-white text-xs font-black uppercase tracking-wider rounded-xl hover:bg-slate-800 transition-all"
        >
          Go Back
        </button>
      </div>
    );
  }

  const toggleSheet = async (e, fileId, sheetName) => {
    e.stopPropagation();
    
    // If checking (adding) a sheet, validate alignment first
    if (!(checkedSheets[fileId] || []).includes(sheetName)) {
      const fileObj = files.find(f => f.id === fileId);
      if (fileObj) {
        // Show loading state briefly
        setIsLoading(true);
        const isAligned = await checkSheetAlignment(fileObj, sheetName);
        setIsLoading(false);
        
        if (!isAligned) {
          alert(`The sheet "${sheetName}" is NOT ALIGNED.\n\nIt appears to contain multiple blocks of data or repeated headers instead of a single table.\n\nPlease fix the sheet in Excel/Google Sheets first, export it, and try again.`);
          return; // Block checking!
        }
      }
    }
    
    setCheckedSheets(prev => {
      const current = prev[fileId] || [];
      if (current.includes(sheetName)) {
        return { ...prev, [fileId]: current.filter(s => s !== sheetName) };
      } else {
        return { ...prev, [fileId]: [...current, sheetName] };
      }
    });
  };

  const handleProceed = () => {
    const newFiles = files.map(file => {
      const selected = checkedSheets[file.id] || [];
      return {
        ...file,
        sheets: file.sheets.filter(s => selected.includes(s))
      };
    }).filter(file => file.sheets.length > 0);
    
    setFiles(newFiles);
    nextStep();
  };

  const hasAnySelection = Object.values(checkedSheets).some(sheets => sheets.length > 0);

  return (
    <div className="w-full bg-white rounded-3xl shadow-[0_4px_30px_rgba(0,0,0,0.015)] border border-slate-200/80 overflow-hidden flex flex-col h-[calc(100vh-110px)] min-h-[500px] animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex items-center justify-between p-6 border-b border-slate-100 bg-slate-50/30 shrink-0">
        <div>
          <h2 className="text-xl font-black text-slate-800 flex items-center gap-2">
            Sheet Preview
            <Eye className="w-5 h-5 text-blue-500" />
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
          {hasAnySelection ? (
            <button 
              onClick={handleProceed}
              className="px-5 py-2.5 bg-[#1865F2] text-white text-xs font-black uppercase tracking-wider rounded-xl hover:bg-[#1452c9] transition-all shadow-md shadow-blue-500/10 flex items-center space-x-2 animate-in fade-in slide-in-from-right-4 duration-300"
            >
              <span>Proceed to Mapping</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <div className="px-5 py-2.5 bg-slate-100 text-slate-400 text-[10px] font-black uppercase tracking-wider rounded-xl border border-dashed border-slate-200 flex items-center space-x-2">
              <span>Select sheets to proceed</span>
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar - File & Sheet Selection */}
        <div className="w-72 bg-slate-50/30 border-r border-slate-100 flex flex-col overflow-y-auto shrink-0">
          {files.map(file => (
            <div key={file.id} className="border-b border-slate-100 last:border-b-0">
              <button 
                onClick={() => {
                  setSelectedFileId(file.id);
                  setSelectedSheet(file.sheets[0]);
                }}
                className={`w-full text-left p-4.5 flex items-center space-x-3 hover:bg-slate-50/50 transition-colors ${selectedFileId === file.id ? 'bg-white shadow-3xs' : ''}`}
              >
                <div className={`p-2 rounded-xl transition-colors ${selectedFileId === file.id ? 'bg-[#1865F2]/10 text-[#1865F2]' : 'bg-slate-150 text-slate-400'}`}>
                  <FileSpreadsheet className="w-4.5 h-4.5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-black text-slate-700 truncate">{file.name}</div>
                  <div className="text-[9px] font-bold text-slate-450 uppercase mt-0.5">{file.sheets.length} Sheets</div>
                </div>
                {selectedFileId === file.id && <ChevronRight className="w-4 h-4 text-slate-400" />}
              </button>
              
              {/* Sheets List */}
              {selectedFileId === file.id && (
                <div className="bg-slate-50/50 py-2.5 px-4 space-y-1.5 border-t border-slate-50">
                  {file.sheets.map(sheet => {
                    const isChecked = (checkedSheets[file.id] || []).includes(sheet);
                    return (
                      <div 
                        key={sheet}
                        className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-3 cursor-pointer select-none ${
                          selectedSheet === sheet 
                            ? 'bg-white shadow-sm ring-1 ring-slate-150' 
                            : 'hover:bg-slate-150/60'
                        }`}
                        onClick={() => setSelectedSheet(sheet)}
                      >
                        <div 
                          onClick={(e) => toggleSheet(e, file.id, sheet)}
                          className={`w-4 h-4 rounded-md border-2 flex items-center justify-center transition-colors shrink-0 ${
                            isChecked 
                              ? 'bg-[#1865F2] border-[#1865F2]' 
                              : 'bg-white border-slate-300 hover:border-[#1865F2]'
                          }`}
                        >
                          {isChecked && (
                            <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={4}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                            </svg>
                          )}
                        </div>
                        <Table className={`w-3.5 h-3.5 opacity-80 shrink-0 ${isChecked ? 'text-[#1865F2]' : 'text-slate-400'}`} />
                        <span className={`truncate flex-1 ${isChecked ? 'text-slate-800' : 'text-slate-500'}`}>{sheet}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Right Content - Data Preview */}
        <div className="flex-1 bg-white p-6 overflow-hidden flex flex-col min-w-0">
          <div className="flex items-center justify-between mb-4.5 shrink-0">
            <h3 className="text-sm font-black text-slate-700 flex items-center space-x-2 truncate pr-4">
              <span className="truncate max-w-[200px]">{activeFile?.name}</span>
              <span className="text-slate-300">/</span>
              <span className="text-[#1865F2] truncate">{selectedSheet}</span>
            </h3>
            <div className="flex items-center space-x-1.5 px-3 py-1.5 bg-[#1865F2]/5 text-[#1865F2] rounded-xl text-[10px] font-bold uppercase tracking-wider shrink-0">
              <Info className="w-3.5 h-3.5" />
              <span>Showing first 20 rows</span>
            </div>
          </div>
          
          <div className="flex-1 overflow-auto border border-slate-150 rounded-2xl shadow-3xs min-h-0 bg-slate-50/20 flex flex-col">
            
            {!isCurrentSheetAligned && !isLoading && (
              <div className="bg-rose-50 border-b border-rose-100 p-4 shrink-0 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-black text-rose-700">Sheet is Not Aligned</h4>
                  <p className="text-xs font-medium text-rose-600 mt-1">
                    This sheet appears to contain multiple blocks of data or repeated headers instead of a single simple table. You cannot proceed with this sheet. Please fix the formatting in your spreadsheet tool first.
                  </p>
                </div>
              </div>
            )}
            
            {isLoading ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 gap-2">
                <Loader2 className="w-6 h-6 animate-spin text-[#1865F2]" />
                <span className="text-xs font-bold">Parsing preview data...</span>
              </div>
            ) : previewData.headers.length === 0 ? (
              <div className="h-full flex items-center justify-center text-slate-400 text-xs font-bold">
                No records detected in sheet.
              </div>
            ) : (
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-slate-50 sticky top-0 shadow-3xs z-10 border-b border-slate-150">
                  <tr>
                    <th className="px-4 py-3 font-black text-slate-400 uppercase text-[9px] tracking-wider w-16 text-center border-r border-slate-150">Row</th>
                    {previewData.headers.map((header, i) => (
                      <th key={i} className="px-4 py-3 font-black text-slate-700 whitespace-nowrap min-w-[120px]">
                        {header || `Column ${i + 1}`}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {previewData.rows.map((row, rIdx) => (
                    <tr key={rIdx} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-4 py-2.5 text-center font-bold text-slate-400 border-r border-slate-100 bg-slate-50/30">
                        {rIdx + 1}
                      </td>
                      {previewData.headers.map((_, cIdx) => (
                        <td key={cIdx} className="px-4 py-2.5 text-slate-600 truncate max-w-[200px]" title={row[cIdx]}>
                          {row[cIdx] !== undefined && row[cIdx] !== null ? String(row[cIdx]) : <span className="text-slate-300">-</span>}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
