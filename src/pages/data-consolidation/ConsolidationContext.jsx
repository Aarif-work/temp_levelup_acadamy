import { createContext, useContext, useState, useMemo, useEffect } from 'react';

const ConsolidationContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
export const useConsolidation = () => {
  const context = useContext(ConsolidationContext);
  if (!context) {
    throw new Error('useConsolidation must be used within a ConsolidationProvider');
  }
  return context;
};

export const ConsolidationProvider = ({ children }) => {
  // Wizard Navigation State
  const [currentStep, setCurrentStep] = useState(1);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingMessage, setProcessingMessage] = useState("");

  // Step 1: Uploaded Files State
  const [files, setFiles] = useState([]);
  const [parsedRecords, setParsedRecords] = useState([]);
  const [mappings, setMappings] = useState(() => {
    try {
      const saved = localStorage.getItem('consolidationMappings');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // Persist mappings whenever they change
  useEffect(() => {
    localStorage.setItem('consolidationMappings', JSON.stringify(mappings));
  }, [mappings]);

  const [masterDataset, setMasterDataset] = useState([]);
  const [stats, setStats] = useState(null); // Array of { id, file, name, size, status, sheets: [] }
  const [globalStats, setGlobalStats] = useState({
    totalRows: 0,
    validRows: 0,
    errorRows: 0,
    warningRows: 0,
    duplicateRows: 0,
    mergedRows: 0,
    conflictRows: 0,
  });

  // Step 3: Mapping State
  const [mappingConfig, setMappingConfig] = useState({}); // { rawHeader: "master_field" }
  
  // Final Consolidated State (from Backend)
  const [conflicts, setConflicts] = useState([]);
  const [duplicates, setDuplicates] = useState([]);
  const [errors, setErrors] = useState([]);

  // Shared Simulation States
  const [selectedCamp, setSelectedCamp] = useState('');
  const [selectedSource, setSelectedSource] = useState('all');
  const [dryRunResult, setDryRunResult] = useState(null);
  const [syncOptions, setSyncOptions] = useState({
    inserts: true,
    updates: true,
    enrollments: true
  });

  // Navigation Helpers
  const nextStep = () => setCurrentStep(prev => Math.min(prev + 1, 8));
  const prevStep = () => setCurrentStep(prev => Math.max(prev - 1, 1));
  const goToStep = (step) => setCurrentStep(step);

  const contextValue = useMemo(() => ({
    currentStep,
    nextStep,
    prevStep,
    goToStep,
    isProcessing,
    setIsProcessing,
    processingMessage,
    setProcessingMessage,
    files,
    setFiles,
    mappingConfig,
    setMappingConfig,
    globalStats,
    setGlobalStats,
    conflicts,
    setConflicts,
    duplicates,
    setDuplicates,
    errors,
    setErrors
  }), [
    currentStep, isProcessing, processingMessage, files, mappingConfig, 
    globalStats, conflicts, duplicates, errors
  ]);

  return (
    <ConsolidationContext.Provider
      value={{
        ...contextValue,
        parsedRecords, setParsedRecords,
        mappings, setMappings,
        masterDataset, setMasterDataset,
        stats, setStats,
        selectedCamp, setSelectedCamp,
        selectedSource, setSelectedSource,
        dryRunResult, setDryRunResult,
        syncOptions, setSyncOptions
      }}
    >
      {children}
    </ConsolidationContext.Provider>
  );
};
