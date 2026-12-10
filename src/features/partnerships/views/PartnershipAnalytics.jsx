import { useParams } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import partnershipsData from '../../../data/partnership-data/partnerships.json';
import PartnershipDashboardGrid from '../components/PartnershipDashboardGrid';

export default function PartnershipAnalytics() {
  const { campusId, partnershipId } = useParams();
  const partnership = partnershipsData.find(b => b.id === partnershipId) || partnershipsData[0];

  return (
    <div className="space-y-6 pb-4">
      <div className="mb-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
           <div>
              <h1 className="text-4xl font-black text-slate-900 tracking-tight mb-2">{partnership.name} Analytics</h1>
              <p className="text-slate-500 font-bold flex items-center gap-2">
                 <MapPin className="w-4 h-4" />
                 Campus {campusId} <span className="text-slate-300 mx-2">•</span> Core Focus: {partnership.focus}
              </p>
           </div>
        </div>
      </div>

      <PartnershipDashboardGrid context="partnership" contextId={partnershipId} />
    </div>
  );
}
