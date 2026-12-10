import { useState, useEffect, useRef } from 'react';
import { Mic, Pause, Play, Square, Trash2, Send, RotateCcw, Loader2, AlertCircle } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import api from '../../../utils/api';
import { useAuthStore } from '../../../store/useAuthStore';
import { useUploadEvaluation } from '../hooks/useTeacherEvaluations';
import SprintLessonSelector from './SprintLessonSelector';
import {
  saveRecordingDraft,
  getRecordingDraft,
  deleteRecordingDraft,
} from '../utils/recordingStorage';

function formatTime(seconds) {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function speakCue(text) {
  try {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.02;
    utterance.pitch = 1.05;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore speech synthesis errors
  }
}

export default function AudioRecorderPanel({ campusId = '', classId = '', classType = 'belt_class', beltId = '', onSent }) {
  const { user } = useAuthStore();
  const isTeacher = user?.role === 'teacher';
  const teacherId = user?.id || user?.admin_id || '';
  const draftKey = `recording_${teacherId}_${classId || 'global'}`;

  const [status, setStatus] = useState('idle'); // 'idle' | 'recording' | 'paused' | 'review'
  const [elapsed, setElapsed] = useState(0);
  const [audioBlob, setAudioBlob] = useState(null);
  const [audioUrl, setAudioUrl] = useState('');
  const [savedAt, setSavedAt] = useState(null);
  const [sprints, setSprints] = useState([]);
  const [selectedLessons, setSelectedLessons] = useState([]);
  const [error, setError] = useState('');

  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const elapsedRef = useRef(0);

  const uploadMutation = useUploadEvaluation();

  useEffect(() => {
    if (classType !== 'belt_class' || !classId) return;
    let active = true;
    const sprintUrl = isTeacher
      ? `/teacher/belt-classes/${classId}/sprints`
      : `/belt-classes/${classId}/sprints`;
    api
      .get(sprintUrl, { skipGlobalErrorLogging: true })
      .then(async (res) => {
        if (!active) return;
        let list = Array.isArray(res.data)
          ? res.data
          : res.data?.sprints || res.data?.data || res.data?.items || [];
        if (list.length === 0 && beltId) {
          const beltRes = await api
            .get(`/teacher/belts/sprints/list?belt_id=${beltId}`, { skipGlobalErrorLogging: true })
            .catch(() => null);
          if (beltRes?.data) {
            list = Array.isArray(beltRes.data)
              ? beltRes.data
              : beltRes.data?.sprints || beltRes.data?.data || beltRes.data?.items || [];
          }
        }
        if (active) setSprints(list);
      })
      .catch(() => {
        if (active) setSprints([]);
      });
    return () => {
      active = false;
    };
  }, [classType, classId, beltId, isTeacher]);

  useEffect(() => {
    let mounted = true;
    getRecordingDraft(draftKey)
      .then((draft) => {
        if (!mounted || !draft?.blob) return;
        const url = URL.createObjectURL(draft.blob);
        setAudioBlob(draft.blob);
        setAudioUrl(url);
        setElapsed(draft.duration || 0);
        elapsedRef.current = draft.duration || 0;
        setSavedAt(draft.updatedAt || Date.now());
        setStatus('review');
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [draftKey]);

  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (status === 'recording' || status === 'paused') {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [status]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  const startTimer = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      elapsedRef.current += 1;
      setElapsed(elapsedRef.current);
    }, 1000);
  };

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const handleStart = async (existingBlob = null, existingDuration = 0) => {
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = existingBlob ? [existingBlob] : [];
      elapsedRef.current = existingDuration;
      setElapsed(existingDuration);

      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunksRef.current.push(e.data);
          const partialBlob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
          saveRecordingDraft(draftKey, { blob: partialBlob, duration: elapsedRef.current }).catch(() => {});
        }
      };

      recorder.onstop = () => {
        stopTimer();
        stream.getTracks().forEach((t) => t.stop());
        const finalBlob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        const url = URL.createObjectURL(finalBlob);
        setAudioBlob(finalBlob);
        setAudioUrl(url);
        setSavedAt(Date.now());
        setStatus('review');
        saveRecordingDraft(draftKey, { blob: finalBlob, duration: elapsedRef.current }).catch(() => {});
      };

      recorder.start(3000);
      setStatus('recording');
      startTimer();
      speakCue('Recording started.');
    } catch (err) {
      setError(err?.message || 'Microphone access denied or unavailable.');
    }
  };

  const handlePause = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.pause();
      stopTimer();
      setStatus('paused');
      speakCue('Recording paused.');
    }
  };

  const handleResume = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'paused') {
      mediaRecorderRef.current.resume();
      startTimer();
      setStatus('recording');
      speakCue('Recording resumed.');
    }
  };

  const handleFinish = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      speakCue('Recording saved.');
    }
  };

  const handleDiscard = async () => {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioBlob(null);
    setAudioUrl('');
    setElapsed(0);
    elapsedRef.current = 0;
    setSavedAt(null);
    setStatus('idle');
    await deleteRecordingDraft(draftKey).catch(() => {});
  };

  const handleReRecord = async () => {
    await handleDiscard();
    await handleStart();
  };

  const handleContinueFromReview = async () => {
    const prevBlob = audioBlob;
    const prevDuration = elapsedRef.current;
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl('');
    await handleStart(prevBlob, prevDuration);
  };

  const handleSubmit = async () => {
    if (!audioBlob) return;
    if (classType === 'belt_class' && sprints.length > 0 && selectedLessons.length === 0) {
      setError('Please select at least one lesson taught.');
      return;
    }
    setError('');
    const file = new File([audioBlob], `class_recording_${Date.now()}.webm`, {
      type: audioBlob.type || 'audio/webm',
    });
    const formData = new FormData();
    formData.append('file', file);
    if (teacherId) formData.append('teacher_id', teacherId);
    if (campusId) formData.append('campus_id', campusId);
    if (classId) formData.append('class_id', classId);
    if (classType) formData.append('class_type', classType);
    if (selectedLessons.length > 0) {
      formData.append('sprint_id', selectedLessons[0].sprintId);
      formData.append('lesson_id', selectedLessons[0].lessonId);
    }

    try {
      speakCue('Sending for evaluation.');
      const res = await uploadMutation.mutateAsync(formData);
      await handleDiscard();
      onSent?.(res);
    } catch (err) {
      setError(err?.response?.data?.detail || err?.message || 'Failed to submit recording.');
    }
  };

  if (status === 'recording' || status === 'paused') {
    return (
      <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-8 sm:p-10 text-center shadow-sm">
        <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
          Classroom Recording
        </p>

        <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-slate-100 px-3.5 py-1 text-xs font-bold">
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              status === 'recording' ? 'bg-red-500 animate-pulse' : 'bg-amber-500'
            }`}
          />
          <span className={status === 'recording' ? 'text-red-600' : 'text-amber-600'}>
            {status === 'recording' ? 'REC' : 'PAUSED'}
          </span>
        </div>

        <p className="mt-4 font-mono text-4xl font-bold tracking-tight text-slate-900">
          {formatTime(elapsed)}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          {status === 'recording' ? 'Recording in progress' : 'Recording paused'}
        </p>

        <div className="mt-6 flex items-center justify-center gap-3">
          {status === 'recording' ? (
            <Button variant="outline" onClick={handlePause} icon={Pause}>
              Pause
            </Button>
          ) : (
            <Button variant="outline" onClick={handleResume} icon={Play}>
              Resume
            </Button>
          )}
          <Button onClick={handleFinish} icon={Square}>
            Finish
          </Button>
        </div>

        <div className="mt-6 border-t border-slate-100 pt-4 text-xs text-slate-400">
          <p className="font-medium text-slate-500">Recording is saved automatically</p>
          <p className="mt-0.5">You can return to this recording anytime.</p>
        </div>
      </div>
    );
  }

  if (status === 'review') {
    return (
      <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-5">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
            Review Class Recording
          </p>
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {audioUrl && (
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
            <audio controls src={audioUrl} className="w-full" />
          </div>
        )}

        {classType === 'belt_class' && (
          <SprintLessonSelector
            sprints={sprints}
            selectedLessonIds={selectedLessons}
            onChange={setSelectedLessons}
            required
          />
        )}

        <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-100 bg-slate-50/60 p-4 text-xs sm:grid-cols-3">
          <div>
            <p className="text-slate-400">Date</p>
            <p className="mt-0.5 font-semibold text-slate-800">
              {savedAt ? new Date(savedAt).toLocaleDateString() : 'Today'}
            </p>
          </div>
          <div>
            <p className="text-slate-400">Duration</p>
            <p className="mt-0.5 font-mono font-semibold text-slate-800">{formatTime(elapsed)}</p>
          </div>
          <div>
            <p className="text-slate-400">Status</p>
            <p className="mt-0.5 font-semibold text-amber-600">Saved · Not submitted</p>
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleContinueFromReview}
              disabled={uploadMutation.isPending}
              className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50/70 px-3.5 py-2 text-xs font-semibold text-[#1865F2] transition-colors hover:bg-blue-100/70 disabled:opacity-50"
            >
              <Mic className="h-3.5 w-3.5" />
              Continue Recording
            </button>
            <button
              type="button"
              onClick={handleReRecord}
              disabled={uploadMutation.isPending}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Re-record
            </button>
            <button
              type="button"
              onClick={handleDiscard}
              disabled={uploadMutation.isPending}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50/70 px-3.5 py-2 text-xs font-semibold text-red-600 transition-colors hover:bg-red-100/70 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          </div>

          <Button
            onClick={handleSubmit}
            disabled={uploadMutation.isPending}
            icon={uploadMutation.isPending ? Loader2 : Send}
          >
            {uploadMutation.isPending ? 'Submitting...' : 'Submit for AI Evaluation'}
          </Button>
        </div>

        <p className="text-center text-xs text-slate-400">
          You can leave this page. Your saved recording will remain available in your recordings.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#1865F2]">
            <Mic className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">Record Class Audio</h2>
            <p className="text-xs text-slate-500">Record, pause, review, and submit when ready</p>
          </div>
        </div>

        <Button onClick={handleStart} icon={Mic}>
          Start Recording
        </Button>
      </div>

      {error && (
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
