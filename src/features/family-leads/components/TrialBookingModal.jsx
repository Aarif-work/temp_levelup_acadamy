import { useState } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { Modal } from '../../../components/ui/Modal';
import { Button } from '../../../components/ui/Button';
import api from '../../../utils/api';

export default function TrialBookingModal({ isOpen, onClose, family, onSuccess, campuses = [] }) {
  const [studentId, setStudentId] = useState(() => {
    return family?.students?.[0]?.student_id || family?.students?.[0]?.id || '';
  });
  const [campusId, setCampusId] = useState(() => {
    return family?.campus_id || campuses?.[0]?.campus_id || campuses?.[0]?.id || '';
  });
  const [programName, setProgramName] = useState('Belt Program');
  const [trialDate, setTrialDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 3);
    return d.toISOString().split('T')[0];
  });
  const [startTime, setStartTime] = useState('16:30');
  const [endTime, setEndTime] = useState('17:30');
  const [bookingNotes, setBookingNotes] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    const sId = studentId || family?.students?.[0]?.student_id || family?.students?.[0]?.id;
    if (!sId) {
      setError('Please select or specify a student for this trial.');
      return;
    }

    setIsLoading(true);
    try {
      const payload = {
        parent_id: family.parent_id || family.id || family.family_id,
        student_id: sId,
        campus_id: campusId || family.campus_id,
        program_name: programName,
        trial_date: trialDate,
        start_time: startTime,
        end_time: endTime,
        booking_notes: bookingNotes
      };

      await api.post('/trials/book', payload);
      onSuccess?.();
      onClose();
    } catch (err) {
      console.error('Failed to book trial:', err);
      setError(err.response?.data?.detail || err.message || 'Failed to book trial class.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      title="Book Complimentary Trial Class"
      subtitle={`Schedule a trial session for the ${family?.parent_name || 'Family'}`}
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-sm flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Student Selection */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Student
            </label>
            <select
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1865F2]"
              required
            >
              {family?.students && family.students.length > 0 ? (
                family.students.map((s) => (
                  <option key={s.student_id || s.id} value={s.student_id || s.id}>
                    {s.name || `${s.first_name || ''} ${s.last_name || ''}`.trim() || 'Student'} {s.grade ? `(${s.grade})` : ''}
                  </option>
                ))
              ) : (
                <option value={family?.student_id || 'primary'}>
                  {family?.student_name || 'Primary Student'}
                </option>
              )}
            </select>
          </div>

          {/* School Site / Campus */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Campus Site
            </label>
            <select
              value={campusId}
              onChange={(e) => setCampusId(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1865F2]"
              required
            >
              {campuses && campuses.length > 0 ? (
                campuses.map((c) => (
                  <option key={c.campus_id || c.id} value={c.campus_id || c.id}>
                    {c.campus_name || c.name}
                  </option>
                ))
              ) : (
                <option value={family?.campus_id || ''}>
                  {family?.campus_name || 'Current Campus'}
                </option>
              )}
            </select>
          </div>
        </div>

        {/* Program Selection */}
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
            Interested Program
          </label>
          <select
            value={programName}
            onChange={(e) => setProgramName(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1865F2]"
          >
            <option value="Belt Program">Belt Program (Core K-12 STEM & Coding)</option>
            <option value="Game Development & Roblox">Game Development & Roblox Coding</option>
            <option value="Python & AI Fundamentals">Python & AI Fundamentals</option>
            <option value="Robotics & Engineering">Robotics & Creative Engineering</option>
            <option value="Summer Camps">Seasonal Camp Experience</option>
          </select>
        </div>

        {/* Date and Time Slots */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Trial Date
            </label>
            <input
              type="date"
              value={trialDate}
              min={new Date().toISOString().split('T')[0]}
              onChange={(e) => setTrialDate(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1865F2]"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Start Time
            </label>
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1865F2]"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              End Time
            </label>
            <input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1865F2]"
              required
            />
          </div>
        </div>

        {/* Booking Notes */}
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
            Booking & Learning Notes
          </label>
          <textarea
            value={bookingNotes}
            onChange={(e) => setBookingNotes(e.target.value)}
            placeholder="Student background, prior exposure, specific parental goals..."
            rows={3}
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1865F2]"
          />
        </div>

        {/* Automation Notice Badge */}
        <div className="p-3 bg-blue-50/70 border border-blue-200/80 rounded-xl flex items-start gap-2.5 text-xs text-blue-900">
          <CheckCircle2 className="w-4 h-4 text-[#1865F2] shrink-0 mt-0.5" />
          <div>
            <strong>Automations triggered upon booking:</strong>
            <p className="text-blue-700 mt-0.5">
              1) 3-Day pre-trial call task is auto-created. 2) 1-Day reminder email is scheduled for the family. 3) Class is synchronized with site Google Calendar.
            </p>
          </div>
        </div>

        <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
          <Button type="button" variant="outline" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button type="submit" variant="accent" disabled={isLoading}>
            {isLoading ? 'Confirming...' : 'Confirm Trial Booking'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
