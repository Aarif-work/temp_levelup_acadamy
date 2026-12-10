import { useState, useEffect, useRef } from 'react';
import { useConsolidation } from '../ConsolidationContext';
import { Play, Sparkles, SlidersHorizontal, ArrowLeft, ChevronDown, Check, Search, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';
import api from '../../../utils/api';
import { useParams } from 'react-router-dom';

const formatCampDates = (startDateStr, endDateStr) => {
  if (!startDateStr || !endDateStr) return '';
  try {
    const start = new Date(startDateStr + 'T00:00:00');
    const end = new Date(endDateStr + 'T00:00:00');
    const sFmt = start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const eFmt = end.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    return `${sFmt} - ${eFmt}`;
  } catch {
    return `${startDateStr} to ${endDateStr}`;
  }
};

export default function Step6_SetupParameters() {
  const { 
    masterDataset, 
    prevStep, 
    nextStep,
    selectedCamp, 
    setSelectedCamp,
    selectedSource, 
    setSelectedSource,
    dryRunResult, 
    setDryRunResult
  } = useConsolidation();
  const { campusId } = useParams();
  
  const [camps, setCamps] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState(null);

  // Custom Dropdowns State
  const [isSourceOpen, setIsSourceOpen] = useState(false);
  const [isCampOpen, setIsCampOpen] = useState(false);
  const [campSearch, setCampSearch] = useState('');
  
  const [selectedCampDate, setSelectedCampDate] = useState('all');
  
  const sourceDropdownRef = useRef(null);
  const campDropdownRef = useRef(null);

  // Click outside detection to close dropdowns
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (sourceDropdownRef.current && !sourceDropdownRef.current.contains(event.target)) {
        setIsSourceOpen(false);
      }
      if (campDropdownRef.current && !campDropdownRef.current.contains(event.target)) {
        setIsCampOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch camps for the dropdown
  useEffect(() => {
    const fetchCamps = async () => {
      try {
        const response = await api.get(`/camps?campus_id=${campusId}&status=active`);
        const fetchedCamps = response.data || [];
        setCamps(fetchedCamps);
        // Auto-select the camp the user was inside when they navigated here
        if (!selectedCamp && fetchedCamps.length > 0) {
          const savedCampId = sessionStorage.getItem('activeCampId');
          if (savedCampId && fetchedCamps.some(c => c.camp_id === savedCampId)) {
            setSelectedCamp(savedCampId);
          }
        }
      } catch (err) {
        console.error("Failed to fetch camps", err);
      }
    };
    if (campusId) fetchCamps();
  }, [campusId, selectedCamp, setSelectedCamp]);

  // Extract unique sources from all record source lists
  const uniqueSources = Array.from(new Set(
    masterDataset.flatMap(r => r._sources_list || [r._source]).filter(Boolean)
  )).sort();

  const getFilteredDataset = () => {
    if (selectedSource === 'all') return masterDataset;
    return masterDataset.filter(record => {
      const recordSources = record._sources_list || [record._source];
      return recordSources.includes(selectedSource);
    });
  };

  const handleDryRun = async () => {
    if (!selectedCamp) {
      setError("Please select a Target Camp first.");
      return;
    }
    
    setIsProcessing(true);
    setError(null);
    try {
      const filteredRecords = getFilteredDataset();
      const response = await api.post('/import/dry-run', {
        camp_id: selectedCamp,
        records: filteredRecords
      });
      setDryRunResult(response.data);
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to run dry-run simulation.");
    } finally {
      setIsProcessing(false);
    }
  };

  const targetCampObj = camps.find(c => c.camp_id === selectedCamp);
  
  const uniqueCampDates = Array.from(new Set(
    camps.map(c => c.start_date).filter(Boolean)
  )).sort();

  const formatDateLabel = (dateStr) => {
    try {
      const d = new Date(dateStr + 'T00:00:00');
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  const filteredCamps = camps.filter(c => {
    const search = campSearch.toLowerCase();
    const nameMatch = c.camp_name.toLowerCase().includes(search);
    const dateStr = formatCampDates(c.start_date, c.end_date).toLowerCase();
    const dateMatch = dateStr.includes(search);
    
    const dateFilterMatch = selectedCampDate === 'all' || c.start_date === selectedCampDate;
    
    return (nameMatch || dateMatch) && dateFilterMatch;
  });

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col space-y-8 animate-in fade-in duration-300">
      {/* Header Panel */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-800 flex items-center gap-2">
            Simulation Setup
            <Sparkles className="w-5 h-5 text-blue-500" />
          </h2>
        </div>
        <div className="flex items-center space-x-3 self-start sm:self-auto shrink-0">
          <button 
            onClick={prevStep}
            className="px-5 py-2.5 bg-white text-slate-700 text-xs font-black uppercase tracking-wider rounded-xl hover:bg-slate-50 border border-slate-200 transition-colors flex items-center space-x-2 shadow-3xs"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
          
          {dryRunResult && (
            <button 
              onClick={nextStep}
              className="px-5 py-2.5 bg-[#1865F2] hover:bg-[#1452c9] text-white text-xs font-black uppercase tracking-wider rounded-xl transition-all flex items-center space-x-2 shadow-md shadow-blue-500/10"
            >
              <span>Proceed to Summary</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200/50 rounded-2xl flex items-start space-x-3 text-rose-700">
          <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <div>
            <h4 className="text-xs font-black">Simulation Engine Alert</h4>
            <p className="text-xs font-bold text-rose-600 mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {/* Step 1: Configuration Form */}
      <div className="bg-white border border-slate-150 rounded-3xl p-6 shadow-3xs">
        <h3 className="text-xs font-black text-slate-500 uppercase tracking-wider mb-4 flex items-center gap-1.5">
          <SlidersHorizontal className="w-4 h-4 text-slate-400" />
          <span>1. Setup Parameters</span>
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Source Workbook Dropdown */}
          <div className="relative" ref={sourceDropdownRef}>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-2">
              Source Workbook
            </label>
            <button
              type="button"
              onClick={() => !isProcessing && setIsSourceOpen(!isSourceOpen)}
              className="w-full flex items-center justify-between p-3 border border-slate-200 rounded-xl outline-none font-bold text-xs text-slate-700 bg-slate-50/50 cursor-pointer hover:bg-slate-50 hover:border-slate-300 transition-all text-left"
              disabled={isProcessing}
            >
              <span className="truncate">
                {selectedSource === 'all' ? 'All Uploaded Sheets' : selectedSource}
              </span>
              <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isSourceOpen ? 'rotate-180' : ''}`} />
            </button>
            
            {isSourceOpen && (
              <div className="absolute left-0 right-0 mt-2 bg-white rounded-2xl shadow-xl border border-slate-150 z-50 overflow-hidden py-1 animate-in fade-in slide-in-from-top-2 duration-150">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSource('all');
                    setIsSourceOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-4 py-2.5 text-xs text-left hover:bg-slate-50 transition-colors font-bold ${
                    selectedSource === 'all' ? 'text-[#1865F2] bg-blue-50/20' : 'text-slate-700'
                  }`}
                >
                  <span>All Uploaded Sheets</span>
                  {selectedSource === 'all' && <Check className="w-4 h-4 text-[#1865F2]" />}
                </button>
                {uniqueSources.map(s => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      setSelectedSource(s);
                      setIsSourceOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-4 py-2.5 text-xs text-left hover:bg-slate-50 transition-colors font-bold ${
                      selectedSource === s ? 'text-[#1865F2] bg-blue-50/20' : 'text-slate-700'
                    }`}
                  >
                    <span className="truncate">{s}</span>
                    {selectedSource === s && <Check className="w-4 h-4 text-[#1865F2]" />}
                  </button>
                ))}
              </div>
            )}
          </div>
          
          {/* Target Enrollment Camp Dropdown (Searchable) */}
          <div className="relative" ref={campDropdownRef}>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-2">
              Target Enrollment Camp
            </label>
            <button
              type="button"
              onClick={() => !isProcessing && setIsCampOpen(!isCampOpen)}
              className="w-full flex items-center justify-between p-3 border border-slate-200 rounded-xl outline-none font-bold text-xs text-slate-700 bg-slate-50/50 cursor-pointer hover:bg-slate-50 hover:border-slate-300 transition-all text-left"
              disabled={isProcessing}
            >
              <span className="truncate">
                {targetCampObj ? `${targetCampObj.camp_name} (${formatCampDates(targetCampObj.start_date, targetCampObj.end_date)})` : '-- Select Target Camp --'}
              </span>
              <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isCampOpen ? 'rotate-180' : ''}`} />
            </button>
            
            {isCampOpen && (
              <div className="absolute left-0 right-0 mt-2 bg-white rounded-2xl shadow-xl border border-slate-150 z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150 flex flex-col max-h-80">
                <div className="p-2.5 border-b border-slate-100 flex items-center gap-2 bg-slate-50/50">
                  <Search className="w-4 h-4 text-slate-400 shrink-0" />
                  <input
                    type="text"
                    value={campSearch}
                    onChange={(e) => setCampSearch(e.target.value)}
                    placeholder="Search camps..."
                    className="w-full bg-transparent outline-none font-bold text-xs text-slate-700 placeholder-slate-400"
                  />
                </div>
                
                {/* Date filter row inside dropdown */}
                {uniqueCampDates.length > 0 && (
                  <div className="px-2.5 py-1.5 border-b border-slate-100 flex items-center gap-1.5 overflow-x-auto shrink-0 bg-slate-50/20 max-w-full scrollbar-none">
                    <button
                      type="button"
                      onClick={() => setSelectedCampDate('all')}
                      className={`px-2 py-0.5 rounded-lg text-[9px] font-extrabold border transition-all whitespace-nowrap cursor-pointer ${
                        selectedCampDate === 'all'
                          ? 'bg-[#1865F2] border-[#1865F2] text-white shadow-3xs'
                          : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300'
                      }`}
                    >
                      All Weeks
                    </button>
                    {uniqueCampDates.map(d => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setSelectedCampDate(d)}
                        className={`px-2 py-0.5 rounded-lg text-[9px] font-extrabold border transition-all whitespace-nowrap cursor-pointer ${
                          selectedCampDate === d
                            ? 'bg-[#1865F2] border-[#1865F2] text-white shadow-3xs'
                            : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300'
                        }`}
                      >
                        {formatDateLabel(d)}
                      </button>
                    ))}
                  </div>
                )}

                <div className="overflow-y-auto py-1 flex-1">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCamp('');
                      setIsCampOpen(false);
                      setCampSearch('');
                    }}
                    className={`w-full flex items-center justify-between px-4 py-2.5 text-xs text-left hover:bg-slate-50 transition-colors font-bold ${
                      selectedCamp === '' ? 'text-[#1865F2] bg-blue-50/20' : 'text-slate-700'
                    }`}
                  >
                    <span>-- Select Target Camp --</span>
                    {selectedCamp === '' && <Check className="w-4 h-4 text-[#1865F2]" />}
                  </button>
                  {filteredCamps.map(c => (
                    <button
                      key={c.camp_id}
                      type="button"
                      onClick={() => {
                        setSelectedCamp(c.camp_id);
                        setIsCampOpen(false);
                        setCampSearch('');
                      }}
                      className={`w-full flex items-center justify-between px-4 py-2.5 text-xs text-left hover:bg-slate-50 transition-colors font-bold ${
                        selectedCamp === c.camp_id ? 'text-[#1865F2] bg-blue-50/20' : 'text-slate-700'
                      }`}
                    >
                      <div className="flex flex-col text-left">
                        <span className="font-bold text-slate-800">{c.camp_name}</span>
                        <span className="text-[10px] text-slate-400 font-bold mt-0.5">{formatCampDates(c.start_date, c.end_date)}</span>
                      </div>
                      {selectedCamp === c.camp_id && <Check className="w-4 h-4 text-[#1865F2] shrink-0" />}
                    </button>
                  ))}
                  {filteredCamps.length === 0 && (
                    <p className="text-xs text-slate-400 font-bold text-center py-4">No camps found.</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end mt-6">
          <button 
            onClick={handleDryRun}
            disabled={!selectedCamp || isProcessing}
            className="px-6 py-3 bg-[#1865F2] hover:bg-[#1452c9] text-white text-xs font-black uppercase tracking-wider rounded-xl transition-all shadow-md shadow-blue-500/10 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
          >
            <Play className="w-4 h-4" />
            <span>{isProcessing ? 'Simulating...' : dryRunResult ? 'Run Simulation Again' : 'Simulate Import (Dry Run)'}</span>
          </button>
        </div>
      </div>

      {dryRunResult && (
        <div className="p-5 bg-emerald-50 border border-emerald-200/60 rounded-3xl flex items-start space-x-3 text-emerald-800 animate-in fade-in slide-in-from-top-4 duration-300">
          <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
          <div className="flex-1">
            <h4 className="text-sm font-black">Simulation Run Successfully</h4>
            <p className="text-xs font-bold text-emerald-600 mt-1">
              Dry run simulation is complete. We generated mapping actions for {dryRunResult.summary.validated} validated records.
            </p>
            <button
              onClick={nextStep}
              className="mt-3 flex items-center gap-1.5 px-4 py-2 bg-emerald-600 text-white text-[10px] font-black uppercase tracking-wider rounded-lg hover:bg-emerald-700 transition-all shadow-md shadow-emerald-500/15"
            >
              <span>Review Detailed Summary</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
