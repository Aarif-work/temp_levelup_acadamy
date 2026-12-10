import { useParams } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import beltsData from '../../../data/belt-data/belts.json';
import BeltDashboardGrid from '../components/BeltDashboardGrid';

export default function BeltAnalytics() {
  const { campusId, beltId } = useParams();
  const belt = beltsData.find(b => b.id === beltId) || beltsData[0];

  return (
    <div className="space-y-6 pb-4">
      <div className="mb-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
           <div>
              <h1 className="text-4xl font-black text-slate-900 tracking-tight mb-2">{belt.name} Analytics</h1>
              <p className="text-slate-500 font-bold flex items-center gap-2">
                 <MapPin className="w-4 h-4" />
                 Campus {campusId} <span className="text-slate-300 mx-2">•</span> Core Focus: {belt.focus}
              </p>
           </div>
        </div>
      </div>

      <BeltDashboardGrid context="belt" contextId={beltId} />
    </div>
  );
}
