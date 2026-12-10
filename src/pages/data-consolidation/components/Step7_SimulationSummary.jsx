import { useState, useEffect } from 'react';
import { useConsolidation } from '../ConsolidationContext';
import { Download, ChevronDown, ChevronUp, UserPlus, RefreshCw, CalendarDays, ArrowLeft, ArrowRight, Sparkles, AlertCircle, Check } from 'lucide-react';
import api from '../../../utils/api';
import { useParams } from 'react-router-dom';

export default function Step7_SimulationSummary() {
  const { 
    prevStep, 
    nextStep,
    selectedCamp,
    selectedSource, 
    dryRunResult,
    syncOptions, 
    setSyncOptions,
    masterDataset
  } = useConsolidation();
  const { campusId } = useParams();
  
  const [camps, setCamps] = useState([]);
  const [error, setError] = useState(null);

  // Collapsible sections
  const [openSections, setOpenSections] = useState({
    newEnrollments: false,
    updates: false,
    reassignments: false,
    alreadyRegistered: false
  });

  // Fetch camps to get camp names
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

  const downloadConflictReport = async () => {
    try {
      const filteredRecords = getFilteredDataset();
      const response = await api.post('/import/conflict-report', {
        camp_id: selectedCamp,
        records: filteredRecords
      }, {
        responseType: 'blob'
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'Conflict_Report.csv');
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
    } catch (err) {
      console.error(err);
      setError("Failed to download conflict report.");
    }
  };

  const toggleSection = (section) => {
    setOpenSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const toggleOption = (option) => {
    setSyncOptions(prev => ({ ...prev, [option]: !prev[option] }));
  };

  // Group decisions for detailed lists
  const decisions = dryRunResult?.decisions || [];
  
  const newEnrollmentsList = decisions.filter(d => d.student_action === 'CREATE_STUDENT');
  
  const updatesList = decisions.filter(d => d.student_action !== 'CREATE_STUDENT' && (d.student_action === 'UPDATE_STUDENT' || d.primary_parent_action === 'UPDATE_PARENT' || d.enrollment_action === 'UPDATE_ENROLLMENT')).map(d => {
    const changes = [];
    
    // Compare student fields
    if (d.existing_student && d.normalized_student) {
      const st = d.normalized_student;
      const ex = d.existing_student;
      
      if (st.student_age && Number(st.student_age) !== ex.age) {
        changes.push(`Age: ${ex.age ?? 'N/A'} ➔ ${st.student_age}`);
      }
    }

    // Compare schedule date fields
    if (d.enrollment_action === 'UPDATE_ENROLLMENT') {
      const exDates = d.existing_student?.scheduled_days;
      const exStr = Array.isArray(exDates) ? exDates.map(dt => {
        try {
          const date = new Date(dt + 'T00:00:00');
          return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        } catch {
          return dt;
        }
      }).join(', ') : 'None';
      
      const newDates = d.normalized_student?.scheduled_days;
      let newStr = 'None';
      if (newDates) {
        const dateArr = typeof newDates === 'string' ? newDates.split(',').map(s => s.trim()) : newDates;
        newStr = Array.isArray(dateArr) ? dateArr.map(dt => {
          try {
            const date = new Date(dt + 'T00:00:00');
            return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
          } catch {
            return dt;
          }
        }).join(', ') : newDates;
      }
      changes.push(`Schedule Dates: "${exStr}" ➔ "${newStr}"`);
    }
    
    // Compare parent fields
    if (d.existing_primary_parent && d.normalized_primary_parent) {
      const pr = d.normalized_primary_parent;
      const ex = d.existing_primary_parent;
      
      const cleanCompare = (s1, s2) => {
        const clean = (s) => (s || '').toString().trim().toLowerCase().replace(/\s+/g, ' ');
        return clean(s1) === clean(s2);
      };
      
      const full = pr.parent_1_full_name || `${pr.parent_1_first_name || ''} ${pr.parent_1_last_name || ''}`.trim();
      if (full && !cleanCompare(full, ex.parent_name)) {
        changes.push(`Name: "${ex.parent_name}" ➔ "${full}"`);
      }
      if (pr.parent_1_email && !cleanCompare(pr.parent_1_email, ex.parent_email)) {
        changes.push(`Email: ${ex.parent_email || 'None'} ➔ ${pr.parent_1_email}`);
      }
      if (pr.parent_1_phone && !cleanCompare(pr.parent_1_phone, ex.parent_phone)) {
        changes.push(`Phone: ${ex.parent_phone || 'None'} ➔ ${pr.parent_1_phone}`);
      }
      if (pr.parent_1_work_email && !cleanCompare(pr.parent_1_work_email, ex.parent_work_email)) {
        changes.push(`Work Email: ${ex.parent_work_email || 'None'} ➔ ${pr.parent_1_work_email}`);
      }
      // Secondary Parent Info
      if (pr.parent_2_email && !cleanCompare(pr.parent_2_email, ex.parent_email_2)) {
        changes.push(`Secondary Email: ${ex.parent_email_2 || 'None'} ➔ ${pr.parent_2_email}`);
      }
      if (pr.parent_2_phone && !cleanCompare(pr.parent_2_phone, ex.parent_phone_2)) {
        changes.push(`Secondary Phone: ${ex.parent_phone_2 || 'None'} ➔ ${pr.parent_2_phone}`);
      }
      const p2_full = pr.parent_2_full_name || `${pr.parent_2_first_name || ''} ${pr.parent_2_last_name || ''}`.trim();
      const ex_p2_full = `${ex.parent_first_name_2 || ''} ${ex.parent_last_name_2 || ''}`.trim();
      if (p2_full && !cleanCompare(p2_full, ex_p2_full)) {
        changes.push(`Secondary Name: "${ex_p2_full || 'None'}" ➔ "${p2_full}"`);
      }
    }
    
    return {
      decision: d,
      changes
    };
  }).filter(item => item.changes.length > 0);

  const reassignmentsList = decisions.filter(d => d.enrollment_action === 'CREATE_ENROLLMENT');
  const alreadyRegisteredList = decisions.filter(d => d.enrollment_action === 'SKIP_ENROLLMENT');

  if (!dryRunResult) {
    return (
      <div className="w-full max-w-xl mx-auto flex flex-col items-center justify-center p-12 bg-white rounded-3xl border border-slate-150 shadow-md text-center animate-in fade-in duration-300">
        <Sparkles className="w-10 h-10 text-blue-500 mb-4 animate-pulse" />
        <h2 className="text-lg font-black text-slate-800 mb-1">No Simulation Data</h2>
        <p className="text-xs font-bold text-slate-400 max-w-sm mb-6">
          Please run a simulation on the parameters screen first before reviewing the summary.
        </p>
        <button
          onClick={prevStep}
          className="px-5 py-2.5 bg-slate-905 hover:bg-slate-800 text-white text-xs font-black uppercase tracking-wider rounded-xl transition-all shadow-3xs"
        >
          Go Back
        </button>
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col space-y-8 animate-in fade-in duration-300">
      {/* Header Panel */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-800 flex items-center gap-2">
            Simulation Summary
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
          
          <button 
            onClick={nextStep}
            disabled={!syncOptions.inserts && !syncOptions.updates && !syncOptions.enrollments}
            className="px-5 py-2.5 bg-[#1865F2] hover:bg-[#1452c9] text-white text-xs font-black uppercase tracking-wider rounded-xl transition-all flex items-center space-x-2 shadow-md shadow-blue-500/10 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span>Proceed to Sync</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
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

      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-2">
          <h3 className="text-xs font-black text-slate-500 uppercase tracking-wider">2. Simulation Summary</h3>
          {dryRunResult.summary.failed_records > 0 && (
            <button 
              onClick={downloadConflictReport}
              className="px-4 py-2.5 bg-amber-50 border border-amber-150 text-amber-600 text-xs font-black uppercase tracking-wider rounded-xl hover:bg-amber-100 flex items-center space-x-1.5 transition-all shadow-3xs"
            >
              <Download className="w-4 h-4" />
              <span>Export Conflict Report</span>
            </button>
          )}
        </div>

        {/* Redesigned Premium Executive Stats Dashboard */}
        <div className="bg-white border border-slate-150 rounded-2xl p-6 shadow-3xs space-y-6">
          {/* Top row: High-level metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-slate-50/50 border border-slate-150 rounded-xl p-4 flex items-center justify-between transition-all hover:shadow-3xs">
              <div>
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider">Validated OK</p>
                <p className="text-2xl font-black text-slate-800 mt-1">{dryRunResult.summary.validated}</p>
              </div>
              <div className="w-10 h-10 bg-emerald-50 border border-emerald-100 text-emerald-600 rounded-xl flex items-center justify-center shadow-3xs">
                <Check className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-slate-50/50 border border-slate-150 rounded-xl p-4 flex items-center justify-between transition-all hover:shadow-3xs">
              <div>
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider">Failed / Conflicts</p>
                <p className="text-2xl font-black text-rose-600 mt-1">{dryRunResult.summary.failed_records}</p>
              </div>
              <div className="w-10 h-10 bg-rose-50 border border-rose-100 text-rose-600 rounded-xl flex items-center justify-center shadow-3xs">
                <AlertCircle className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-slate-50/50 border border-slate-150 rounded-xl p-4 flex items-center justify-between transition-all hover:shadow-3xs">
              <div>
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider">Ignored Duplicates</p>
                <p className="text-2xl font-black text-blue-600 mt-1">{dryRunResult.summary.skipped_enrollments}</p>
                <p className="text-[8px] text-blue-400 font-bold mt-0.5">Already registered in camp</p>
              </div>
              <div className="w-10 h-10 bg-blue-50 border border-blue-100 text-blue-600 rounded-xl flex items-center justify-center shadow-3xs">
                <CalendarDays className="w-5 h-5" />
              </div>
            </div>
          </div>

          {/* Bottom row: Granular Camper & Parent Registry details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Camper Registry details */}
            <div className="bg-slate-50/20 border border-slate-150 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-black text-slate-500 uppercase tracking-wider">Camper Registry</p>
                <p className="text-[10px] text-slate-400 font-bold mt-0.5">Profile modifications</p>
              </div>
              <div className="flex gap-2">
                <div className="px-2.5 py-1 bg-emerald-50/40 border border-emerald-100/50 rounded-lg text-center min-w-[50px]">
                  <p className="text-[8px] font-black text-emerald-600 uppercase">Create</p>
                  <p className="text-xs font-black text-emerald-700 mt-0.5">{dryRunResult.summary.created_students}</p>
                </div>
                <div className="px-2.5 py-1 bg-amber-50/40 border border-amber-100/50 rounded-lg text-center min-w-[50px]">
                  <p className="text-[8px] font-black text-amber-600 uppercase">Update</p>
                  <p className="text-xs font-black text-amber-700 mt-0.5">{dryRunResult.summary.updated_students}</p>
                </div>
                <div className="px-2.5 py-1 bg-slate-100/50 border border-slate-200/50 rounded-lg text-center min-w-[50px]">
                  <p className="text-[8px] font-black text-slate-500 uppercase">Skip</p>
                  <p className="text-xs font-black text-slate-600 mt-0.5">{dryRunResult.summary.skipped_students}</p>
                </div>
              </div>
            </div>

            {/* Parent Registry details */}
            <div className="bg-slate-50/20 border border-slate-150 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-black text-slate-500 uppercase tracking-wider">Parent Registry</p>
                <p className="text-[10px] text-slate-400 font-bold mt-0.5">Household relationships</p>
              </div>
              <div className="flex gap-2">
                <div className="px-2.5 py-1 bg-emerald-50/40 border border-emerald-100/50 rounded-lg text-center min-w-[50px]">
                  <p className="text-[8px] font-black text-emerald-600 uppercase">Create</p>
                  <p className="text-xs font-black text-emerald-700 mt-0.5">{dryRunResult.summary.created_parents}</p>
                </div>
                <div className="px-2.5 py-1 bg-amber-50/40 border border-amber-100/50 rounded-lg text-center min-w-[50px]">
                  <p className="text-[8px] font-black text-amber-600 uppercase">Update</p>
                  <p className="text-xs font-black text-amber-700 mt-0.5">{dryRunResult.summary.updated_parents}</p>
                </div>
                {dryRunResult.summary.linked_parents > 0 && (
                  <div className="px-2.5 py-1 bg-indigo-50/40 border border-indigo-100/50 rounded-lg text-center min-w-[50px]">
                    <p className="text-[8px] font-black text-indigo-600 uppercase">Linked</p>
                    <p className="text-xs font-black text-indigo-700 mt-0.5">{dryRunResult.summary.linked_parents}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Action Checkboxes */}
        <div className="bg-white border border-slate-150 rounded-2xl p-6 shadow-3xs space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider">3. Select Execution Options</h4>
            <p className="text-[10px] font-bold text-slate-400 mt-0.5 leading-normal">
              Choose exactly which simulated components you want to write to the live production database.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className={`flex items-start gap-3 p-4 border rounded-xl cursor-pointer transition-all hover:bg-slate-50/30 ${
              syncOptions.inserts 
                ? 'border-blue-200 bg-blue-50/10 shadow-3xs' 
                : 'border-slate-150 bg-white'
            }`}>
              <input 
                type="checkbox"
                checked={syncOptions.inserts}
                onChange={() => toggleOption('inserts')}
                className="w-4 h-4 text-[#1865F2] border-slate-300 rounded focus:ring-blue-500 cursor-pointer mt-0.5"
              />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                  <UserPlus className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>Insert Campers</span>
                </p>
                <p className="text-[10px] font-bold text-slate-400 mt-1 leading-normal">Writes completely new student profiles and parent accounts.</p>
              </div>
            </label>
 
            <label className={`flex items-start gap-3 p-4 border rounded-xl cursor-pointer transition-all hover:bg-slate-50/30 ${
              syncOptions.updates 
                ? 'border-blue-200 bg-blue-50/10 shadow-3xs' 
                : 'border-slate-150 bg-white'
            }`}>
              <input 
                type="checkbox"
                checked={syncOptions.updates}
                onChange={() => toggleOption('updates')}
                className="w-4 h-4 text-[#1865F2] border-slate-300 rounded focus:ring-blue-500 cursor-pointer mt-0.5"
              />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                  <RefreshCw className="w-4 h-4 text-amber-500 shrink-0" />
                  <span>Update Profile Data</span>
                </p>
                <p className="text-[10px] font-bold text-slate-400 mt-1 leading-normal">Updates changing phone numbers, emails, addresses, and details.</p>
              </div>
            </label>
 
            <label className={`flex items-start gap-3 p-4 border rounded-xl cursor-pointer transition-all hover:bg-slate-50/30 ${
              syncOptions.enrollments 
                ? 'border-blue-200 bg-blue-50/10 shadow-3xs' 
                : 'border-slate-150 bg-white'
            }`}>
              <input 
                type="checkbox"
                checked={syncOptions.enrollments}
                onChange={() => toggleOption('enrollments')}
                className="w-4 h-4 text-[#1865F2] border-slate-300 rounded focus:ring-blue-500 cursor-pointer mt-0.5"
              />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                  <CalendarDays className="w-4 h-4 text-blue-500 shrink-0" />
                  <span>Enroll in Camp</span>
                </p>
                <p className="text-[10px] font-bold text-slate-400 mt-1 leading-normal truncate" title={targetCampName}>Assigns student rosters to {targetCampName}.</p>
              </div>
            </label>
          </div>
        </div>

        {/* Detailed Simulation Breakdown Lists */}
        <div className="space-y-4">
          <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-2">4. Detailed Simulation Breakdown</h4>

          {/* 1. New Enrolled Section */}
          <div className="bg-white border border-slate-150 rounded-3xl overflow-hidden shadow-3xs">
            <button 
              onClick={() => toggleSection('newEnrollments')}
              className="w-full flex items-center justify-between p-5 text-left bg-slate-50/30 hover:bg-slate-50/50 transition-all border-b border-slate-100"
            >
              <div>
                <h5 className="text-xs font-black text-slate-800 flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  New Campers to Enroll ({newEnrollmentsList.length})
                </h5>
                <p className="text-[10px] font-bold text-slate-400 mt-0.5">Brand new campers being created and added to database.</p>
              </div>
              {openSections.newEnrollments ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
            </button>
            {openSections.newEnrollments && (
              <div className="p-5 overflow-x-auto max-h-96 overflow-y-auto">
                {newEnrollmentsList.length === 0 ? (
                  <p className="text-xs font-bold text-slate-400 text-center py-4">No new campers to enroll in this workbook.</p>
                ) : (
                  <table className="w-full text-left text-xs font-bold text-slate-655 border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100 text-[10px] font-black text-slate-400 uppercase">
                        <th className="pb-2">Student Name</th>
                        <th className="pb-2">Age</th>
                        <th className="pb-2">Primary Parent</th>
                        <th className="pb-2">Parent Contact</th>
                        <th className="pb-2">Schedule Dates</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {newEnrollmentsList.map((d, index) => {
                        const st = d.normalized_student || {};
                        return (
                          <tr key={index} className="hover:bg-slate-50/30">
                            <td className="py-2.5 font-black text-slate-800">{st.student_first_name} {st.student_last_name}</td>
                            <td className="py-2.5">{st.student_age || 'N/A'}</td>
                            <td className="py-2.5 font-black text-slate-800">{st.parent_1_full_name}</td>
                            <td className="py-2.5 text-[11px] leading-tight">
                              <div>{st.parent_1_email}</div>
                              <div className="text-slate-400 mt-0.5">{st.parent_1_phone}</div>
                            </td>
                            <td className="py-2.5 text-[11px] text-slate-500 font-bold max-w-[200px]" title={st.scheduled_days || "N/A"}>
                              {(() => {
                                const raw = st.scheduled_days || "";
                                if (!raw) return <span className="text-slate-300 italic">No dates</span>;
                                const dates = raw.split(", ").filter(Boolean);
                                if (dates.length === 0) return <span className="text-slate-300 italic">No dates</span>;
                                const fmt = (iso) => {
                                  try {
                                    if (iso.includes('-') && !iso.match(/^\d{4}-\d{2}-\d{2}$/)) {
                                      return iso;
                                    }
                                    const d = new Date(iso + 'T00:00:00');
                                    if (isNaN(d.getTime())) return iso;
                                    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                                  } catch { return iso; }
                                };
                                if (dates.length <= 3) {
                                  return dates.map(fmt).join(", ");
                                }
                                return <span>{fmt(dates[0])} – {fmt(dates[dates.length - 1])} <span className="text-slate-400">({dates.length} days)</span></span>;
                              })()}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </div>

          {/* 2. Updates Section */}
          <div className="bg-white border border-slate-150 rounded-3xl overflow-hidden shadow-3xs">
            <button 
              onClick={() => toggleSection('updates')}
              className="w-full flex items-center justify-between p-5 text-left bg-slate-50/30 hover:bg-slate-50/50 transition-all border-b border-slate-100"
            >
              <div>
                <h5 className="text-xs font-black text-slate-800 flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                  Pending Data Updates ({updatesList.length})
                </h5>
                <p className="text-[10px] font-bold text-slate-400 mt-0.5">Existing database records with changing fields.</p>
              </div>
              {openSections.updates ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
            </button>
            {openSections.updates && (
              <div className="p-5 overflow-x-auto max-h-96 overflow-y-auto">
                {updatesList.length === 0 ? (
                  <p className="text-xs font-bold text-slate-400 text-center py-4">No data updates detected in this workbook.</p>
                ) : (
                  <table className="w-full text-left text-xs font-bold text-slate-655 border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100 text-[10px] font-black text-slate-400 uppercase">
                        <th className="pb-2">Camper / Parent</th>
                        <th className="pb-2">Field Changes (Original ➔ Imported)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {updatesList.map((item, index) => {
                        const d = item.decision;
                        const stName = d.normalized_student ? `${d.normalized_student.student_first_name} ${d.normalized_student.student_last_name}` : 'Unknown';
                        const pName = d.normalized_primary_parent ? (d.normalized_primary_parent.parent_1_full_name || `${d.normalized_primary_parent.parent_1_first_name || ''} ${d.normalized_primary_parent.parent_1_last_name || ''}`.trim()) : 'Unknown';
                        return (
                          <tr key={index} className="hover:bg-slate-50/30">
                            <td className="py-3.5 pr-4 align-top">
                              <div className="font-black text-slate-800">{stName}</div>
                              <div className="text-[10px] text-slate-400 mt-0.5">Parent: {pName}</div>
                            </td>
                            <td className="py-3.5 align-top">
                              <div className="flex flex-col gap-1">
                                {item.changes.map((c, i) => (
                                  <span key={i} className="inline-block px-2.5 py-1 bg-amber-50 border border-amber-100 text-amber-700 rounded-lg text-[10px] font-bold max-w-fit leading-none">{c}</span>
                                ))}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </div>

          {/* 3. Camp Reassignments Section */}
          <div className="bg-white border border-slate-150 rounded-3xl overflow-hidden shadow-3xs">
            <button 
              onClick={() => toggleSection('reassignments')}
              className="w-full flex items-center justify-between p-5 text-left bg-slate-50/30 hover:bg-slate-50/50 transition-all border-b border-slate-100"
            >
              <div>
                <h5 className="text-xs font-black text-slate-800 flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                  Active Camp Assignments ({reassignmentsList.length})
                </h5>
                <p className="text-[10px] font-bold text-slate-400 mt-0.5">Campers registering into: {targetCampName}</p>
              </div>
              {openSections.reassignments ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
            </button>
            {openSections.reassignments && (
              <div className="p-5 overflow-x-auto max-h-96 overflow-y-auto">
                {reassignmentsList.length === 0 ? (
                  <p className="text-xs font-bold text-slate-400 text-center py-4">No camp assignments generated.</p>
                ) : (
                  <table className="w-full text-left text-xs font-bold text-slate-655 border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100 text-[10px] font-black text-slate-400 uppercase">
                        <th className="pb-2">Camper Name</th>
                        <th className="pb-2">Enrollment Flow (Current ➔ Target)</th>
                        <th className="pb-2">Schedule Dates</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {reassignmentsList.map((d, index) => {
                        const name = d.normalized_student ? `${d.normalized_student.student_first_name} ${d.normalized_student.student_last_name}` : 'Unknown';
                        const oldCamps = d.existing_camps || [];
                        return (
                          <tr key={index} className="hover:bg-slate-50/30">
                            <td className="py-3 font-black text-slate-800">{name}</td>
                            <td className="py-3 pr-4">
                              <div className="flex items-center gap-3 text-[10px]">
                                <div className="flex flex-col gap-1.5 items-start flex-1">
                                  {oldCamps.length === 0 ? (
                                    <span className="px-2 py-1 bg-slate-50 border border-slate-200 rounded-md text-slate-500 font-bold leading-snug">New Registration</span>
                                  ) : (
                                    oldCamps.map((oc, oi) => (
                                      <span key={oi} className="px-2 py-1 bg-slate-50 border border-slate-200 rounded-md text-slate-600 font-bold leading-snug break-words whitespace-normal text-left">{oc}</span>
                                    ))
                                  )}
                                </div>
                                <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                                <div className="flex-1">
                                  <span className="inline-block px-2 py-1 bg-blue-50 border border-blue-100 text-blue-700 rounded-md font-bold leading-snug break-words whitespace-normal">{targetCampName}</span>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 text-[11px] text-slate-500 font-bold max-w-[200px]" title={d.normalized_student?.scheduled_days || "N/A"}>
                              {(() => {
                                const raw = d.normalized_student?.scheduled_days || "";
                                if (!raw) return <span className="text-slate-300 italic">No dates</span>;
                                const dates = raw.split(", ").filter(Boolean);
                                if (dates.length === 0) return <span className="text-slate-300 italic">No dates</span>;
                                const fmt = (iso) => {
                                  try {
                                    if (iso.includes('-') && !iso.match(/^\d{4}-\d{2}-\d{2}$/)) {
                                      return iso;
                                    }
                                    const dt = new Date(iso + 'T00:00:00');
                                    if (isNaN(dt.getTime())) return iso;
                                    return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                                  } catch { return iso; }
                                };
                                if (dates.length <= 3) {
                                  return dates.map(fmt).join(", ");
                                }
                                return <span>{fmt(dates[0])} – {fmt(dates[dates.length - 1])} <span className="text-slate-400">({dates.length} days)</span></span>;
                              })()}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </div>

          {/* 4. Already Registered Section */}
          <div className="bg-white border border-slate-150 rounded-3xl overflow-hidden shadow-3xs">
            <button 
              onClick={() => toggleSection('alreadyRegistered')}
              className="w-full flex items-center justify-between p-5 text-left bg-slate-50/30 hover:bg-slate-50/50 transition-all border-b border-slate-100"
            >
              <div>
                <h5 className="text-xs font-black text-slate-800 flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-400" />
                  Already Registered / Ignored Duplicates ({alreadyRegisteredList.length})
                </h5>
                <p className="text-[10px] font-bold text-slate-400 mt-0.5">Campers who are already actively enrolled in this camp.</p>
              </div>
              {openSections.alreadyRegistered ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
            </button>
            {openSections.alreadyRegistered && (
              <div className="p-5 overflow-x-auto max-h-96 overflow-y-auto">
                {alreadyRegisteredList.length === 0 ? (
                  <p className="text-xs font-bold text-slate-400 text-center py-4">No duplicate registrations detected in this camp.</p>
                ) : (
                  <table className="w-full text-left text-xs font-bold text-slate-655 border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100 text-[10px] font-black text-slate-400 uppercase">
                        <th className="pb-2">Camper Name</th>
                        <th className="pb-2">Parent Name</th>
                        <th className="pb-2">Current Active Camp</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {alreadyRegisteredList.map((d, index) => {
                        const name = d.normalized_student ? `${d.normalized_student.student_first_name} ${d.normalized_student.student_last_name}` : 'Unknown';
                        const parentName = d.normalized_primary_parent ? (d.normalized_primary_parent.parent_1_full_name || `${d.normalized_primary_parent.parent_1_first_name || ''} ${d.normalized_primary_parent.parent_1_last_name || ''}`.trim()) : 'Unknown';
                        return (
                          <tr key={index} className="hover:bg-slate-50/30">
                            <td className="py-3 font-black text-slate-800">{name}</td>
                            <td className="py-3">{parentName}</td>
                            <td className="py-3">
                              <span className="px-2 py-0.5 bg-slate-100 border border-slate-150 rounded text-slate-500 font-bold">{targetCampName}</span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Action Footer */}
      <div className="flex justify-end pt-6 border-t border-slate-100">
        <button 
          onClick={nextStep}
          disabled={!syncOptions.inserts && !syncOptions.updates && !syncOptions.enrollments}
          className="px-6 py-3.5 bg-[#1865F2] hover:bg-[#1452c9] text-white text-xs font-black uppercase tracking-wider rounded-xl transition-all shadow-md shadow-blue-500/10 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
        >
          <span>Proceed to Sync</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
