import React from 'react';
import { useParams, useLocation } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import beltsData from '../../../data/belt-data/belts.json';
import BeltDashboardGrid from '../components/BeltDashboardGrid';
import api from '../../../utils/api';
import ClassCurriculum from '../../campus/ClassCurriculum';
import { useAuthStore } from '../../../store/useAuthStore';

export default function BeltClassDashboard() {
  const { beltId, classId } = useParams();
  const currentUser = useAuthStore.getState().user;
  const isTeacher = currentUser?.role === 'teacher';
  const belt = beltsData.find(b => b.id === beltId) || beltsData[0];

  const [className, setClassName] = React.useState('Loading Class...');
  const location = useLocation();
  const [activeTab, setActiveTab] = React.useState(location.state?.tab || 'dashboard');

  React.useEffect(() => {
    const fetchClassDetails = async () => {
      if (!classId) return;
      try {
        const endpoint = isTeacher ? `/teacher/belt-classes/${classId}` : `/belt-classes/${classId}`;
        const res = await api.get(endpoint);
        if (res.data && res.data.class_name) {
          setClassName(res.data.class_name);
        } else {
          setClassName('Class Dashboard');
        }
      } catch (err) {
        console.error("Failed to fetch class details:", err);
        setClassName('Class Dashboard');
      }
    };
    fetchClassDetails();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classId]);

  return (
    <div className="space-y-6 pb-4">
      <div className="space-y-6">
      <div className="mb-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
           <div>
              <h1 className="text-4xl font-black text-slate-900 tracking-tight mb-2">{className}</h1>
              <p className="text-slate-500 font-bold flex items-center gap-2">
                 <MapPin className="w-4 h-4" />
                 {belt.name}
              </p>
           </div>
           
           <div className="flex bg-white p-1 rounded-xl shadow-sm border border-slate-200">
             <button
               onClick={() => setActiveTab('dashboard')}
               className={`px-6 py-2.5 rounded-lg text-sm font-bold transition-all ${activeTab === 'dashboard' ? 'bg-[#1865F2] text-white shadow-sm' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'}`}
             >
               Dashboard
             </button>
             <button
               onClick={() => setActiveTab('curriculum')}
               className={`px-6 py-2.5 rounded-lg text-sm font-bold transition-all ${activeTab === 'curriculum' ? 'bg-[#1865F2] text-white shadow-sm' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'}`}
             >
               Curriculum
             </button>
           </div>
        </div>
      </div>

      {activeTab === 'dashboard' ? (
        <BeltDashboardGrid context="class" contextId={classId} />
      ) : (
        <ClassCurriculum classId={classId} />
      )}
      </div>
    </div>
  );
}
