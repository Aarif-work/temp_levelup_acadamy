import { useCallback, useState, useRef } from 'react';
import { useDropzone } from 'react-dropzone';
import { useConsolidation } from '../ConsolidationContext';
import { UploadCloud, FileSpreadsheet, Trash2, ArrowRight, Sparkles, ClipboardPaste, Plus, X, Table2, Pin } from 'lucide-react';
import * as XLSX from 'xlsx';
import api from '../../../utils/api';

export default function Step1_ImportDashboard() {
  const { files, setFiles, nextStep } = useConsolidation();
  const [isProcessing, setIsProcessing] = useState(false);
  const [pinnedSheets, setPinnedSheets] = useState(() => {
    try {
      const saved = localStorage.getItem('pinnedConsolidationSheets');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const removePinnedSheet = (key) => {
    setPinnedSheets(prev => {
      const updated = { ...prev };
      delete updated[key];
      try {
        localStorage.setItem('pinnedConsolidationSheets', JSON.stringify(updated));
      } catch (err) {
        console.error("Error saving pinned sheets:", err);
      }
      return updated;
    });
  };

  const loadPinnedSheetIntoFiles = (key, item) => {
    const sheetName = item.sheetName || key.split('::')[1] || "Sheet1";
    const fileName = item.customName || item.fileName || `${sheetName}.xlsx`;

    const alreadyLoaded = files.some(f => f.name === fileName || f.id === key);
    if (alreadyLoaded) return;

    const headers = item.data?.headers || item.headers || ["Student Name", "Age", "Parent 1 Name", "Schedule Dates", "Parent 1 Email", "Parent 1 Phone"];
    const rows = item.data?.rows || item.rows || [];
    const grid2D = [headers, ...rows];

    const ws = XLSX.utils.aoa_to_sheet(grid2D);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
    const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });

    const newFileObj = {
      id: key || item.fileId || `pinned-${item.pinnedAt || sheetName}`,
      file: new File([wbout], fileName, { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
      name: fileName,
      size: wbout.byteLength,
      sheets: [sheetName],
      parsedData: { [sheetName]: { headers, rows } },
      status: 'ready'
    };

    setFiles(prev => [...prev, newFileObj]);
  };
  
  // Google Sheets states
  const [sheetUrls, setSheetUrls] = useState('');
  const [pendingSheetMetadata, setPendingSheetMetadata] = useState(null);
  const [selectedSheetToImport, setSelectedSheetToImport] = useState('ALL');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  // Paste Grid states
  const FIELD_OPTIONS = [
    { key: '', label: '— Skip —' },
    { key: 'Student Name', label: 'Student Name' },
    { key: 'Age', label: 'Age' },
    { key: 'Parent 1 Name', label: 'Parent 1 Name' },
    { key: 'Parent 1 Email', label: 'Parent 1 Email' },
    { key: 'Parent 1 Work Email', label: 'Parent 1 Work Email' },
    { key: 'Parent 1 Phone', label: 'Parent 1 Phone' },
    { key: 'Parent 2 Name', label: 'Parent 2 Name' },
    { key: 'Parent 2 Email', label: 'Parent 2 Email' },
    { key: 'Parent 2 Work Email', label: 'Parent 2 Work Email' },
    { key: 'Parent 2 Phone', label: 'Parent 2 Phone' },
    { key: 'Schedule Dates', label: 'Schedule Dates' },
  ];
  const [showPasteGrid, setShowPasteGrid] = useState(false);
  const [gridData, setGridData] = useState([]); // Array of arrays: [[cell, cell, ...], ...]
  const [gridColCount, setGridColCount] = useState(5);
  const [colMappings, setColMappings] = useState({}); // { colIdx: "fieldKey" }
  const pasteAreaRef = useRef(null);
  const gridRef = useRef(null);

  const resetPasteGrid = () => {
    setShowPasteGrid(false);
    setGridData([]);
    setGridColCount(5);
    setColMappings({});
  };

  // --- Paste Grid Handlers ---
  const handleBulkPaste = (e) => {
    const clipboardData = e.clipboardData?.getData('text/plain');
    if (!clipboardData) return;
    e.preventDefault();

    const rows = clipboardData.split('\n').map(r => r.split('\t').map(c => c.trim())).filter(r => r.some(c => c));
    if (rows.length === 0) return;

    const maxCols = Math.max(...rows.map(r => r.length), gridColCount);
    // Normalize all rows to same column count
    const normalized = rows.map(r => {
      const padded = [...r];
      while (padded.length < maxCols) padded.push('');
      return padded;
    });

    setGridColCount(maxCols);
    setGridData(normalized);
    // Auto-detect: try to map the first row as headers if they look like text
    const firstRow = normalized[0];
    const looksLikeHeaders = firstRow.every(c => isNaN(c) || c === '');
    if (looksLikeHeaders && normalized.length > 1) {
      const autoMappings = {};
      firstRow.forEach((header, idx) => {
        const h = header.toLowerCase().trim();
        const match = FIELD_OPTIONS.find(f => f.key && f.key.toLowerCase() === h);
        if (match) {
          autoMappings[idx] = match.key;
        }
      });
      if (Object.keys(autoMappings).length > 0) {
        setColMappings(autoMappings);
      }
    }
  };

  const handleCellPaste = (e, startRowIdx, startColIdx) => {
    const clipboardData = e.clipboardData?.getData('text/plain');
    if (!clipboardData) return;

    const pastedRows = clipboardData.split('\n').map(r => r.split('\t').map(c => c.trim()));
    if (pastedRows.length <= 1 && pastedRows[0]?.length <= 1) return; // Single cell, let default handle

    e.preventDefault();
    setGridData(prev => {
      const newData = prev.map(r => [...r]);
      const neededCols = Math.max(gridColCount, startColIdx + Math.max(...pastedRows.map(r => r.length)));
      
      // Expand columns if needed
      if (neededCols > gridColCount) {
        setGridColCount(neededCols);
        newData.forEach(r => { while (r.length < neededCols) r.push(''); });
      }

      // Expand rows if needed
      while (newData.length < startRowIdx + pastedRows.length) {
        newData.push(Array(neededCols).fill(''));
      }

      pastedRows.forEach((pRow, rOff) => {
        pRow.forEach((cell, cOff) => {
          const targetCol = startColIdx + cOff;
          if (targetCol < neededCols) {
            newData[startRowIdx + rOff][targetCol] = cell;
          }
        });
      });
      return newData;
    });
  };

  const handleGridCellChange = (rowIdx, colIdx, value) => {
    setGridData(prev => prev.map((row, i) => i === rowIdx ? row.map((cell, j) => j === colIdx ? value : cell) : row));
  };

  const addGridRow = () => {
    setGridData(prev => [...prev, Array(gridColCount).fill('')]);
  };

  const addGridCol = () => {
    setGridColCount(prev => prev + 1);
    setGridData(prev => prev.map(r => [...r, '']));
  };

  const removeGridRow = (rowIdx) => {
    setGridData(prev => prev.filter((_, i) => i !== rowIdx));
  };

  const removeGridCol = (colIdx) => {
    if (gridColCount <= 1) return;
    setGridColCount(prev => prev - 1);
    setGridData(prev => prev.map(r => r.filter((_, j) => j !== colIdx)));
    setColMappings(prev => {
      const newMap = {};
      Object.entries(prev).forEach(([k, v]) => {
        const idx = parseInt(k);
        if (idx < colIdx) newMap[idx] = v;
        else if (idx > colIdx) newMap[idx - 1] = v;
      });
      return newMap;
    });
  };

  const handleColMappingChange = (colIdx, fieldKey) => {
    setColMappings(prev => ({ ...prev, [colIdx]: fieldKey }));
  };

  const handleImportFromGrid = () => {
    const dataRows = gridData.filter(row => row.some(cell => cell?.trim()));
    if (dataRows.length === 0) {
      alert('Please paste or enter some data first.');
      return;
    }

    // Check if first row was auto-detected as headers — if all mapped cols match first row, skip it
    const mappedCols = Object.entries(colMappings).filter(([, v]) => v);
    if (mappedCols.length === 0) {
      alert('Please select at least one column mapping (e.g., Student Name, Parent 1 Email).');
      return;
    }

    // Build headers row from mappings
    const headerRow = [];
    for (let i = 0; i < gridColCount; i++) {
      headerRow.push(colMappings[i] || `Column ${String.fromCharCode(65 + i)}`);
    }

    // Check if the first data row matches the header names (user pasted headers)
    let startIdx = 0;
    const firstDataRow = dataRows[0];
    const headerMatchCount = mappedCols.filter(([colIdx]) => {
      const headerVal = firstDataRow[parseInt(colIdx)]?.toLowerCase().trim();
      const mappedVal = colMappings[parseInt(colIdx)]?.toLowerCase().trim();
      return headerVal === mappedVal;
    }).length;
    if (headerMatchCount >= mappedCols.length * 0.5 && dataRows.length > 1) {
      startIdx = 1; // Skip header row from data
    }

    const finalDataRows = dataRows.slice(startIdx);
    const grid2D = [headerRow, ...finalDataRows];

    // Create virtual XLSX
    const ws = XLSX.utils.aoa_to_sheet(grid2D);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'PastedData');
    const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });

    const fileName = `Pasted Data ${new Date().toLocaleTimeString()}.xlsx`;
    const newFileObj = {
      id: Math.random().toString(36).substring(7),
      file: new File([wbout], fileName, { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
      name: fileName,
      size: wbout.byteLength,
      sheets: ['PastedData'],
      status: 'ready'
    };

    setFiles(prev => [...prev, newFileObj]);
    resetPasteGrid();
  };

  const onDrop = useCallback(async (acceptedFiles) => {
    setIsProcessing(true);
    
    for (const file of acceptedFiles) {
      try {
        const data = await file.arrayBuffer();
        const workbook = XLSX.read(data);
        
        const newFileObj = {
          id: Math.random().toString(36).substring(7),
          file,
          name: file.name,
          size: file.size,
          sheets: workbook.SheetNames,
          status: 'ready'
        };
        
        setFiles(prev => [...prev, newFileObj]);
      } catch (err) {
        console.error("Error reading workbook:", err);
      }
    }
    
    setIsProcessing(false);
  }, [setFiles]);

  const handleConfirmImport = async () => {
    if (!pendingSheetMetadata) return;
    
    try {
      setIsProcessing(true);
      const { title, data } = pendingSheetMetadata;
      
      const workbook = XLSX.read(data, { type: 'array' });
      
      let finalSheetNames = workbook.SheetNames;
      if (selectedSheetToImport !== 'ALL') {
        if (workbook.SheetNames.includes(selectedSheetToImport)) {
          finalSheetNames = [selectedSheetToImport];
        }
      }
      
      const sheetName = title + ".xlsx";
      const newFileObj = {
        id: Math.random().toString(36).substring(7),
        file: new File([data], sheetName, { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
        name: sheetName,
        size: data.byteLength,
        sheets: finalSheetNames,
        status: 'ready'
      };
      
      setFiles(prev => [...prev, newFileObj]);
      setPendingSheetMetadata(null);
      setSheetUrls('');
      
    } catch (err) {
      console.error(err);
      alert("Import error: " + err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleGoogleSheetImport = async (e) => {
    if (e) e.stopPropagation(); 
    
    const urls = sheetUrls.split('\n').map(u => u.trim()).filter(u => u);

    // Require a URL to be pasted
    if (urls.length === 0) {
      alert("📋 Please paste a Google Sheet URL first, then click Import Sheet!");
      return;
    }

    // Use server-side proxy (bypasses all browser CORS, COOP, and popup security issues)
    const url = urls[0];
    try {
      setIsProcessing(true);
      const res = await api.post("/api/v2/consolidation/fetch-google-sheet", { sheet_url: url });
      if (res.data && res.data.base64_data) {
        const binaryStr = atob(res.data.base64_data);
        const bytes = new Uint8Array(binaryStr.length);
        for (let i = 0; i < binaryStr.length; i++) {
          bytes[i] = binaryStr.charCodeAt(i);
        }
        const data = bytes.buffer;
        const workbook = XLSX.read(data, { type: 'array' });
        const finalSheetNames = workbook.SheetNames;
        const sheetName = res.data.filename || "Google Sheet.xlsx";

        if (finalSheetNames.length === 1) {
          const newFileObj = {
            id: Math.random().toString(36).substring(7),
            file: new File([data], sheetName, { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
            name: sheetName,
            size: res.data.file_size || data.byteLength,
            sheets: finalSheetNames,
            status: 'ready'
          };
          setFiles(prev => [...prev, newFileObj]);
          setPendingSheetMetadata(null);
          setSheetUrls('');
          setIsProcessing(false);
          return;
        } else {
          const sheetsList = finalSheetNames.map((name, idx) => ({
            sheetId: idx.toString(),
            title: name
          }));
          setPendingSheetMetadata({
            sheetId: res.data.sheet_id || "sheet",
            title: sheetName.replace(".xlsx", ""),
            sheets: sheetsList,
            data
          });
          setSelectedSheetToImport('ALL');
          setIsProcessing(false);
          return;
        }
      }
    } catch (err) {
      console.warn("Server proxy fetch error:", err);
      const detailMsg = err.response?.data?.detail || err.message;
      if (detailMsg && detailMsg.startsWith("PRIVATE_SHEET|")) {
        const saEmail = detailMsg.split("|")[1];
        alert(`🔒 This Google Sheet is private!\n\nTo import, share the sheet with:\n📧 ${saEmail}\n\nSteps:\n1. Open your Google Sheet\n2. Click "Share" (top right)\n3. Add "${saEmail}" as a Viewer\n4. Click "Import Sheet" again!`);
      } else if (detailMsg && detailMsg.includes("private")) {
        alert("🔒 This Google Sheet is private. Please open the Google Sheet, click Share → 'Anyone with the link can view' to import!");
      } else {
        alert("⚠️ Failed to import Google Sheet. Please check the URL and try again.");
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'text/csv': ['.csv'],
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'application/vnd.ms-excel': ['.xls']
    }
  });

  const removeFile = (id) => {
    setFiles(prev => prev.filter(f => f.id !== id));
  };



  return (
    <div className="w-full max-w-5xl mx-auto flex flex-col space-y-8 animate-in fade-in duration-300">
      {/* Description Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-800 flex items-center gap-2">
            Import Sources
            <Sparkles className="w-5 h-5 text-blue-500 fill-blue-500/10" />
          </h2>
        </div>
      </div>

      {/* Layout Container */}
      <div className="flex flex-col lg:flex-row items-stretch gap-8 h-full min-h-[450px]">
        
        {/* LEFT SIDE: Dropzone & Buttons */}
        <div className="flex-1 flex flex-col">
          {/* Main Drag-and-drop Card */}
          <div 
            {...getRootProps()} 
            className={`w-full relative border-2 border-dashed rounded-3xl p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-300 min-h-[180px] ${
              isDragActive 
                ? 'border-[#1865F2] bg-[#1865F2]/5 shadow-[0_8px_32px_rgba(24,101,242,0.06)]' 
                : 'border-slate-200 bg-white hover:border-[#1865F2]/50 hover:bg-slate-50/30 shadow-[0_4px_20px_rgba(0,0,0,0.01)]'
            }`}
          >
            <input {...getInputProps()} />
            
            {isDragActive && (
              <div className="absolute inset-0 rounded-3xl bg-[#1865F2]/5 animate-pulse pointer-events-none" />
            )}
            
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-3 transition-transform duration-300 ${
              isDragActive ? 'bg-[#1865F2]/10 scale-110 text-[#1865F2]' : 'bg-slate-50 border border-slate-100 text-slate-400'
            }`}>
              <UploadCloud className="w-5 h-5" />
            </div>
            
            <h3 className="text-sm font-black text-slate-700 mb-1">
              {isProcessing ? "Analyzing spreadsheets..." : (isDragActive ? "Drop the files here" : "Drag & drop spreadsheets here")}
            </h3>
            {!isProcessing && (
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                or click to browse files
              </p>
            )}
          </div>

          <div className="flex items-center w-full gap-4 my-6 px-4">
            <div className="h-px bg-slate-200 flex-1"></div>
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">OR</span>
            <div className="h-px bg-slate-200 flex-1"></div>
          </div>

          {/* Google Sheets URL Input OR Sheet Selection UI */}
          {pendingSheetMetadata ? (
            <div className="w-full bg-white border border-[#1865F2]/20 rounded-3xl p-6 shadow-[0_4px_24px_rgba(24,101,242,0.06)] animate-in zoom-in-95 duration-300">
              <h3 className="text-sm font-black text-slate-700 mb-1 flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-[#34A853]" />
                Select Sheet to Import
              </h3>
              <p className="text-xs text-slate-500 mb-4 font-bold">{pendingSheetMetadata.title}</p>
              
              <div className="relative mb-6">
                <button 
                  onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                  className="w-full border-2 border-slate-200 bg-slate-50 hover:bg-white rounded-xl px-4 py-3 text-xs font-black text-slate-700 focus:bg-white focus:border-[#1865F2] outline-none transition-all flex items-center justify-between"
                >
                  <span className="truncate">
                    {selectedSheetToImport === 'ALL' 
                      ? `Import All Sheets (${pendingSheetMetadata.sheets.length})` 
                      : selectedSheetToImport}
                  </span>
                  <svg className={`w-4 h-4 text-slate-400 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                
                {isDropdownOpen && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setIsDropdownOpen(false)}></div>
                    <div className="absolute z-20 top-full left-0 right-0 mt-2 bg-white border border-slate-150 rounded-xl shadow-[0_8px_30px_rgba(0,0,0,0.12)] overflow-hidden max-h-60 overflow-y-auto custom-scrollbar flex flex-col py-1 animate-in fade-in zoom-in-95 duration-200">
                      <button 
                        onClick={() => { setSelectedSheetToImport('ALL'); setIsDropdownOpen(false); }}
                        className={`w-full text-left px-4 py-3 text-xs font-black transition-colors ${
                          selectedSheetToImport === 'ALL' 
                            ? 'bg-[#1865F2]/10 text-[#1865F2]' 
                            : 'text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        Import All Sheets ({pendingSheetMetadata.sheets.length})
                      </button>
                      {pendingSheetMetadata.sheets.map(s => (
                        <button 
                          key={s.sheetId}
                          onClick={() => { setSelectedSheetToImport(s.title); setIsDropdownOpen(false); }}
                          className={`w-full text-left px-4 py-3 text-xs font-bold transition-colors truncate border-t border-slate-50 ${
                            selectedSheetToImport === s.title 
                              ? 'bg-[#1865F2] text-white shadow-sm' 
                              : 'text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {s.title}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
              
              <div className="flex justify-end gap-3">
                <button 
                  onClick={() => setPendingSheetMetadata(null)}
                  className="px-5 py-2.5 text-[10px] font-bold text-slate-500 hover:bg-slate-50 rounded-xl transition-all uppercase tracking-wider"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleConfirmImport}
                  disabled={isProcessing}
                  className="px-6 py-2.5 bg-[#1865F2] text-white text-[10px] font-black uppercase tracking-wider rounded-xl hover:bg-[#1452c9] disabled:opacity-50 transition-all shadow-sm flex items-center space-x-2"
                >
                  <span>Import Selected</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <div className="w-full bg-white border border-slate-200 rounded-3xl p-6 shadow-sm transition-all focus-within:border-[#1865F2]/50 focus-within:shadow-[0_4px_24px_rgba(24,101,242,0.06)]">
              <h3 className="text-sm font-black text-slate-700 mb-3 flex items-center gap-2">
                <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22Z" fill="#34A853" fillOpacity="0.1"/>
                  <path d="M15.545 10.239H12V12.923H14.076C13.935 13.791 13.197 14.437 12 14.437C10.655 14.437 9.566 13.348 9.566 12C9.566 10.652 10.655 9.563 12 9.563C12.607 9.563 13.155 9.789 13.583 10.157L15.485 8.254C14.568 7.399 13.349 6.883 12 6.883C9.176 6.883 6.883 9.176 6.883 12C6.883 14.824 9.176 17.117 12 17.117C14.824 17.117 17.117 14.824 17.117 12C17.117 11.396 17.009 10.817 16.812 10.279L15.545 10.239Z" fill="#34A853"/>
                </svg>
                Import from Google Sheets
              </h3>
              
              <textarea 
                rows={1}
                placeholder="Paste Google Sheet URL here..." 
                value={sheetUrls}
                onChange={(e) => setSheetUrls(e.target.value)}
                className="w-full border-2 border-slate-100 bg-slate-50 rounded-xl px-4 py-3 text-xs font-medium focus:bg-white focus:border-[#1865F2] focus:ring-4 focus:ring-[#1865F2]/10 outline-none transition-all mb-4 resize-none"
              />
              
              <div className="flex justify-between items-center">
                <div className="flex flex-col items-start gap-0.5 hidden sm:flex">
                  <span className="text-[10px] text-slate-400 font-bold">Paste a shared Google Sheet link to import</span>
                </div>
                <button 
                  onClick={handleGoogleSheetImport}
                  disabled={isProcessing}
                  className="px-6 py-2.5 bg-[#1865F2] text-white text-[10px] font-black uppercase tracking-wider rounded-xl hover:bg-[#1452c9] disabled:opacity-50 transition-all shadow-sm flex items-center space-x-2 ml-auto cursor-pointer"
                >
                  <span>Import Sheet</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Paste Grid OR Toggle Button */}
          {!showPasteGrid ? (
            <>
              <div className="flex items-center w-full gap-4 my-6 px-4">
                <div className="h-px bg-slate-200 flex-1"></div>
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">OR</span>
                <div className="h-px bg-slate-200 flex-1"></div>
              </div>

              <button
                onClick={() => setShowPasteGrid(true)}
                className="w-full bg-white border-2 border-dashed border-slate-200 rounded-3xl p-5 flex items-center justify-center gap-3 text-slate-500 hover:border-[#1865F2]/50 hover:text-[#1865F2] hover:bg-[#1865F2]/[0.02] transition-all group cursor-pointer"
              >
                <div className="p-2.5 bg-slate-50 group-hover:bg-[#1865F2]/10 border border-slate-100 group-hover:border-[#1865F2]/20 rounded-xl transition-all">
                  <ClipboardPaste className="w-4 h-4" />
                </div>
                <div className="text-left">
                  <span className="text-xs font-black block">Paste from Spreadsheet</span>
                  <span className="text-[10px] font-bold text-slate-400 group-hover:text-[#1865F2]/60">Copy rows from Excel / Google Sheets and paste directly here</span>
                </div>
              </button>
            </>
          ) : (
            <>
              <div className="flex items-center w-full gap-4 my-6 px-4">
                <div className="h-px bg-slate-200 flex-1"></div>
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">PASTE DATA</span>
                <div className="h-px bg-slate-200 flex-1"></div>
              </div>

              <div className="w-full bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden animate-in zoom-in-95 fade-in duration-300">
                {/* Grid Header */}
                <div className="flex items-center justify-between px-5 py-3 bg-slate-50/80 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <Table2 className="w-4 h-4 text-[#1865F2]" />
                    <span className="text-xs font-black text-slate-700">Paste Grid</span>
                    <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">{gridData.filter(row => row.some(c => c?.trim())).length} rows</span>
                    <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">{Object.values(colMappings).filter(v => v).length} mapped</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={resetPasteGrid}
                      className="text-[10px] font-bold text-slate-400 hover:text-slate-600 px-3 py-1.5 rounded-lg hover:bg-slate-100 transition-all"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleImportFromGrid}
                      disabled={gridData.length === 0}
                      className="px-4 py-1.5 bg-[#1865F2] text-white text-[10px] font-black uppercase tracking-wider rounded-lg hover:bg-[#1452c9] disabled:opacity-40 transition-all shadow-sm flex items-center gap-1.5"
                    >
                      <ArrowRight className="w-3 h-3" />
                      Import
                    </button>
                  </div>
                </div>

                {/* Paste Zone — shown when no data yet */}
                {gridData.length === 0 ? (
                  <div
                    ref={pasteAreaRef}
                    tabIndex={0}
                    onPaste={handleBulkPaste}
                    className="flex flex-col items-center justify-center py-16 px-6 text-center cursor-text focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[#1865F2]/20 transition-all"
                  >
                    <div className="p-4 bg-[#1865F2]/5 rounded-2xl mb-4">
                      <ClipboardPaste className="w-8 h-8 text-[#1865F2]/60" />
                    </div>
                    <p className="text-sm font-black text-slate-600 mb-1">Click here and paste your data</p>
                    <p className="text-[10px] font-bold text-slate-400 max-w-xs">
                      Select cells in Excel or Google Sheets, copy them (Ctrl+C / Cmd+C), then click this area and paste (Ctrl+V / Cmd+V)
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Column Mapping Row + Data Grid */}
                    <div ref={gridRef} className="overflow-auto max-h-[380px] custom-scrollbar">
                      <table className="w-full border-collapse" style={{ minWidth: `${gridColCount * 160 + 80}px` }}>
                        {/* Column Mapping Dropdowns */}
                        <thead>
                          <tr className="bg-gradient-to-b from-blue-50/80 to-slate-50/50 sticky top-0 z-20">
                            <th className="px-2 py-1 text-center text-[8px] font-black text-slate-400 uppercase tracking-wider border-b-2 border-r border-[#1865F2]/10 w-10 bg-blue-50/80">
                              MAP
                            </th>
                            {Array.from({ length: gridColCount }, (_, colIdx) => (
                              <th key={colIdx} className="px-1 py-1.5 border-b-2 border-r border-[#1865F2]/10 bg-blue-50/80" style={{ minWidth: '150px' }}>
                                <div className="flex items-center gap-0.5">
                                  <select
                                    value={colMappings[colIdx] || ''}
                                    onChange={(e) => handleColMappingChange(colIdx, e.target.value)}
                                    className={`flex-1 text-[10px] font-black rounded-lg px-2 py-1.5 outline-none transition-all cursor-pointer ${
                                      colMappings[colIdx]
                                        ? 'bg-[#1865F2] text-white shadow-sm'
                                        : 'bg-white border border-slate-200 text-slate-500 hover:border-[#1865F2]/50'
                                    }`}
                                  >
                                    {FIELD_OPTIONS.map(opt => (
                                      <option key={opt.key} value={opt.key} disabled={opt.key && Object.values(colMappings).includes(opt.key) && colMappings[colIdx] !== opt.key}>
                                        {opt.label}
                                      </option>
                                    ))}
                                  </select>
                                  <button
                                    onClick={() => removeGridCol(colIdx)}
                                    className="p-0.5 text-slate-300 hover:text-red-500 rounded transition-colors shrink-0"
                                    title="Remove column"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </div>
                              </th>
                            ))}
                            <th className="px-1 py-1.5 border-b-2 border-[#1865F2]/10 w-10 bg-blue-50/80">
                              <button
                                onClick={addGridCol}
                                className="p-1 text-slate-300 hover:text-[#1865F2] rounded transition-colors"
                                title="Add column"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </th>
                          </tr>
                          {/* Column Letter Row */}
                          <tr className="bg-slate-50/50 sticky top-[38px] z-10">
                            <th className="px-2 py-1.5 text-center text-[9px] font-black text-slate-400 uppercase tracking-wider border-b border-r border-slate-100 w-10 bg-slate-50">#</th>
                            {Array.from({ length: gridColCount }, (_, colIdx) => (
                              <th
                                key={colIdx}
                                className={`px-2 py-1.5 text-center text-[9px] font-black uppercase tracking-wider border-b border-r border-slate-100 bg-slate-50 whitespace-nowrap ${
                                  colMappings[colIdx] ? 'text-[#1865F2]' : 'text-slate-400'
                                }`}
                                style={{ minWidth: '150px' }}
                              >
                                {colMappings[colIdx] || `Col ${String.fromCharCode(65 + (colIdx % 26))}${colIdx >= 26 ? Math.floor(colIdx / 26) : ''}`}
                              </th>
                            ))}
                            <th className="px-2 py-1.5 border-b border-slate-100 w-10 bg-slate-50"></th>
                          </tr>
                        </thead>
                        <tbody>
                          {gridData.map((row, rowIdx) => (
                            <tr key={rowIdx} className="group hover:bg-blue-50/30 transition-colors">
                              <td className="px-2 py-0 text-center text-[10px] font-bold text-slate-300 border-r border-b border-slate-50 bg-slate-50/30">{rowIdx + 1}</td>
                              {row.map((cell, colIdx) => (
                                <td key={colIdx} className={`px-0 py-0 border-r border-b border-slate-50 ${colMappings[colIdx] ? 'bg-blue-50/10' : ''}`}>
                                  <input
                                    type="text"
                                    value={cell}
                                    onChange={(e) => handleGridCellChange(rowIdx, colIdx, e.target.value)}
                                    onPaste={(e) => handleCellPaste(e, rowIdx, colIdx)}
                                    className="w-full px-2.5 py-2 text-xs text-slate-700 bg-transparent outline-none focus:bg-blue-50/50 focus:ring-1 focus:ring-inset focus:ring-[#1865F2]/30 transition-all placeholder:text-slate-200"
                                    placeholder="—"
                                  />
                                </td>
                              ))}
                              <td className="px-1 py-0 border-b border-slate-50 text-center">
                                <button
                                  onClick={() => removeGridRow(rowIdx)}
                                  className="p-1 text-slate-200 hover:text-red-500 hover:bg-red-50 rounded transition-all opacity-0 group-hover:opacity-100"
                                  title="Remove row"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Add Row Footer */}
                    <div className="flex items-center justify-between px-5 py-2.5 bg-slate-50/50 border-t border-slate-100">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={addGridRow}
                          className="flex items-center gap-1.5 text-[10px] font-black text-slate-400 hover:text-[#1865F2] transition-colors px-3 py-1.5 rounded-lg hover:bg-[#1865F2]/5"
                        >
                          <Plus className="w-3 h-3" />
                          Add Row
                        </button>
                        <button
                          onClick={addGridCol}
                          className="flex items-center gap-1.5 text-[10px] font-black text-slate-400 hover:text-[#1865F2] transition-colors px-3 py-1.5 rounded-lg hover:bg-[#1865F2]/5"
                        >
                          <Plus className="w-3 h-3" />
                          Add Column
                        </button>
                      </div>
                      <span className="text-[10px] font-bold text-slate-300">Use the dropdowns above to map each column to a field</span>
                    </div>
                  </>
                )}
              </div>
            </>
          )}
        </div>

        {/* RIGHT SIDE: Uploaded Workbooks */}
        <div className="w-full lg:w-[400px] xl:w-[450px] shrink-0 flex flex-col border-2 border-slate-100 bg-slate-50/50 rounded-3xl p-6 h-[400px] lg:h-auto overflow-hidden">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-sm font-black text-slate-700">Uploaded Sheets ({files.length})</h3>
            {files.length > 0 && (
              <button 
                onClick={nextStep}
                className="px-4 py-2 bg-[#1865F2] text-white text-[10px] font-black uppercase tracking-wider rounded-lg hover:bg-[#1452c9] hover:shadow-[0_4px_16px_rgba(24,101,242,0.25)] transition-all flex items-center space-x-1.5 shadow-sm active:scale-95"
              >
                <span>Continue</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto pr-2 space-y-3 custom-scrollbar">

            {Object.keys(pinnedSheets).length > 0 && (
              <div className="mb-4 bg-amber-50/70 border border-amber-200 p-3.5 rounded-2xl">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-black text-amber-800 flex items-center gap-1.5">
                    <Pin className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                    Pinned Sheet Templates ({Object.keys(pinnedSheets).length})
                  </span>
                </div>
                <div className="space-y-1.5 max-h-[160px] overflow-y-auto pr-1">
                  {Object.entries(pinnedSheets).map(([key, item]) => {
                    const sheetName = item.sheetName || key.split('::')[1] || "Sheet1";
                    const fileName = item.customName || item.fileName || `${sheetName}.xlsx`;
                    const isLoaded = files.some(f => f.name === fileName || f.id === key);

                    return (
                      <div 
                        key={key} 
                        onClick={() => loadPinnedSheetIntoFiles(key, item)}
                        className={`p-2.5 rounded-xl border flex items-center justify-between text-xs transition-all cursor-pointer select-none ${
                          isLoaded 
                            ? 'bg-emerald-50/70 border-emerald-200 text-emerald-800' 
                            : 'bg-white border-amber-200/70 hover:bg-amber-100/50 hover:border-amber-300'
                        }`}
                      >
                        <div className="min-w-0 pr-2">
                          <div className="font-black text-slate-800 truncate">{item.customName || sheetName}</div>
                          <div className="text-[9px] font-bold text-slate-450 truncate mt-0.5">Sheet: {sheetName}</div>
                        </div>
                        <div className="flex items-center space-x-1.5 shrink-0">
                          {isLoaded ? (
                            <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 text-[9px] font-black uppercase rounded-lg border border-emerald-200">
                              ✓ Added
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); loadPinnedSheetIntoFiles(key, item); }}
                              className="px-2 py-1 bg-amber-500 text-white rounded-lg text-[9px] font-black uppercase hover:bg-amber-600 transition-colors shadow-3xs"
                            >
                              + Add Sheet
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); removePinnedSheet(key); }}
                            className="p-1 text-slate-300 hover:text-red-500 transition-colors"
                            title="Unpin Template"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}


            {files.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 space-y-4 pb-8">
                <div className="p-4 bg-white border border-slate-100 rounded-2xl shadow-sm">
                  <FileSpreadsheet className="w-8 h-8 text-slate-300" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-500 mb-1">No sheets uploaded yet</p>
                  <p className="text-xs font-medium text-slate-400 max-w-[200px]">Drop files on the left or import from Google Sheets.</p>
                </div>
              </div>
            ) : (
              files.map(f => (
                <div 
                  key={f.id} 
                  className="bg-white p-4 rounded-2xl border border-slate-150/60 shadow-[0_2px_12px_rgba(0,0,0,0.01)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.03)] hover:border-slate-200 transition-all flex items-center space-x-4 relative group"
                >
                  <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl text-emerald-600 shrink-0">
                    <FileSpreadsheet className="w-5 h-5" />
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <h4 className="text-xs font-black text-slate-700 truncate" title={f.name}>{f.name}</h4>
                    <p className="text-[10px] font-bold text-slate-400 uppercase mt-1">
                      {(f.size / 1024).toFixed(1)} KB • {f.sheets.length} Sheet{f.sheets.length > 1 ? 's' : ''}
                    </p>
                  </div>
                  
                  <button 
                    type="button"
                    onClick={(e) => { e.stopPropagation(); removeFile(f.id); }} 
                    className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors absolute right-4 opacity-0 group-hover:opacity-100 shrink-0"
                    title="Remove file"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
