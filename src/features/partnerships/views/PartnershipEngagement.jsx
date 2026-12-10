import { useParams } from 'react-router-dom';
import PartnershipEngagementSummary from '../../../pages/engagement/PartnershipEngagementSummary';

export default function PartnershipEngagement() {
  const { classId, campusId } = useParams();

  return (
    <div className="space-y-6 pb-4">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">
            {classId ? "Class Engagement" : "Partnership Engagement"}
          </h1>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/60 shadow-[0_1px_3px_rgba(0,0,0,0.03)] p-5">
        <PartnershipEngagementSummary classId={classId} campusId={campusId} />
      </div>
    </div>
  );
}
