import { useState, useEffect } from 'react';
import { useConsolidation } from '../ConsolidationContext';
import { Database, AlertCircle, Check, ArrowLeft, CheckCircle, RefreshCw, UserPlus, CalendarDays, Loader2 } from 'lucide-react';
import api from '../../../utils/api';
import { useParams } from 'react-router-dom';

export default function Step8_DatabaseSync() {
  const { 
    masterDataset, 
    prevStep,
    selectedCamp, 
    selectedSource, 
    syncOptions 
  } = useConsolidation();
  const { campusId } = useParams();

  const [camps, setCamps] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [commitSuccess, setCommitSuccess] = useState(false);
  const [executedSteps, setExecutedSteps] = useState({
    inserts: false,
    updates: false,
    enrollments: false
  });
  const [error, setError] = useState(null);

  // Fetch camps to get camp name
  useEffect(() => {
    const fetchCamps = async () => {
      try {
        const response = await api.get(`/camps?campus_id=${campusId}&status=active`);
        setCamps(response.data || []);
      } catch (err) {
        console.error("Failed to fetch camps", err);
      }
    };
    if (campusId) fetchCamps();
  }, [campusId]);

  const targetCampObj = camps.find(c => c.camp_id === selectedCamp);
  const targetCampName = targetCampObj ? targetCampObj.camp_name : 'Selected Camp';

  const getFilteredDataset = () => {
    if (selectedSource === 'all') return masterDataset;
    return masterDataset.filter(record => {
      const recordSources = record._sources_list || [record._source];
      return recordSources.includes(selectedSource);
    });
  };

  const handleCommit = async () => {
    setIsProcessing(true);
    setError(null);
    try {
      const filteredRecords = getFilteredDataset();
      await api.post('/import/commit', {
        camp_id: selectedCamp,
        records: filteredRecords,
        sync_options: syncOptions
      });
      setCommitSuccess(true);
      setExecutedSteps({
        inserts: syncOptions.inserts,
        updates: syncOptions.updates,
        enrollments: syncOptions.enrollments
      });
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.detail || "Failed to commit data to database.");
    } finally {
      setIsProcessing(false);
    }
  };

  if (commitSuccess) {
    return (
      <div className="w-full max-w-xl mx-auto flex flex-col items-center justify-center p-12 bg-white rounded-3xl border border-slate-150 shadow-md text-center animate-in fade-in duration-300">
        <div className="w-20 h-20 bg-emerald-50 border border-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center mb-6 shadow-[0_8px_24px_rgba(16,185,129,0.12)]">
          <Check className="w-10 h-10" />
        </div>
        <h2 className="text-xl font-black text-slate-800 mb-2">Import Complete</h2>
        <p className="text-xs font-bold text-slate-400 max-w-sm leading-relaxed mb-4">
          The master student records have been successfully synchronized with the production database. All relationships have been linked.
        </p>

        {/* Sync execution status summary */}
        <div className="w-full bg-slate-50 border border-slate-100 rounded-2xl p-4 text-left mb-8 space-y-2">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-2">Executed Steps</p>
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-slate-655">Insert New Records</span>
            {executedSteps.inserts ? (
              <span className="text-emerald-600 flex items-center gap-1"><CheckCircle className="w-4 h-4" /> Success</span>
            ) : (
              <span className="text-slate-400">Skipped</span>
            )}
          </div>
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-slate-655">Update Existing Data</span>
            {executedSteps.updates ? (
              <span className="text-emerald-600 flex items-center gap-1"><CheckCircle className="w-4 h-4" /> Success</span>
            ) : (
              <span className="text-slate-400">Skipped</span>
            )}
          </div>
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-slate-655">Create Camp Enrollments</span>
            {executedSteps.enrollments ? (
              <span className="text-emerald-600 flex items-center gap-1"><CheckCircle className="w-4 h-4" /> Success</span>
            ) : (
              <span className="text-slate-400">Skipped</span>
            )}
          </div>
        </div>

        <button 
          onClick={() => window.location.href = `/campus/${campusId}`}
          className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white text-xs font-black uppercase tracking-wider rounded-xl transition-all shadow-[0_4px_16px_rgba(15,23,42,0.15)]"
        >
          Return to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col space-y-8 animate-in fade-in duration-300">
      {/* Header Panel */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-800 flex items-center gap-2">
            Database Sync
            <Database className="w-5 h-5 text-blue-500" />
          </h2>
        </div>
        <button 
          onClick={prevStep}
          disabled={isProcessing}
          className="px-5 py-2.5 bg-white text-slate-700 text-xs font-black uppercase tracking-wider rounded-xl hover:bg-slate-50 border border-slate-200 transition-colors flex items-center space-x-2 shrink-0 self-start sm:self-auto shadow-3xs disabled:opacity-50"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200/50 rounded-2xl flex items-start space-x-3 text-rose-700">
          <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" title="Alert" />
          <div>
            <h4 className="text-xs font-black">Sync Engine Alert</h4>
            <p className="text-xs font-bold text-rose-600 mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {/* Sync configuration report */}
      <div className="bg-white border border-slate-150 rounded-3xl p-6 shadow-3xs space-y-6">
        <div>
          <h3 className="text-xs font-black text-slate-400 uppercase tracking-wider mb-3">Sync Parameters</h3>
          <div className="grid grid-cols-2 gap-6 bg-slate-55/40 border border-slate-100 rounded-2xl p-4 text-xs font-bold text-slate-655">
            <div>
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider">Source Workbook</p>
              <p className="mt-1 text-slate-800">{selectedSource === 'all' ? 'All Uploaded Sheets' : selectedSource}</p>
            </div>
            <div>
              <p className="text-[9px] font-black text-slate-400 tracking-wider uppercase">Target Camp</p>
              <p className="mt-1 text-slate-800">{targetCampName}</p>
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-xs font-black text-slate-400 uppercase tracking-wider mb-3">Execution Settings</h3>
          <div className="space-y-3">
            <div className="flex items-center gap-3 p-3 bg-slate-50/50 border border-slate-100/60 rounded-xl">
              <UserPlus className={`w-5 h-5 ${syncOptions.inserts ? 'text-emerald-500' : 'text-slate-300'}`} />
              <div className="flex-1">
                <p className="text-xs font-black text-slate-800 flex items-center gap-2">
                  <span>Insert New Campers & Parents</span>
                  <span className={`text-[9px] px-2 py-0.5 rounded-full font-black uppercase ${syncOptions.inserts ? 'bg-emerald-50 text-emerald-600 border border-emerald-100/50' : 'bg-slate-100 text-slate-400'}`}>
                    {syncOptions.inserts ? 'Enabled' : 'Disabled'}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 bg-slate-50/50 border border-slate-100/60 rounded-xl">
              <RefreshCw className={`w-5 h-5 ${syncOptions.updates ? 'text-amber-500' : 'text-slate-300'} ${isProcessing && syncOptions.updates ? 'animate-spin' : ''}`} />
              <div className="flex-1">
                <p className="text-xs font-black text-slate-800 flex items-center gap-2">
                  <span>Update Existing Student & Parent Data</span>
                  <span className={`text-[9px] px-2 py-0.5 rounded-full font-black uppercase ${syncOptions.updates ? 'bg-amber-50 text-amber-600 border border-amber-100/50' : 'bg-slate-100 text-slate-400'}`}>
                    {syncOptions.updates ? 'Enabled' : 'Disabled'}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 bg-slate-50/50 border border-slate-100/60 rounded-xl">
              <CalendarDays className={`w-5 h-5 ${syncOptions.enrollments ? 'text-blue-500' : 'text-slate-300'}`} />
              <div className="flex-1">
                <p className="text-xs font-black text-slate-800 flex items-center gap-2">
                  <span>Create Camp Enrollments</span>
                  <span className={`text-[9px] px-2 py-0.5 rounded-full font-black uppercase ${syncOptions.enrollments ? 'bg-blue-50 text-blue-600 border border-blue-100/50' : 'bg-slate-100 text-slate-400'}`}>
                    {syncOptions.enrollments ? 'Enabled' : 'Disabled'}
                  </span>
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Database sync trigger button */}
        <div className="flex justify-end pt-4 border-t border-slate-100">
          <button 
            onClick={handleCommit}
            disabled={isProcessing || (!syncOptions.inserts && !syncOptions.updates && !syncOptions.enrollments)}
            className="px-6 py-4 bg-[#1865F2] hover:bg-[#1452c9] text-white text-xs font-black uppercase tracking-wider rounded-xl transition-all shadow-md shadow-blue-500/10 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Writing to Live DB...</span>
              </>
            ) : (
              <>
                <Database className="w-4 h-4" />
                <span>Write to Production Database</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
