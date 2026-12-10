import { useState } from 'react';
import { Star, CheckCircle2, AlertCircle, Sparkles, User, Calendar } from 'lucide-react';
import { Modal } from '../../../components/ui/Modal';
import { Button } from '../../../components/ui/Button';
import api from '../../../utils/api';

export default function TrialFeedbackModal({ isOpen, onClose, trial, onSuccess }) {
  const [overallRating, setOverallRating] = useState(5);
  const [trialSummary, setTrialSummary] = useState('');
  const [studentEngagementRating, setStudentEngagementRating] = useState(5);
  const [studentResponse, setStudentResponse] = useState('');
  const [bestClassFit, setBestClassFit] = useState('Junior Belt (Ages 7-9)');
  const [recommendedProgram, setRecommendedProgram] = useState('Belt Program');
  const [suitableSchedule, setSuitableSchedule] = useState('');
  const [instructorObservations, setInstructorObservations] = useState('');
  const [outcome, setOutcome] = useState('Recommend enrollment');
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  if (!isOpen || !trial) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const payload = {
        overall_rating: overallRating,
        trial_summary: trialSummary,
        student_engagement_rating: studentEngagementRating,
        student_response: studentResponse,
        best_class_fit: bestClassFit,
        recommended_program: recommendedProgram,
        suitable_schedule: suitableSchedule,
        instructor_observations: instructorObservations,
        outcome: outcome,
        additional_notes: additionalNotes
      };

      await api.post(`/trials/${trial.trial_id}/feedback`, payload);
      onSuccess?.();
      onClose();
    } catch (err) {
      console.error('Failed to submit trial feedback:', err);
      setError(err.response?.data?.detail || err.message || 'Failed to submit trial feedback.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Post-Trial Evaluation & Feedback" size="xl">
      <form onSubmit={handleSubmit} className="space-y-4 font-sans">
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2 text-xs text-red-600 font-medium">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Trial Context Bar */}
        <div className="p-3 bg-purple-50/70 border border-purple-200/60 rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-purple-600" />
            <span className="font-bold text-slate-900">
              {trial.student_name || 'Student'} ({trial.parent_name || 'Parent'})
            </span>
            {trial.student_grade && (
              <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-purple-100 text-purple-700">
                Grade {trial.student_grade}
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 text-slate-600 font-medium">
            <span className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-purple-500" />
              {trial.trial_date}
            </span>
            <span className="font-bold text-purple-700">
              {trial.campus_name || 'Campus'}
            </span>
          </div>
        </div>

        <div className="p-2.5 bg-blue-50/70 border border-blue-200/60 rounded-xl text-xs text-blue-700 flex items-center gap-2 font-medium">
          <Sparkles className="w-4 h-4 flex-shrink-0 text-[#1865F2]" />
          <span>
            Completing this feedback automatically creates an enrollment email draft tailored with these recommendations.
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* 1. Overall Rating */}
          <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
              1. Overall Trial Rating (1-5)
            </label>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  type="button"
                  key={star}
                  onClick={() => setOverallRating(star)}
                  className={`p-1.5 rounded-lg transition ${
                    overallRating >= star
                      ? 'text-amber-500 bg-amber-50'
                      : 'text-slate-300 hover:text-amber-400'
                  }`}
                >
                  <Star className="w-5 h-5 fill-current" />
                </button>
              ))}
              <span className="ml-2 font-black text-sm text-slate-800">{overallRating} / 5</span>
            </div>
          </div>

          {/* 2. Student Engagement Rating */}
          <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
              2. Student Engagement Rating (1-5)
            </label>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((num) => (
                <button
                  type="button"
                  key={num}
                  onClick={() => setStudentEngagementRating(num)}
                  className={`w-8 h-8 rounded-lg font-bold text-xs transition ${
                    studentEngagementRating === num
                      ? 'bg-[#1865F2] text-white shadow-2xs'
                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {num}
                </button>
              ))}
              <span className="text-xs text-slate-500 font-semibold ml-2">
                {studentEngagementRating >= 4 ? 'Highly Engaged' : studentEngagementRating >= 3 ? 'Average' : 'Low Interest'}
              </span>
            </div>
          </div>
        </div>

        {/* 3. Trial Summary */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
            3. How did the trial go? (Summary)
          </label>
          <textarea
            rows={2}
            value={trialSummary}
            onChange={(e) => setTrialSummary(e.target.value)}
            placeholder="Student had a great time building their first game project, grasped concepts quickly..."
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-50 focus:bg-white text-slate-800 placeholder-slate-400 focus:border-[#1865F2]/40 focus:ring-2 focus:ring-[#1865F2]/10 focus:outline-none transition-all"
          />
        </div>

        {/* 4. Student Response */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
            4. Student response & reaction
          </label>
          <input
            type="text"
            value={studentResponse}
            onChange={(e) => setStudentResponse(e.target.value)}
            placeholder="e.g. Enthusiastic, showed project to parents proudly, excited to come back"
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-50 focus:bg-white text-slate-800 placeholder-slate-400 focus:border-[#1865F2]/40 focus:ring-2 focus:ring-[#1865F2]/10 focus:outline-none transition-all"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* 5. Best Class Fit */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              5. Best Class Fit
            </label>
            <select
              value={bestClassFit}
              onChange={(e) => setBestClassFit(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white font-medium text-slate-700 hover:border-slate-300 focus:border-[#1865F2]/40 focus:ring-2 focus:ring-[#1865F2]/10 focus:outline-none transition-all cursor-pointer"
            >
              <option value="White Belt (Ages 5-6)">White Belt (Ages 5-6 / Little Coders)</option>
              <option value="Junior Belt (Ages 7-9)">Junior Belt (Ages 7-9 / Block & Script)</option>
              <option value="Senior Belt (Ages 10-12)">Senior Belt (Ages 10-12 / Python & Game Dev)</option>
              <option value="Pro Belt (Ages 13+)">Pro Belt (Ages 13+ / Web, AI & Advanced)</option>
              <option value="Robotics & Hardware">Robotics & Hardware Track</option>
            </select>
          </div>

          {/* 6. Recommended Program */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              6. Recommended Program
            </label>
            <select
              value={recommendedProgram}
              onChange={(e) => setRecommendedProgram(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white font-medium text-slate-700 hover:border-slate-300 focus:border-[#1865F2]/40 focus:ring-2 focus:ring-[#1865F2]/10 focus:outline-none transition-all cursor-pointer"
            >
              <option value="Belt Program">Belt Program (Weekly Ongoing)</option>
              <option value="Immersion Camps">Immersion Camps (Seasonal/Holiday)</option>
              <option value="Partnership Afterschool">Partnership Afterschool</option>
              <option value="1-on-1 Tutoring">1-on-1 Personalized Tutoring</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* 7. Suitable Schedule */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              7. Suitable Class Schedule
            </label>
            <input
              type="text"
              value={suitableSchedule}
              onChange={(e) => setSuitableSchedule(e.target.value)}
              placeholder="e.g. Tuesdays 4:30 PM - 6:30 PM"
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-50 focus:bg-white text-slate-800 placeholder-slate-400 focus:border-[#1865F2]/40 focus:ring-2 focus:ring-[#1865F2]/10 focus:outline-none transition-all"
            />
          </div>

          {/* 8. Outcome */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
              8. Trial Recommended Outcome
            </label>
            <select
              value={outcome}
              onChange={(e) => setOutcome(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white font-bold text-purple-700 hover:border-slate-300 focus:border-[#1865F2]/40 focus:ring-2 focus:ring-[#1865F2]/10 focus:outline-none transition-all cursor-pointer"
            >
              <option value="Recommend enrollment">Recommend enrollment</option>
              <option value="Recommend another class">Recommend another class level</option>
              <option value="Arrange another trial">Arrange another trial</option>
              <option value="Follow up with parent">Follow up with parent</option>
              <option value="Family not interested">Family not interested</option>
              <option value="Further evaluation required">Further evaluation required</option>
            </select>
          </div>
        </div>

        {/* Instructor Observations */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
            Instructor Observations & Highlights
          </label>
          <textarea
            rows={2}
            value={instructorObservations}
            onChange={(e) => setInstructorObservations(e.target.value)}
            placeholder="Student showed great logical thinking and collaborated well with peers."
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-50 focus:bg-white text-slate-800 placeholder-slate-400 focus:border-[#1865F2]/40 focus:ring-2 focus:ring-[#1865F2]/10 focus:outline-none transition-all"
          />
        </div>

        {/* Additional Notes */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
            Additional Notes
          </label>
          <input
            type="text"
            value={additionalNotes}
            onChange={(e) => setAdditionalNotes(e.target.value)}
            placeholder="Parent requested Friday afternoon class if Tuesday fills up"
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-50 focus:bg-white text-slate-800 placeholder-slate-400 focus:border-[#1865F2]/40 focus:ring-2 focus:ring-[#1865F2]/10 focus:outline-none transition-all"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
          <Button type="button" variant="outline" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={isLoading} className="flex items-center gap-2 bg-[#1865F2] hover:bg-[#1557d0] text-white">
            {isLoading ? 'Submitting...' : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                Submit Feedback & Prepare Draft
              </>
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
