import React, { useState, useMemo, useEffect } from 'react';
import { useConsolidation } from '../ConsolidationContext';
import { ArrowLeft, ArrowRight, AlertTriangle, AlertCircle, Database, Search, Check, Sparkles, SlidersHorizontal, Users, Link, Download } from 'lucide-react';
import * as XLSX from 'xlsx';

export default function Step5_ValidationResults() {
  const { masterDataset, setMasterDataset, prevStep, nextStep } = useConsolidation();
  const [sourceFilter, setSourceFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [groupByFamily, setGroupByFamily] = useState(false);
  
  // Inline editing & selection state
  const [focusedCell, setFocusedCell] = useState({ record: null, field: null });
  const [editingCell, setEditingCell] = useState({ record: null, field: null });
  const [editValue, setEditValue] = useState("");
  const [, setHistory] = useState([]);
  
  // Handle global copy/paste for Excel-like behavior
  useEffect(() => {
    const handleCopy = (e) => {
      if (focusedCell.record && focusedCell.field && !editingCell.record) {
        e.preventDefault();
        e.clipboardData.setData('text/plain', focusedCell.record[focusedCell.field] || '');
      }
    };
    
    const handlePaste = (e) => {
      if (focusedCell.record && focusedCell.field && !editingCell.record) {
        e.preventDefault();
        const text = (e.clipboardData || window.clipboardData).getData('text');
        
        // Push current state to history before changing
        setHistory(prev => [...prev.slice(-15), masterDataset]);
        
        // Update the master dataset with the pasted text
        setMasterDataset(prev => prev.map(item => {
          if (item === focusedCell.record) {
            return { ...item, [focusedCell.field]: text.trim() };
          }
          return item;
        }));
      }
    };

    const handleUndo = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        if (!editingCell.record) { // only trigger global undo if not currently typing in a cell
          e.preventDefault();
          setHistory(prevHistory => {
            if (prevHistory.length === 0) return prevHistory;
            const previousState = prevHistory[prevHistory.length - 1];
            setMasterDataset(previousState);
            return prevHistory.slice(0, -1);
          });
        }
      }
    };

    document.addEventListener('copy', handleCopy);
    document.addEventListener('paste', handlePaste);
    document.addEventListener('keydown', handleUndo);
    return () => {
      document.removeEventListener('copy', handleCopy);
      document.removeEventListener('paste', handlePaste);
      document.removeEventListener('keydown', handleUndo);
    };
  }, [focusedCell, editingCell, masterDataset, setMasterDataset]);
  
  const uniqueSources = useMemo(() => {
    const sources = new Set();
    masterDataset.forEach(r => {
      if (r._source) sources.add(r._source);
      if (r._sources_list) r._sources_list.forEach(s => sources.add(s));
    });
    return Array.from(sources).sort();
  }, [masterDataset]);

  const EXPORT_HEADERS = [
    "student_full_name",
    "student_age",
    "parent_1_full_name",
    "parent_1_phone",
    "parent_1_email",
    "parent_1_work_email",
    "parent_2_full_name",
    "parent_2_phone",
    "parent_2_email",
    "parent_2_work_email",
    "scheduled_days"
  ];

  const handleSaveEdit = (record, field, newValue) => {
    let finalValue = newValue;
    if (field.includes('email') && typeof finalValue === 'string') {
      finalValue = finalValue.toLowerCase().trim();
    }
    
    if (record[field] !== finalValue) {
      // Save history snapshot before making the change
      setHistory(prev => [...prev.slice(-15), masterDataset]);
      
      setMasterDataset(prev => prev.map(item => {
        if (item === record) {
          return { ...item, [field]: finalValue };
        }
        return item;
      }));
    }
  };

  const commitEdit = () => {
    if (editingCell.record && editingCell.field) {
      handleSaveEdit(editingCell.record, editingCell.field, editValue);
      setFocusedCell({ record: editingCell.record, field: editingCell.field });
      setEditingCell({ record: null, field: null });
    }
  };

  const renderCell = (record, field, fallback = '-') => {
    const isEditing = editingCell.record === record && editingCell.field === field;
    const isFocused = focusedCell.record === record && focusedCell.field === field && !isEditing;
    
    if (isEditing) {
      return (
        <input 
          autoFocus
          type="text"
          value={editValue}
          onChange={e => setEditValue(e.target.value)}
          onBlur={commitEdit}
          onKeyDown={e => {
            if (e.key === 'Enter') commitEdit();
            if (e.key === 'Escape') {
              setFocusedCell({ record: editingCell.record, field: editingCell.field });
              setEditingCell({ record: null, field: null });
            }
          }}
          className="w-full bg-white border-2 border-[#1865F2] rounded-md px-2 py-1 text-xs outline-none text-[#1865F2] font-black shadow-3xs"
        />
      );
    }
    
    return (
      <div 
        tabIndex={0}
        className={`cursor-pointer py-1 px-2 -mx-2 rounded transition-colors truncate border-2 outline-none ${
          isFocused ? 'border-[#1865F2] bg-blue-50/50' : 'border-transparent hover:border-slate-200 hover:bg-slate-50'
        }`}
        onClick={() => {
          setFocusedCell({ record, field });
        }}
        onDoubleClick={() => {
          setEditingCell({ record, field });
          setEditValue(record[field] || '');
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            setEditingCell({ record, field });
            setEditValue(record[field] || '');
          }
          if (e.key === 'Backspace' || e.key === 'Delete') {
            e.preventDefault();
            handleSaveEdit(record, field, '');
          }
        }}
        title="Single-click to select (Ctrl+C/V), Double-click to type"
      >
        {((field === 'parent_1_work_email' && record[field] && record[field] === record.parent_1_email) ||
          (field === 'parent_2_work_email' && record[field] && record[field] === record.parent_2_email))
            ? fallback 
            : (record[field] || fallback)}
      </div>
    );
  };

  const exportToExcelSources = (targetSource = 'all') => {
    const groupedBySource = {};
    masterDataset.forEach(record => {
      const recordSources = record._sources_list || [record._source || 'Unknown Sheet'];
      recordSources.forEach(sourceName => {
        if (targetSource !== 'all' && sourceName !== targetSource) return;
        if (!groupedBySource[sourceName]) {
          groupedBySource[sourceName] = [];
        }
        const cleanRecord = {};
        EXPORT_HEADERS.forEach(h => {
          cleanRecord[h] = record[h] !== undefined && record[h] !== null ? record[h] : "";
        });
        groupedBySource[sourceName].push(cleanRecord);
      });
    });
    const workbook = XLSX.utils.book_new();
    Object.keys(groupedBySource).forEach(sourceName => {
      const safeSheetName = sourceName.replace(/[\\/*?:[\]]/g, '').substring(0, 31);
      const worksheet = XLSX.utils.json_to_sheet(groupedBySource[sourceName]);
      XLSX.utils.book_append_sheet(workbook, worksheet, safeSheetName);
    });
    const filename = targetSource === 'all' ? "Original_Uploads.xlsx" : `${targetSource.replace(/[\\/*?:[\]]/g, '')}.xlsx`;
    XLSX.writeFile(workbook, filename);
  };

  const handleDownloadExcel = () => {
    if (!masterDataset || masterDataset.length === 0) {
      alert("No records to export.");
      return;
    }
    
    const exportData = masterDataset.map(record => {
      const cleanRecord = {};
      EXPORT_HEADERS.forEach(h => {
        const headerLabel = h.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
        cleanRecord[headerLabel] = record[h] !== undefined && record[h] !== null ? record[h] : "";
      });
      return cleanRecord;
    });

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Validated Dataset");
    
    const timestamp = new Date().toISOString().slice(0, 10);
    XLSX.writeFile(workbook, `Consolidated_Validation_Data_${timestamp}.xlsx`);
  };

  const filteredDataset = masterDataset.filter(record => {
    
    if (sourceFilter !== 'all') {
      const recordSources = record._sources_list || [record._source];
      if (!recordSources.includes(sourceFilter)) return false;
    }
    
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      const searchableFields = [
        'student_full_name', 'parent_1_full_name', 'parent_2_full_name',
        'parent_1_email', 'parent_2_email', 'parent_1_phone', 'parent_2_phone'
      ];
      const match = searchableFields.some(field => {
        return record[field] && String(record[field]).toLowerCase().includes(q);
      });
      if (!match) return false;
    }
    
    return true;
  });

  const groupedDataset = useMemo(() => {
    
    const groups = {};
    const ungrouped = [];
    
    filteredDataset.forEach((record, originalIndex) => {
      const p_email = (record.parent_1_email || "").toLowerCase().trim();
      const p_phone = (record.parent_1_phone || "").replace(/\D/g, '');
      const p_name = (record.parent_1_full_name || "").toLowerCase().trim();
      
      let cache_key = null;
      if (p_email) cache_key = `email:${p_email}`;
      else if (p_phone) cache_key = `phone:${p_phone}`;
      else if (p_name) cache_key = `name:${p_name}`;
      
      if (cache_key) {
        if (!groups[cache_key]) groups[cache_key] = { key: cache_key, records: [] };
        groups[cache_key].records.push({ record, originalIndex });
      } else {
        ungrouped.push({ record, originalIndex });
      }
    });
    
    return Object.values(groups)
      .sort((a,b) => {
        if (b.records.length !== a.records.length) return b.records.length - a.records.length;
        const nameA = (a.records[0].record.parent_1_full_name || "").toLowerCase();
        const nameB = (b.records[0].record.parent_1_full_name || "").toLowerCase();
        return nameA.localeCompare(nameB);
      })
      .concat(ungrouped.length > 0 ? [{ key: 'ungrouped', isUngrouped: true, records: ungrouped }] : []);
  }, [filteredDataset]);

  const renderTableRow = (record, rIdx, linkedGroup = null, colorIdx = 0, isGroupedView = false) => {
    const hasNoEmails = !record.parent_1_email && !record.parent_1_work_email && !record.parent_2_email && !record.parent_2_work_email;
    

    const isLinked = linkedGroup && linkedGroup.records.length > 1;
    const colors = ['border-l-indigo-500 bg-indigo-50/20', 'border-l-fuchsia-500 bg-fuchsia-50/20', 'border-l-sky-500 bg-sky-50/20', 'border-l-amber-500 bg-amber-50/20'];
    const linkStyle = isLinked ? `border-l-4 ${colors[colorIdx % colors.length]}` : '';

    return (
      <tr 
        key={`row-${rIdx}`} 
        className={`transition-all hover:bg-slate-50/50 ${
          hasNoEmails 
            ? 'bg-rose-50/30 hover:bg-rose-50/50 border-l-2 border-l-rose-500' 
            : linkStyle
        }`}
      >
        {isGroupedView && isLinked && linkedGroup.records[0].record === record && (
          <td rowSpan={linkedGroup.records.length} className="w-8 border-r border-indigo-100 bg-indigo-50/10 p-0 relative">
            <div className="absolute inset-y-3 right-0 w-4 border-l-2 border-t-2 border-b-2 border-indigo-400 rounded-l-xl opacity-80"></div>
            <div className="absolute top-1/2 right-[6px] -translate-y-1/2 bg-white rounded-full p-1 border border-indigo-200 shadow-sm z-10">
              <Link className="w-3 h-3 text-indigo-600" />
            </div>
          </td>
        )}
        {isGroupedView && !isLinked && (
          <td className="w-8 border-r border-slate-100 bg-slate-50/10"></td>
        )}
        <td className="px-3 py-3 text-center font-bold text-slate-400 border-r border-slate-100 bg-slate-50/10 w-10">
          {rIdx + 1}
        </td>
        <td className={`px-4 py-3 text-center border-r border-slate-100 bg-slate-50/30`}>
          {hasNoEmails ? (
            <div 
              className="inline-flex p-1 rounded-lg bg-rose-50 text-rose-600 border border-rose-100/50 cursor-help" 
              title="No email addresses provided for this student's parents."
            >
              <AlertTriangle className="w-3.5 h-3.5" />
            </div>
          ) : (
            <div className="inline-flex p-1 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100/50" title="Validated">
              <Check className="w-3.5 h-3.5" />
            </div>
          )}
        </td>
        <td className="px-4 py-3 font-bold text-slate-800 truncate">{renderCell(record, 'student_full_name')}</td>
        <td className="px-4 py-3 text-center font-bold text-slate-650 truncate">{renderCell(record, 'student_age')}</td>
        <td className="px-4 py-3 text-slate-600 truncate">
          <div className="flex items-center space-x-1.5">
            {isLinked && (
              <div title={`Linked with ${linkedGroup.records.length - 1} sibling(s)`} className="flex-shrink-0 text-indigo-500 bg-indigo-50 p-1 rounded-md border border-indigo-100">
                <Link className="w-3 h-3" />
              </div>
            )}
            <span className="truncate">{renderCell(record, 'parent_1_full_name')}</span>
          </div>
        </td>
        <td className={`px-4 py-3 text-slate-600 truncate ${hasNoEmails ? 'bg-rose-100/50 text-rose-700 font-bold' : ''}`}>{renderCell(record, 'parent_1_email')}</td>
        <td className={`px-4 py-3 text-slate-600 truncate ${hasNoEmails ? 'bg-rose-100/50 text-rose-700 font-bold' : ''}`}>{renderCell(record, 'parent_1_work_email')}</td>
        <td className="px-4 py-3 text-slate-600 truncate">{renderCell(record, 'parent_1_phone')}</td>
        <td className="px-4 py-3 text-slate-600 truncate">{renderCell(record, 'parent_2_full_name')}</td>
        <td className={`px-4 py-3 text-slate-600 truncate ${hasNoEmails ? 'bg-rose-100/50 text-rose-700 font-bold' : ''}`}>{renderCell(record, 'parent_2_email')}</td>
        <td className={`px-4 py-3 text-slate-600 truncate ${hasNoEmails ? 'bg-rose-100/50 text-rose-700 font-bold' : ''}`}>{renderCell(record, 'parent_2_work_email')}</td>
        <td className="px-4 py-3 text-slate-600 truncate">{renderCell(record, 'parent_2_phone')}</td>
        <td className="px-4 py-3 text-slate-600 truncate" title={record.scheduled_days || "N/A"}>{renderCell(record, 'scheduled_days')}</td>
        <td className="px-4 py-3 text-center">
          <span className="inline-block px-2 py-0.5 bg-slate-100 border border-slate-200 text-slate-500 text-[9px] font-black rounded-full whitespace-nowrap">
            {record._sources || 1} file{record._sources > 1 ? 's' : ''}
          </span>
        </td>
      </tr>
    );
  };

  if (!masterDataset || masterDataset.length === 0) {
    return (
      <div className="w-full max-w-xl mx-auto flex flex-col items-center justify-center p-12 bg-white rounded-3xl border border-slate-150 shadow-md text-center">
        <AlertCircle className="w-12 h-12 text-rose-500 mb-4" />
        <h3 className="text-lg font-black text-slate-800">No Data Available</h3>
        <p className="text-xs font-bold text-slate-400 mt-1">Please go back and run the consolidation engine.</p>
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
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 p-6 border-b border-slate-100 bg-slate-50/30 shrink-0">
        <div>
          <h2 className="text-xl font-black text-slate-800 flex items-center gap-2">
            Validation Dashboard
            <Sparkles className="w-5 h-5 text-blue-500" />
          </h2>
        </div>
        
        <div className="flex flex-wrap items-center gap-2.5">
          <button 
            onClick={prevStep}
            className="px-4 py-2.5 bg-white text-slate-700 text-xs font-black uppercase tracking-wider rounded-xl hover:bg-slate-50 border border-slate-200 transition-colors flex items-center space-x-1.5 shadow-3xs"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
          
          <button 
            type="button"
            onClick={handleDownloadExcel}
            className="px-4 py-2.5 bg-emerald-600 text-white text-xs font-black uppercase tracking-wider rounded-xl hover:bg-emerald-700 transition-all flex items-center space-x-1.5 shadow-sm cursor-pointer"
            title="Download current validated data with all manual edits included"
          >
            <Download className="w-4 h-4" />
            <span>Download Excel</span>
          </button>

          <div className="relative group">
            <button 
              type="button"
              className="px-4 py-2.5 bg-purple-50 border border-purple-150 text-purple-600 text-xs font-black uppercase tracking-wider rounded-xl hover:bg-purple-100 transition-all flex items-center space-x-1.5 shadow-3xs cursor-pointer"
            >
              <Database className="w-4 h-4" />
              <span>By Upload</span>
            </button>
            
            <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-slate-150 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50 overflow-hidden">
              <button 
                onClick={() => exportToExcelSources('all')}
                className="w-full text-left px-4 py-3 text-xs font-black text-slate-700 hover:bg-purple-50 hover:text-[#1865F2] border-b border-slate-100 transition-colors"
              >
                Export All Sheets (Multiple Tabs)
              </button>
              <div className="max-h-48 overflow-y-auto">
                {uniqueSources.map(source => (
                  <button 
                    key={source}
                    onClick={() => exportToExcelSources(source)}
                    className="w-full text-left px-4 py-2.5 text-xs font-bold text-slate-500 hover:bg-slate-50 hover:text-slate-800 transition-colors truncate"
                    title={source}
                  >
                    {source}
                  </button>
                ))}
              </div>
            </div>
          </div>
          
          <button 
            onClick={nextStep}
            className="px-5 py-2.5 bg-[#1865F2] text-white text-xs font-black uppercase tracking-wider rounded-xl hover:bg-[#1452c9] transition-colors shadow-md shadow-blue-500/10 flex items-center space-x-1.5"
          >
            <span>Database Sync</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>


      <div className="bg-slate-50/20 border-b border-slate-100 px-6 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-4 shrink-0">
        <div className="flex items-center space-x-2">
          <SlidersHorizontal className="w-3.5 h-3.5 text-slate-450" />
          <span className="text-[10px] font-black text-slate-450 uppercase tracking-wider">Upload Filter:</span>
          <select 
            value={sourceFilter} 
            onChange={(e) => setSourceFilter(e.target.value)}
            className="text-xs border border-slate-200 rounded-xl bg-white px-3 py-2 outline-none font-bold text-slate-650 max-w-xs truncate cursor-pointer focus:border-slate-350"
          >
            <option value="all">All Sheets ({masterDataset.length} students)</option>
            {uniqueSources.map(source => (
              <option key={source} value={source}>{source}</option>
            ))}
          </select>
        </div>
        
        <div className="flex items-center space-x-3 w-full md:w-auto">
          <button
            onClick={() => setGroupByFamily(!groupByFamily)}
            className={`px-4 py-2 text-xs font-black uppercase tracking-wider rounded-xl transition-all border flex items-center space-x-2 ${
              groupByFamily 
                ? 'bg-blue-50 border-blue-200 text-blue-700 shadow-[0_2px_10px_rgba(59,130,246,0.12)]' 
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 shadow-3xs'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Group By Family</span>
          </button>
          
          <div className="relative w-full md:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search records..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="text-xs border border-slate-200 rounded-xl bg-white pl-9 pr-3 py-2 outline-none w-full font-bold text-slate-700 placeholder-slate-400 focus:border-slate-350 shadow-3xs"
          />
        </div>
        </div>
      </div>

      <div className="flex-1 overflow-auto min-h-0 bg-slate-50/10">
        {filteredDataset.length === 0 ? (
          <div className="h-full flex items-center justify-center text-slate-400 text-xs font-bold p-8">
            No records matched the active filters.
          </div>
        ) : (
          <table className="w-full text-left border-collapse text-[11px] font-medium text-slate-650">
            <thead className="bg-slate-50 font-black text-slate-400 uppercase text-[9px] tracking-wider sticky top-0 z-10 border-b border-slate-150">
              <tr>
                {groupByFamily && <th className="w-8 border-r border-slate-150"></th>}
                <th className="px-3 py-3 text-center text-slate-400 border-r border-slate-150 w-10">#</th>
                <th className="px-4 py-3 text-center border-r border-slate-150 w-16">Status</th>
                <th className="px-4 py-3 min-w-[120px]">Student Name</th>
                <th className="px-4 py-3 w-16 text-center">Age</th>
                <th className="px-4 py-3 min-w-[120px]">Parent 1 Name</th>
                <th className="px-4 py-3 min-w-[150px]">Parent 1 Email</th>
                <th className="px-4 py-3 min-w-[150px]">Parent 1 Work Email</th>
                <th className="px-4 py-3 min-w-[110px]">Parent 1 Phone</th>
                <th className="px-4 py-3 min-w-[120px]">Parent 2 Name</th>
                <th className="px-4 py-3 min-w-[150px]">Parent 2 Email</th>
                <th className="px-4 py-3 min-w-[150px]">Parent 2 Work Email</th>
                <th className="px-4 py-3 min-w-[110px]">Parent 2 Phone</th>
                <th className="px-4 py-3 min-w-[130px]">Schedule Dates</th>
                <th className="px-4 py-3 text-center w-24">Data Sources</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {groupByFamily && groupedDataset ? (
                groupedDataset.map((group, gIdx) => (
                  <React.Fragment key={`group-${gIdx}`}>
                    {/* Family Header */}
                    {group.records.length > 1 && !group.isUngrouped && (
                      <tr className="bg-indigo-50/60 border-t-2 border-b border-indigo-100">
                        <td colSpan="14" className="px-4 py-2.5">
                          <div className="flex items-center space-x-2">
                            <Users className="w-4 h-4 text-indigo-500" />
                            <span className="text-xs font-black text-indigo-800 uppercase tracking-wider">
                              Family Group: {group.records[0].record.parent_1_full_name || group.records[0].record.parent_1_email || group.records[0].record.parent_1_phone || 'Unknown'}
                            </span>
                            <span className="px-2 py-0.5 bg-indigo-100 text-indigo-700 rounded-full text-[10px] font-bold">
                              {group.records.length} linked students
                            </span>
                          </div>
                        </td>
                      </tr>
                    )}
                    {group.isUngrouped && (
                      <tr className="bg-slate-100 border-t-2 border-b border-slate-200">
                        <td colSpan="14" className="px-4 py-2.5">
                          <div className="flex items-center space-x-2">
                            <AlertCircle className="w-4 h-4 text-slate-500" />
                            <span className="text-xs font-black text-slate-700 uppercase tracking-wider">
                              Unlinked Students
                            </span>
                          </div>
                        </td>
                      </tr>
                    )}
                    {group.records.map((item) => renderTableRow(item.record, item.originalIndex, group, gIdx, true))}
                  </React.Fragment>
                ))
              ) : (
                filteredDataset.map((record, rIdx) => {
                  let myGroup = null;
                  let colorIndex = 0;
                  if (groupedDataset) {
                    const groupIdx = groupedDataset.findIndex(g => !g.isUngrouped && g.records.some(r => r.record === record));
                    if (groupIdx !== -1) {
                      myGroup = groupedDataset[groupIdx];
                      colorIndex = groupIdx;
                    }
                  }
                  return renderTableRow(record, rIdx, myGroup, colorIndex, false);
                })
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
