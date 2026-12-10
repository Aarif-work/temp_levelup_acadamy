import { motion, AnimatePresence } from 'framer-motion';
import { X, Sparkles, CheckCircle2, Clock } from 'lucide-react';
import { Button } from './Button';

const FEATURE_CONFIGS = {
  Tasks: {
    title: 'Tasks & Workflow',
    subtitle: 'Campus Task Management',
    description: 'We are currently perfecting task assignment, kanban tracking, and automated reminders for campus staff and teachers.',
    highlights: [
      'Team & instructor task assignments',
      'Priority statuses & due-date alerts',
      'Automated email reminders & notifications'
    ],
    badgeColor: 'bg-blue-50 text-[#1865F2] border-blue-200/60',
    iconBg: 'bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-blue-500/25',
    accentGradient: 'from-blue-600/15 via-indigo-500/5 to-transparent'
  },
  'Parent Leads': {
    title: 'Parent Leads CRM',
    subtitle: 'Lead Tracking & Inquiries',
    description: 'Comprehensive parent inquiry pipelines, follow-up scheduling, and call-log workflows are on their way.',
    highlights: [
      'Parent inquiry & lead status pipeline',
      'Contact notes, call logs & reminders',
      'Direct conversion to enrolled students'
    ],
    badgeColor: 'bg-indigo-50 text-indigo-600 border-indigo-200/60',
    iconBg: 'bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-indigo-500/25',
    accentGradient: 'from-indigo-600/15 via-violet-500/5 to-transparent'
  },
  Finance: {
    title: 'Finance & Expenses',
    subtitle: 'Campus Financial Management',
    description: 'Campus expense tracking, receipt uploads, categorization, and management approval workflows will be launching soon.',
    highlights: [
      'Digital receipt upload & expense logging',
      'Budget categorization & status approvals',
      'Real-time campus spending summaries'
    ],
    badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200/60',
    iconBg: 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-emerald-500/25',
    accentGradient: 'from-emerald-600/15 via-teal-500/5 to-transparent'
  }
};

export default function ComingSoonModal({ isOpen, onClose, feature }) {
  if (!isOpen) return null;

  const featureName = feature?.name || 'Feature';
  const config = FEATURE_CONFIGS[featureName] || {
    title: featureName,
    subtitle: 'New Feature',
    description: 'This feature is currently under active development and will be available soon.',
    highlights: [
      'Modern, intuitive user experience',
      'Seamless integration with your campus data',
      'Real-time sync and updates'
    ],
    badgeColor: 'bg-blue-50 text-[#1865F2] border-blue-200/60',
    iconBg: 'bg-gradient-to-br from-[#1865F2] to-blue-600 text-white shadow-blue-500/25',
    accentGradient: 'from-[#1865F2]/15 via-blue-500/5 to-transparent'
  };

  const IconComponent = feature?.icon || Sparkles;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 select-none">
        {/* Backdrop Overlay */}
        <motion.div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        />

        {/* Modal Window */}
        <motion.div
          className="relative w-full max-w-md bg-white/95 backdrop-blur-2xl border border-white/80 shadow-[0_24px_50px_-12px_rgba(24,101,242,0.18)] rounded-3xl overflow-hidden z-10 font-sans"
          initial={{ scale: 0.92, opacity: 0, y: 15 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.92, opacity: 0, y: 15 }}
          transition={{ type: 'spring', damping: 25, stiffness: 350 }}
        >
          {/* Top Decorative Gradient */}
          <div className={`absolute inset-x-0 top-0 h-32 bg-gradient-to-b ${config.accentGradient} pointer-events-none`} />

          {/* Close Button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 hover:bg-slate-100/70 rounded-xl transition-all text-slate-400 hover:text-slate-700 z-10 cursor-pointer"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Modal Content */}
          <div className="relative p-6 pt-8 text-center flex flex-col items-center">
            {/* Pulsing Status Pill */}
            <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-black uppercase tracking-wider mb-4 shadow-xs ${config.badgeColor}`}>
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-current opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-current" />
              </span>
              <span>Coming Soon</span>
            </div>

            {/* Glowing Icon Wrapper */}
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg mb-4 ${config.iconBg}`}>
              <IconComponent className="w-7 h-7 stroke-[2.2]" />
            </div>

            {/* Title & Subtitle */}
            <h3 className="text-xl font-black text-slate-900 tracking-tight">
              {config.title}
            </h3>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mt-0.5">
              {config.subtitle}
            </p>

            {/* Description */}
            <p className="text-[13px] font-medium text-slate-600 leading-relaxed max-w-[340px] mt-3">
              {config.description}
            </p>

            {/* Feature Highlights Card */}
            <div className="w-full mt-5 bg-slate-50/80 rounded-2xl p-3.5 border border-slate-100 text-left">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#1865F2]" />
                What to expect:
              </p>
              <div className="space-y-1.5">
                {config.highlights.map((highlight, idx) => (
                  <div key={idx} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span className="text-xs font-semibold text-slate-700 leading-tight">
                      {highlight}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer Notice */}
            <div className="flex items-center gap-1.5 mt-4 text-[11px] font-semibold text-slate-400">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span>We're preparing this for an upcoming release</span>
            </div>

            {/* Action Button */}
            <div className="w-full mt-5">
              <Button
                type="button"
                onClick={onClose}
                className="w-full py-3 h-11 text-xs font-black text-white rounded-2xl bg-gradient-to-r from-[#1865F2] to-blue-600 hover:from-blue-600 hover:to-blue-700 shadow-md shadow-[#1865F2]/25 transition-all cursor-pointer"
              >
                Got It, Thanks!
              </Button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
