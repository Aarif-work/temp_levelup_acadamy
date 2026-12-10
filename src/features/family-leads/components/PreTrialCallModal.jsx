import { useState } from 'react';
import { Calendar, User, Clock, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Modal } from '../../../components/ui/Modal';
import { Button } from '../../../components/ui/Button';
import api from '../../../utils/api';

export default function PreTrialCallModal({ isOpen, onClose, trial, onSuccess }) {
  const [studentInterests, setStudentInterests] = useState('');
  const [priorCodingExperience, setPriorCodingExperience] = useState('None');
  const [parentLearningGoals, setParentLearningGoals] = useState('');
  const [preferredClassSchedule, setPreferredClassSchedule] = useState('');
  const [concernsOrExpectations, setConcernsOrExpectations] = useState('');
  const [callNotes, setCallNotes] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  if (!isOpen || !trial) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const payload = {
        student_interests: studentInterests,
        prior_coding_experience: priorCodingExperience,
        parent_learning_goals: parentLearningGoals,
        preferred_class_schedule: preferredClassSchedule,
        concerns_or_expectations: concernsOrExpectations,
        call_notes: callNotes,
        completed: true
      };

      await api.post(`/trials/${trial.trial_id}/pre-trial-call`, payload);
      onSuccess?.();
      onClose();
    } catch (err) {
      console.error('Failed to record pre-trial call:', err);
      setError(err.response?.data?.detail || err.message || 'Failed to record pre-trial call.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="3-Day Pre-Trial Preparation Call" size="lg">
      <form onSubmit={handleSubmit} className="space-y-4 font-sans">
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2 text-xs text-red-600 font-medium">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Trial Info Header */}
        <div className="p-3.5 bg-blue-50/70 border border-blue-200/60 rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-[#1865F2]" />
            <span className="font-bold text-slate-900">
              {trial.student_name || 'Student'} ({trial.parent_name || 'Parent'})
            </span>
            {trial.student_grade && (
              <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-blue-100 text-blue-700">
                Grade {trial.student_grade}
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 text-slate-600 text-xs font-medium">
            <span className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-[#1865F2]" />
              {trial.trial_date}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-[#1865F2]" />
              {trial.start_time} - {trial.end_time}
            </span>
            <span className="font-bold text-[#1865F2]">
              {trial.campus_name || 'Campus'}
            </span>
          </div>
        </div>

        <p className="text-xs text-slate-500 font-medium">
          This call prepares the student for their trial class and aligns their learning goals. Answers will be saved to the trial record and logged as an internal family note.
        </p>

        {/* Question 1: Student Interests */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
            1. What are the student's interests and hobbies?
          </label>
          <input
            type="text"
            value={studentInterests}
            onChange={(e) => setStudentInterests(e.target.value)}
            placeholder="e.g. Roblox, Minecraft, Lego, drawing, math"
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-50 focus:bg-white text-slate-800 placeholder-slate-400 focus:border-[#1865F2]/40 focus:ring-2 focus:ring-[#1865F2]/10 focus:outline-none transition-all"
          />
        </div>

        {/* Question 2: Prior Coding Experience */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
            2. Prior Coding or Robotics Experience
          </label>
          <select
            value={priorCodingExperience}
            onChange={(e) => setPriorCodingExperience(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white font-medium text-slate-700 hover:border-slate-300 focus:border-[#1865F2]/40 focus:ring-2 focus:ring-[#1865F2]/10 focus:outline-none transition-all cursor-pointer"
          >
            <option value="None">None (Complete Beginner)</option>
            <option value="Scratch / Block-based">Scratch / Block-based (Novice)</option>
            <option value="Robotics / Lego">Lego Mindstorms / VEX Robotics</option>
            <option value="Python / Text Coding">Python / JavaScript / Text coding</option>
            <option value="Extensive">Extensive (School or extracurricular classes)</option>
          </select>
        </div>

        {/* Question 3: Parent Learning Goals */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
            3. What are the parent's primary learning goals?
          </label>
          <input
            type="text"
            value={parentLearningGoals}
            onChange={(e) => setParentLearningGoals(e.target.value)}
            placeholder="e.g. Problem solving, game development, screen time into learning"
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-50 focus:bg-white text-slate-800 placeholder-slate-400 focus:border-[#1865F2]/40 focus:ring-2 focus:ring-[#1865F2]/10 focus:outline-none transition-all"
          />
        </div>

        {/* Question 4: Preferred Schedule */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
            4. What regular class schedules work best if enrolled?
          </label>
          <input
            type="text"
            value={preferredClassSchedule}
            onChange={(e) => setPreferredClassSchedule(e.target.value)}
            placeholder="e.g. Tuesdays/Thursdays after 4pm, Saturday mornings"
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-50 focus:bg-white text-slate-800 placeholder-slate-400 focus:border-[#1865F2]/40 focus:ring-2 focus:ring-[#1865F2]/10 focus:outline-none transition-all"
          />
        </div>

        {/* Question 5: Concerns or Expectations */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
            5. Specific concerns, accommodations, or expectations?
          </label>
          <input
            type="text"
            value={concernsOrExpectations}
            onChange={(e) => setConcernsOrExpectations(e.target.value)}
            placeholder="e.g. Needs extra patience with typing, excited for trial"
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-50 focus:bg-white text-slate-800 placeholder-slate-400 focus:border-[#1865F2]/40 focus:ring-2 focus:ring-[#1865F2]/10 focus:outline-none transition-all"
          />
        </div>

        {/* Call Notes */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
            Call Summary & Internal Notes
          </label>
          <textarea
            rows={3}
            value={callNotes}
            onChange={(e) => setCallNotes(e.target.value)}
            placeholder="Spoke with mom/dad, confirmed arrival 10 minutes early. Student is looking forward to the class!"
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-50 focus:bg-white text-slate-800 placeholder-slate-400 focus:border-[#1865F2]/40 focus:ring-2 focus:ring-[#1865F2]/10 focus:outline-none transition-all"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
          <Button type="button" variant="outline" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={isLoading} className="flex items-center gap-2 bg-[#1865F2] hover:bg-[#1557d0] text-white">
            {isLoading ? 'Saving...' : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                Complete Pre-Trial Call
              </>
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
