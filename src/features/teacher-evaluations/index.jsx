import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Upload,
  RefreshCw,
  Clock,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { AlertConfirmModal } from '../../components/ui/AlertConfirmModal';
import CampusBadge from '../../components/ui/CampusBadge';
import noDataImg from '../../assets/no-data.png';
import { useAuthStore } from '../../store/useAuthStore';
import { ROLES } from '../../types';
import { useEvaluationsList, useDeleteEvaluation } from './hooks/useTeacherEvaluations';
import UploadEvaluationModal from './components/UploadEvaluationModal';
import EvaluationReportView from './components/EvaluationReportView';
import TeacherDetailView from './components/TeacherDetailView';
import TeacherSummaryCards from './components/TeacherSummaryCards';
import RecordingsTable from './components/RecordingsTable';
import AudioRecorderPanel from './components/AudioRecorderPanel';
import { getCoveragePercentage } from './utils/coverage';

const CLASS_TYPE_LABELS = {
  belt_class: 'Belt',
  camp: 'Camp',
  partner_class: 'Partnership',
  general: 'General',
};

const STATUS_BADGES = {
  completed: { label: 'Completed', icon: CheckCircle2, className: 'bg-emerald-100 text-emerald-700' },
  processing: { label: 'Processing', icon: Loader2, className: 'bg-blue-100 text-blue-700', spin: true },
  queued: { label: 'Queued', icon: Clock, className: 'bg-amber-100 text-amber-700' },
  failed: { label: 'Failed', icon: AlertCircle, className: 'bg-red-100 text-red-700' },
};

export default function TeacherEvaluationsPage({ defaultClassType = 'belt_class' }) {
  const {
    campusName,
    campusId: routeCampusId,
    beltId: routeBeltId,
    classId: routeClassId,
    campId: routeCampId,
    id: routeId,
    teacherId: routeTeacherId,
  } = useParams();
  const navigate = useNavigate();

  const activeCampusId = routeCampusId || sessionStorage.getItem('activeCampusId') || '';
  const activeClassId = routeClassId || routeCampId || routeId || '';
  const baseRecordingsPath =
    campusName && routeCampusId
      ? `/${campusName}/${routeCampusId}/session-recordings`
      : '/session-recordings';

  const { user } = useAuthStore();
  const isTeacher = user?.role === ROLES.TEACHER || user?.role === 'teacher';
  const currentTeacherId = user?.id || user?.admin_id || '';
  const isAdmin =
    user?.role === ROLES.SUPER_ADMIN ||
    user?.role === ROLES.ADMIN ||
    user?.role === ROLES.SUB_DIRECTOR ||
    user?.role === ROLES.DIRECTOR ||
    user?.role === ROLES.OWNER ||
    user?.role === 'super_admin' ||
    user?.role === 'admin' ||
    user?.role === 'group_admin';

  const [selectedEvaluationId, setSelectedEvaluationId] = useState(null);
  const [selectedTeacher, setSelectedTeacher] = useState(null);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState(null);
  const [viewMode, setViewMode] = useState('by_teacher');

  const isGlobalView = !activeClassId;

  const { data: evaluations = [], isLoading, isFetching, refetch } = useEvaluationsList({
    campus_id: activeCampusId,
    ...(activeClassId ? { class_id: activeClassId } : {}),
    ...(isTeacher && currentTeacherId ? { teacher_id: currentTeacherId } : {}),
  });

  const deleteMutation = useDeleteEvaluation();

  const teacherSummaries = Object.values(
    evaluations.reduce((acc, item) => {
      const key = item.teacher_id || item.teacher_name || 'unknown';
      if (!acc[key]) {
        acc[key] = {
          teacher_id: item.teacher_id,
          teacher_name: item.teacher_name || 'Unknown Teacher',
          total: 0,
          completed: 0,
          scores: [],
          coverages: [],
          latest_at: item.created_at,
        };
      }
      acc[key].total += 1;
      if (item.status === 'completed') acc[key].completed += 1;
      if (item.overall_score != null) acc[key].scores.push(Number(item.overall_score));
      const cov = getCoveragePercentage(item);
      if (cov != null) acc[key].coverages.push(cov);
      if (item.created_at && (!acc[key].latest_at || new Date(item.created_at) > new Date(acc[key].latest_at))) {
        acc[key].latest_at = item.created_at;
      }
      return acc;
    }, {})
  ).map((t) => ({
    ...t,
    avgScore: t.scores.length ? (t.scores.reduce((a, b) => a + b, 0) / t.scores.length).toFixed(1) : null,
    avgCoverage: t.coverages.length ? Math.round(t.coverages.reduce((a, b) => a + b, 0) / t.coverages.length) : null,
  }));

  const activeTeacher =
    selectedTeacher ||
    (routeTeacherId
      ? teacherSummaries.find(
          (t) => String(t.teacher_id || t.teacher_name) === String(routeTeacherId)
        )
      : null);

  if (selectedEvaluationId && !activeTeacher) {
    return (
      <EvaluationReportView
        evaluationId={selectedEvaluationId}
        onBack={() => setSelectedEvaluationId(null)}
      />
    );
  }

  if (activeTeacher) {
    return (
      <>
        <TeacherDetailView
          teacher={activeTeacher}
          evaluations={evaluations}
          selectedEvaluationId={selectedEvaluationId}
          onSelectEvaluation={setSelectedEvaluationId}
          onDeleteEvaluation={setDeleteTargetId}
          isAdmin={isAdmin}
          onBack={() => {
            setSelectedTeacher(null);
            setSelectedEvaluationId(null);
            if (routeTeacherId) navigate(baseRecordingsPath);
          }}
          onRefresh={() => refetch()}
          isFetching={isFetching}
          statusBadges={STATUS_BADGES}
          classTypeLabels={CLASS_TYPE_LABELS}
        />

        <AlertConfirmModal
          open={Boolean(deleteTargetId)}
          onCancel={() => setDeleteTargetId(null)}
          onConfirm={async () => {
            if (!deleteTargetId) return;
            await deleteMutation.mutateAsync(deleteTargetId);
            setDeleteTargetId(null);
          }}
          title="Delete Session Recording"
          message="Are you sure you want to delete this evaluation? This action cannot be undone."
          confirmText="Delete"
          isDanger
          isLoading={deleteMutation.isPending}
        />
      </>
    );
  }

  const handleConfirmDelete = async () => {
    if (!deleteTargetId) return;
    await deleteMutation.mutateAsync(deleteTargetId);
    setDeleteTargetId(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          {activeCampusId && <CampusBadge campusId={activeCampusId} />}
          <h1 className="text-xl font-bold text-slate-900">Session Recordings</h1>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => refetch()}
            disabled={isFetching}
            icon={RefreshCw}
          >
            {isFetching ? 'Refreshing...' : 'Refresh'}
          </Button>
          <Button onClick={() => setIsUploadOpen(true)} icon={Upload}>
            Upload Recording
          </Button>
        </div>
      </div>

      {!isGlobalView && (
        <AudioRecorderPanel
          campusId={activeCampusId}
          classId={activeClassId}
          classType={defaultClassType}
          beltId={routeBeltId || ''}
          onSent={(res) => {
            if (!isTeacher && res?.evaluation_id) {
              setSelectedEvaluationId(res.evaluation_id);
            }
          }}
        />
      )}

      {isGlobalView && !isTeacher && evaluations.length > 0 && (
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
          <button
            type="button"
            onClick={() => setViewMode('by_teacher')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              viewMode === 'by_teacher' ? 'bg-[#1865F2] text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            By Teacher
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              viewMode === 'list' ? 'bg-[#1865F2] text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All Recordings
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="flex min-h-[240px] items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
        </div>
      ) : evaluations.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <img src={noDataImg} alt="No recordings" className="mb-3 h-40 w-auto object-contain" />
          <p className="text-sm font-semibold text-slate-600">No recordings uploaded yet</p>
        </div>
      ) : isGlobalView && !isTeacher && viewMode === 'by_teacher' ? (
        <TeacherSummaryCards
          teacherSummaries={teacherSummaries}
          onSelectTeacher={(t) => {
            setSelectedTeacher(t);
            const targetId = encodeURIComponent(t.teacher_id || t.teacher_name);
            navigate(`${baseRecordingsPath}/${targetId}`);
          }}
        />
      ) : (
        <RecordingsTable
          evaluations={evaluations}
          isGlobalView={isGlobalView}
          activeCampusId={activeCampusId}
          isTeacher={isTeacher}
          isAdmin={isAdmin}
          statusBadges={STATUS_BADGES}
          classTypeLabels={CLASS_TYPE_LABELS}
          onSelectEvaluation={setSelectedEvaluationId}
          onDeleteEvaluation={setDeleteTargetId}
        />
      )}

      <UploadEvaluationModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        defaultCampusId={activeCampusId}
        defaultClassId={activeClassId}
        defaultClassType={defaultClassType}
        defaultBeltId={routeBeltId || ''}
        onUploaded={(res) => {
          if (!isTeacher && res?.evaluation_id) {
            setSelectedEvaluationId(res.evaluation_id);
          }
        }}
      />

      <AlertConfirmModal
        open={Boolean(deleteTargetId)}
        onCancel={() => setDeleteTargetId(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Session Recording"
        message="Are you sure you want to delete this evaluation? This action cannot be undone."
        confirmText="Delete"
        isDanger
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}
