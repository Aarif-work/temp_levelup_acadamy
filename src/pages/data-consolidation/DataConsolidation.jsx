import { ConsolidationProvider, useConsolidation } from './ConsolidationContext';
import { Loader2, ChevronRight, Check } from 'lucide-react';

import Step1_ImportDashboard from './components/Step1_ImportDashboard';
import Step2_WorkbookPreview from './components/Step2_WorkbookPreview';
import Step3_HeaderMapping from './components/Step3_HeaderMapping';
import Step4_ImportPreview from './components/Step4_ImportPreview';
import Step5_ValidationResults from './components/Step5_ValidationResults';
import Step6_SetupParameters from './components/Step6_SetupParameters';
import Step7_SimulationSummary from './components/Step7_SimulationSummary';
import Step8_DatabaseSync from './components/Step8_DatabaseSync';

const STEPS = [
  { id: 1, title: 'Upload Files', component: Step1_ImportDashboard },
  { id: 2, title: 'Preview Sheets', component: Step2_WorkbookPreview },
  { id: 3, title: 'Map Headers', component: Step3_HeaderMapping },
  { id: 4, title: 'Preview Import', component: Step4_ImportPreview },
  { id: 5, title: 'Validation', component: Step5_ValidationResults },
  { id: 6, title: 'Setup Parameters', component: Step6_SetupParameters },
  { id: 7, title: 'Simulation Summary', component: Step7_SimulationSummary },
  { id: 8, title: 'Database Sync', component: Step8_DatabaseSync },
];

const WizardLayout = () => {
  const { currentStep, isProcessing, processingMessage, goToStep } = useConsolidation();
  
  const ActiveComponent = STEPS.find(s => s.id === currentStep)?.component || Step1_ImportDashboard;

  return (
    <div className="h-full w-full bg-[#f8fafc] flex flex-col rounded-3xl border border-slate-150/80 shadow-3xs overflow-hidden font-sans">
      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0">
        {/* Header */}
        <header className="h-20 bg-white border-b border-slate-100 flex items-center justify-between px-8 shadow-[0_1px_4px_rgba(0,0,0,0.015)] z-20 shrink-0">
          <div className="flex items-center space-x-5">
            <div>
              <h1 className="text-base font-black text-slate-800 flex items-center gap-1.5">
                Data Consolidation Engine
              </h1>
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wide mt-0.5">
                Step {currentStep} of {STEPS.length}: {STEPS[currentStep-1].title}
              </p>
            </div>
          </div>
          
          {/* Visual Step Tracker */}
          <div className="hidden lg:flex items-center space-x-2 max-w-3xl overflow-x-auto py-2">
            {STEPS.map((step) => {
              const isActive = step.id === currentStep;
              const isPassed = step.id < currentStep;
              
              return (
                <div key={step.id} className="flex items-center space-x-2">
                  <button
                    disabled={!isPassed && !isActive}
                    onClick={() => goToStep(step.id)}
                    className={`transition-all duration-300 ${
                      isActive 
                        ? 'flex items-center space-x-1.5 px-3 py-1.5 rounded-full bg-[#1865F2] text-white shadow-[0_4px_12px_rgba(24,101,242,0.2)] text-[10px] font-black' 
                        : isPassed 
                        ? 'w-7 h-7 rounded-full bg-emerald-50 border border-emerald-200/60 text-emerald-600 hover:bg-emerald-100/70 flex items-center justify-center shadow-3xs cursor-pointer' 
                        : 'w-7 h-7 rounded-full bg-slate-50 border border-slate-150/70 text-slate-400 flex items-center justify-center text-[10px] font-bold cursor-not-allowed'
                    }`}
                    title={step.title}
                  >
                    {isActive ? (
                      <>
                        <span className="w-4 h-4 rounded-full flex items-center justify-center bg-white/20 text-[9px] font-black">
                          {step.id}
                        </span>
                        <span className="whitespace-nowrap font-black">{step.title}</span>
                      </>
                    ) : isPassed ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <span>{step.id}</span>
                    )}
                  </button>
                  {step.id < STEPS.length && (
                    <ChevronRight className="w-3 h-3 text-slate-350" />
                  )}
                </div>
              );
            })}
          </div>

          {/* Fallback Progress Bar for Mobile/Tablet */}
          <div className="w-36 lg:hidden flex flex-col justify-center">
            <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div 
                className="h-full bg-[#1865F2] rounded-full transition-all duration-500 ease-out"
                style={{ width: `${(currentStep / 11) * 100}%` }}
              />
            </div>
            <span className="text-[9px] font-extrabold text-slate-400 text-right mt-1">{(currentStep/11*100).toFixed(0)}% Done</span>
          </div>
        </header>

        {/* Dynamic Step Content */}
        <main className="flex-1 overflow-y-auto relative bg-[#f8fafc]/50 p-2 md:p-3">
          {isProcessing ? (
            <div className="absolute inset-0 bg-white/70 backdrop-blur-md z-50 flex items-center justify-center flex-col animate-in fade-in duration-300">
              <div className="p-6 rounded-3xl bg-white border border-slate-150/50 shadow-2xl flex flex-col items-center max-w-sm text-center">
                <div className="w-16 h-16 bg-[#1865F2]/5 rounded-2xl flex items-center justify-center mb-4 relative">
                  <Loader2 className="w-8 h-8 text-[#1865F2] animate-spin" />
                </div>
                <h2 className="text-lg font-black text-slate-800 mb-1">{processingMessage || "Processing..."}</h2>
                <p className="text-xs font-bold text-slate-400">Please keep this browser window open. We are assembling datasets.</p>
              </div>
            </div>
          ) : null}
          <div className="w-full min-h-full flex flex-col justify-start">
            <ActiveComponent />
          </div>
        </main>
      </div>
    </div>
  );
};

export default function DataConsolidation() {
  return (
    <ConsolidationProvider>
      <WizardLayout />
    </ConsolidationProvider>
  );
}
