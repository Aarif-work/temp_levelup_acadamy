import { useState, useCallback, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, FileAudio, Loader2, AlertCircle, AudioLines } from 'lucide-react';
import { Modal } from '../../../components/ui/Modal';
import { Button } from '../../../components/ui/Button';
import api from '../../../utils/api';
import { useAuthStore } from '../../../store/useAuthStore';
import { useUploadEvaluation } from '../hooks/useTeacherEvaluations';
import SprintLessonSelector from './SprintLessonSelector';

export default function UploadEvaluationModal({
  isOpen,
  onClose,
  onUploaded,
  defaultCampusId = '',
  defaultClassId = '',
  defaultClassType = 'belt_class',
  defaultBeltId = '',
}) {
  const { user } = useAuthStore();
  const activeCampusId = defaultCampusId || sessionStorage.getItem('activeCampusId') || user?.campusId || user?.campus_id || '';
  const teacherId = user?.id || user?.admin_id || '';

  const isTeacher = user?.role === 'teacher';
  const [audioFile, setAudioFile] = useState(null);
  const [sprints, setSprints] = useState([]);
  const [selectedLessons, setSelectedLessons] = useState([]);
  const [error, setError] = useState('');

  const uploadMutation = useUploadEvaluation();

  useEffect(() => {
    if (!isOpen || defaultClassType !== 'belt_class' || !defaultClassId) {
      return;
    }
    let active = true;
    const sprintUrl = isTeacher
      ? `/teacher/belt-classes/${defaultClassId}/sprints`
      : `/belt-classes/${defaultClassId}/sprints`;
    api
      .get(sprintUrl, { skipGlobalErrorLogging: true })
      .then(async (res) => {
        if (!active) return;
        let list = Array.isArray(res.data)
          ? res.data
          : res.data?.sprints || res.data?.data || res.data?.items || [];
        if (list.length === 0 && defaultBeltId) {
          const beltRes = await api
            .get(`/teacher/belts/sprints/list?belt_id=${defaultBeltId}`, { skipGlobalErrorLogging: true })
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
  }, [isOpen, defaultClassType, defaultClassId, defaultBeltId, isTeacher]);

  const onDropAudio = useCallback((acceptedFiles) => {
    if (acceptedFiles.length > 0) {
      setAudioFile(acceptedFiles[0]);
      setError('');
    }
  }, []);

  const audioDropzone = useDropzone({
    onDrop: onDropAudio,
    accept: {
      'audio/*': ['.mp3', '.wav', '.m4a', '.ogg', '.flac', '.aac', '.webm'],
    },
    maxFiles: 1,
  });

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!audioFile) {
      setError('Please select a classroom audio recording.');
      return;
    }
    if (defaultClassType === 'belt_class' && sprints.length > 0 && selectedLessons.length === 0) {
      setError('Please select at least one lesson taught.');
      return;
    }

    setError('');
    const formData = new FormData();
    formData.append('file', audioFile);
    if (teacherId) formData.append('teacher_id', teacherId);
    if (activeCampusId) formData.append('campus_id', activeCampusId);
    if (defaultClassId) formData.append('class_id', defaultClassId);
    if (defaultClassType) formData.append('class_type', defaultClassType);
    if (defaultBeltId) formData.append('belt_id', defaultBeltId);
    if (selectedLessons.length > 0) {
      formData.append('sprint_id', selectedLessons[0].sprintId);
      formData.append('lesson_id', selectedLessons[0].lessonId);
    }

    try {
      const result = await uploadMutation.mutateAsync(formData);
      setAudioFile(null);
      setSelectedLessons([]);
      onUploaded?.(result);
      onClose();
    } catch (err) {
      setError(err?.response?.data?.detail || err?.message || 'Failed to upload recording.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Upload Classroom Recording"
      icon={AudioLines}
      size="md"
      footer={
        <div className="flex items-center justify-end gap-3">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="upload-evaluation-form"
            disabled={uploadMutation.isPending || !audioFile}
            icon={uploadMutation.isPending ? Loader2 : Upload}
          >
            {uploadMutation.isPending ? 'Uploading...' : 'Upload Audio'}
          </Button>
        </div>
      }
    >
      <form id="upload-evaluation-form" onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div
          {...audioDropzone.getRootProps()}
          className={`cursor-pointer rounded-xl border-2 border-dashed p-8 text-center transition-colors ${
            audioDropzone.isDragActive
              ? 'border-[#1865F2] bg-blue-50'
              : audioFile
              ? 'border-emerald-300 bg-emerald-50/50'
              : 'border-slate-300 hover:border-[#1865F2] hover:bg-slate-50'
          }`}
        >
          <input {...audioDropzone.getInputProps()} />
          <FileAudio className="mx-auto mb-3 h-9 w-9 text-[#1865F2]" />
          {audioFile ? (
            <div>
              <p className="text-sm font-semibold text-slate-800">{audioFile.name}</p>
              <p className="mt-1 text-xs text-slate-500">
                {(audioFile.size / (1024 * 1024)).toFixed(2)} MB — Click or drag to replace
              </p>
            </div>
          ) : (
            <div>
              <p className="text-sm font-semibold text-slate-700">
                Drag &amp; drop audio file here, or click to browse
              </p>
              <p className="mt-1 text-xs text-slate-400">
                .mp3, .wav, .m4a, .ogg, .flac, .aac, .webm
              </p>
            </div>
          )}
        </div>

        {defaultClassType === 'belt_class' && (
          <SprintLessonSelector
            sprints={sprints}
            selectedLessonIds={selectedLessons}
            onChange={setSelectedLessons}
            required
          />
        )}
      </form>
    </Modal>
  );
}
