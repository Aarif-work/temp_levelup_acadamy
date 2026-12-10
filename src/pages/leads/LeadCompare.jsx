import { useState, useEffect } from 'react';
import { Copy, Check, Search, ShieldAlert, ArrowLeft } from 'lucide-react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import { useAuthStore } from '../../store/useAuthStore';
import { useDataStore } from '../../store/useDataStore';
import { ROLES } from '../../types';

const LeadCompare = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { campuses, fetchCampuses } = useDataStore();
  const { campusId: urlCampusId, campusName } = useParams();

  const allowedRoles = [ROLES.SUPER_ADMIN, ROLES.SPECIAL_ADMIN, "super_admin", "special_admin"];
  const isAllowed = user?.role && allowedRoles.includes(user.role);
  
  const [file, setFile] = useState(null);
  const [selectedCampusId, setSelectedCampusId] = useState(urlCampusId || '');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [activeView, setActiveView] = useState('new_leads'); // 'new_leads', 'duplicates', 'already_in_db'
  const [isCopied, setIsCopied] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handleCopyEmails = async (dataToShow) => {
    if (!dataToShow || dataToShow.length === 0) return;
    
    const headers = Object.keys(dataToShow[0]);
    const emailHeader = headers.find(h => h.toLowerCase().includes('email'));
    
    if (!emailHeader) return;
    
    const emails = Array.from(
      new Set(
        dataToShow
          .map(row => row[emailHeader])
          .filter(e => e && typeof e === 'string' && e.trim() !== '')
      )
    ).join('\n');
    
    if (!emails) return;

    try {
      await navigator.clipboard.writeText(emails);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy emails:', err);
    }
  };

  useEffect(() => {
    if (isAllowed && campuses.length === 0) {
      fetchCampuses();
    }
  }, [isAllowed, campuses.length, fetchCampuses]);

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
    setResults(null);
    setError(null);
    setSearchQuery('');
  };

  const handleUpload = async () => {
    if (!file || !selectedCampusId) {
      setError("Please select a campus and upload a file.");
      return;
    }

    setLoading(true);
    setError(null);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('campus_id', selectedCampusId);

    try {
      // Send to our new backend endpoint
      const response = await api.post('/leads/compare-csv', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      setResults(response.data);
      if (response.data.new_leads_count > 0) setActiveView('new_leads');
      else if (response.data.duplicates_in_sheet > 0) setActiveView('duplicates');
      else if (response.data.already_in_db > 0) setActiveView('already_in_db');
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.detail || 'Failed to compare leads. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const downloadNewLeads = () => {
    if (!results || !results.new_leads_data || results.new_leads_data.length === 0) return;

    const data = results.new_leads_data;
    // Get headers from first object
    const headers = Object.keys(data[0]);
    
    // Create CSV string
    const csvRows = [];
    csvRows.push(headers.join(',')); // Add headers
    
    data.forEach(row => {
      const values = headers.map(header => {
        const val = row[header] !== null && row[header] !== undefined ? String(row[header]) : '';
        // Escape quotes and wrap in quotes if contains comma
        const escaped = val.replace(/"/g, '""');
        return val.includes(',') ? `"${escaped}"` : escaped;
      });
      csvRows.push(values.join(','));
    });
    
    const csvString = csvRows.join('\n');
    const blob = new Blob([csvString], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.setAttribute('hidden', '');
    a.setAttribute('href', url);
    a.setAttribute('download', 'New_Leads_Filtered.csv');
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  // Restrict access to only Special Admin and Super Admin
  if (!isAllowed) {
    return (
      <div className="py-16 text-center bg-white/90 backdrop-blur-md rounded-2xl border border-slate-200/80 shadow-sm p-8 max-w-lg mx-auto my-12">
        <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <h2 className="text-lg font-bold text-slate-800">Access Restricted</h2>
        <p className="text-xs font-medium text-slate-500 max-w-sm mx-auto mt-2 leading-relaxed">
          Leads Compare is only accessible to Super Admins and Special Admins.
        </p>
      </div>
    );
  }

  const renderTable = () => {
    if (!results) return null;
    
    let dataToShow = [];
    let title = "";
    
    if (activeView === 'new_leads') {
      dataToShow = results.new_leads_data || [];
      title = "New Leads";
    } else if (activeView === 'duplicates') {
      dataToShow = results.duplicates_in_sheet_data || [];
      title = "Duplicates Found in Sheet";
    } else if (activeView === 'already_in_db') {
      dataToShow = results.already_in_db_data || [];
      title = "Already in Database";
    }

    if (dataToShow.length === 0) {
      return (
        <div className="text-center text-slate-500 py-6 font-medium bg-slate-50 rounded-xl border border-slate-200 mt-6">
          No records found for {title}.
        </div>
      );
    }

    const headers = Object.keys(dataToShow[0]);

    // Filter by search query
    let filteredData = dataToShow;
    if (searchQuery) {
      const emailHeader = headers.find(h => h.toLowerCase().includes('email'));
      filteredData = dataToShow.filter(row => {
        if (emailHeader && String(row[emailHeader]).toLowerCase().includes(searchQuery.toLowerCase())) {
          return true;
        }
        // Fallback to searching all fields if not in email
        return Object.values(row).some(val => 
          String(val).toLowerCase().includes(searchQuery.toLowerCase())
        );
      });
    }

    return (
      <div className="mt-8 border border-slate-200 rounded-xl overflow-hidden bg-white shadow-sm">
        <div className="bg-slate-50 px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <h3 className="font-bold text-slate-800">{title} <span className="text-sm font-medium text-slate-500 ml-2">({filteredData.length} records)</span></h3>
          
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search email or other fields..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-[#1865F2] focus:ring-1 focus:ring-[#1865F2] transition-colors bg-white"
              />
            </div>
            
            <button
              onClick={() => handleCopyEmails(filteredData)}
              title="Copy visible emails to clipboard"
              className={`flex items-center justify-center gap-2 h-9 px-4 shrink-0 rounded-lg text-xs font-bold transition-all border ${
                isCopied 
                  ? 'bg-emerald-50 text-emerald-600 border-emerald-200' 
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              {isCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {isCopied ? 'Copied!' : 'Copy Emails'}
            </button>
          </div>
        </div>
        <div className="overflow-x-auto max-h-[500px]">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50 sticky top-0 z-10 shadow-sm">
              <tr>
                {headers.map(header => (
                  <th key={header} className="px-5 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200 whitespace-nowrap bg-slate-50">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredData.length > 0 ? (
                filteredData.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50 transition-colors">
                    {headers.map(header => (
                      <td key={header} className="px-5 py-3 text-sm text-slate-600 whitespace-nowrap">
                        {row[header]}
                      </td>
                    ))}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={headers.length} className="px-5 py-8 text-center text-slate-500">
                    No results found for "{searchQuery}"
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 min-h-[calc(100vh-4rem)] p-1 font-sans">
      <div className="w-full">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 mb-4 border-b border-slate-200">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate(urlCampusId ? `/${campusName || 'campus'}/${urlCampusId}/leads` : '/leads')}
              className="w-10 h-10 flex items-center justify-center rounded-xl bg-white border border-slate-200 text-slate-500 hover:text-slate-800 hover:border-slate-300 shadow-sm transition-all"
              title="Back to Parent Leads"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Compare Leads (CSV)</h1>
              <p className="text-xs font-semibold text-slate-500 mt-1">Cross-reference CSV marketing leads against enrolled database records</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <p className="text-slate-600 mb-6 text-sm">
            {urlCampusId 
              ? "Upload your Leads CSV to check against the database for this campus. We will find duplicate emails and extract only the completely new leads."
              : "Select a Campus and upload your Leads CSV to check against the database. We will find duplicate emails and extract only the completely new leads for that specific campus."
            }
          </p>

          <div className="flex flex-col sm:flex-row items-center gap-4 mb-8">
            {!urlCampusId && (
              <select
                value={selectedCampusId}
                onChange={(e) => setSelectedCampusId(e.target.value)}
                className="block w-full sm:w-1/3 py-2 px-3 border border-slate-300 bg-white rounded-lg shadow-sm focus:outline-none focus:ring-[#1865F2] focus:border-[#1865F2] text-sm"
              >
                <option value="">-- Select Campus --</option>
                {campuses.map(campus => (
                  <option key={campus.id} value={campus.id}>
                    {campus.campusName || campus.campus_name}
                  </option>
                ))}
              </select>
            )}

            <div className="flex-1 w-full relative">
              <input
                type="file"
                accept=".csv"
                onChange={handleFileChange}
                className="block w-full text-sm text-slate-500
                  file:mr-4 file:py-2.5 file:px-4
                  file:rounded-lg file:border-0
                  file:text-sm file:font-bold
                  file:bg-[#1865F2]/10 file:text-[#1865F2]
                  hover:file:bg-[#1865F2]/20 cursor-pointer border border-slate-200 rounded-lg p-1.5"
              />
            </div>
            <button
              onClick={handleUpload}
              disabled={!file || !selectedCampusId || loading}
              className="w-full sm:w-auto px-6 py-2.5 bg-[#1865F2] text-white font-bold tracking-wide rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
            >
              {loading ? 'Processing...' : 'Upload and Compare'}
            </button>
          </div>


        {error && (
          <div className="bg-red-50 text-red-600 p-4 rounded-md mb-6">
            {error}
          </div>
        )}

        {results && (
          <div className="mt-8">
            <h2 className="text-xl font-bold mb-4 text-slate-800">Results Summary</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              
              <div className="bg-slate-50 p-5 rounded-xl border border-slate-200">
                <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">Total Rows</p>
                <p className="text-4xl font-extrabold text-slate-800 mt-2">{results.total_processed}</p>
              </div>

              <div 
                onClick={() => setActiveView('duplicates')}
                className={`p-5 rounded-xl border cursor-pointer transition-all ${activeView === 'duplicates' ? 'bg-red-50 border-red-400 ring-2 ring-red-400/20' : 'bg-white border-red-200 hover:bg-red-50/50'}`}
              >
                <p className="text-xs text-red-600 font-bold uppercase tracking-wider">Duplicates in Sheet</p>
                <p className="text-4xl font-extrabold text-red-700 mt-2">{results.duplicates_in_sheet}</p>
                <p className="text-xs font-semibold text-red-500 mt-1">Filtered out</p>
              </div>

              <div 
                onClick={() => setActiveView('already_in_db')}
                className={`p-5 rounded-xl border cursor-pointer transition-all ${activeView === 'already_in_db' ? 'bg-amber-50 border-amber-400 ring-2 ring-amber-400/20' : 'bg-white border-amber-200 hover:bg-amber-50/50'}`}
              >
                <p className="text-xs text-amber-600 font-bold uppercase tracking-wider">Already in DB</p>
                <p className="text-4xl font-extrabold text-amber-700 mt-2">{results.already_in_db}</p>
                <p className="text-xs font-semibold text-amber-500 mt-1">Existing Emails</p>
              </div>

              <div 
                onClick={() => setActiveView('new_leads')}
                className={`p-5 rounded-xl border cursor-pointer transition-all ${activeView === 'new_leads' ? 'bg-emerald-50 border-emerald-400 ring-2 ring-emerald-400/20' : 'bg-white border-emerald-200 hover:bg-emerald-50/50'}`}
              >
                <p className="text-xs text-emerald-600 font-bold uppercase tracking-wider">New Leads Found</p>
                <p className="text-4xl font-extrabold text-emerald-700 mt-2">{results.new_leads_count}</p>
                <p className="text-xs font-semibold text-emerald-500 mt-1">Ready to download</p>
              </div>

            </div>

            {renderTable()}

            {results.new_leads_count > 0 && (
              <div className="flex justify-start border-t border-slate-100 pt-6 mt-6">
                <button
                  onClick={downloadNewLeads}
                  className="px-8 py-3 bg-emerald-600 text-white font-bold rounded-lg shadow-sm hover:bg-emerald-700 transition-colors flex items-center gap-2"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                  Download New Leads CSV
                </button>
              </div>
            )}
            {results.new_leads_count === 0 && (
              <div className="text-center text-slate-500 py-6 font-medium mt-4">
                No new leads found in this sheet. All valid rows were either duplicates or already in your database.
              </div>
            )}
          </div>
        )}
      </div>
      </div>
    </div>
  );
};

export default LeadCompare;
