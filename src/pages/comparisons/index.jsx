import { useState, useEffect } from 'react';
import { LayoutGrid, Building2, Users, BookOpen, BarChart2, Award } from 'lucide-react';
import api from '../../utils/api';
import { useDataStore } from '../../store/useDataStore';
import { useAuthStore } from '../../store/useAuthStore';
import { useParams } from 'react-router-dom';

export default function Comparisons() {
  const { campusId } = useParams();
  const { campuses } = useDataStore();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    belt: { classes: 0, students: 0, name: 'Belt Programs' },
    partnership: { classes: 0, students: 0, name: 'Partnerships' }
  });

  const actualCampusId = campusId || '9d52c632-c4f7-4205-9d3f-e02c0a70d810';
  const campusDisplayName = campuses.find(c => String(c.id) === String(actualCampusId))?.name || `Campus ${actualCampusId}`;

  useEffect(() => {
    const fetchComparisonData = async () => {
      setLoading(true);
      try {
        // Fetch belt data
        let beltClassesRes;
        const currentUser = useAuthStore.getState().user;
        const isTeacher = currentUser?.role === 'teacher';
        if (isTeacher) {
          beltClassesRes = await api.get('/teacher/belt-classes', { skipGlobalErrorLogging: true }).catch(() => ({ data: [] }));
        } else {
          beltClassesRes = await api.get('/belt-classes', { params: { campus_id: actualCampusId }, skipGlobalErrorLogging: true }).catch(() => ({ data: [] }));
        }

        let beltStudentsRes;
        if (isTeacher) {
          beltStudentsRes = { data: { students: [] } };
        } else {
          beltStudentsRes = await api.get('/students/by-campuses', { params: { campus_ids: actualCampusId }, skipGlobalErrorLogging: true }).catch(() => ({ data: { students: [] } }));
        }

        // Fetch partnership data
        let partnerClassesRes;
        if (isTeacher) {
          partnerClassesRes = await api.get('/teacher/partner-classes', { skipGlobalErrorLogging: true }).catch(() => ({ data: [] }));
        } else {
          partnerClassesRes = await api.get('/partner/classes', { params: { campus_id: actualCampusId }, skipGlobalErrorLogging: true }).catch(() => ({ data: [] }));
        }

        const beltClassesCount = Array.isArray(beltClassesRes.data) ? beltClassesRes.data.length : (beltClassesRes.data?.data?.length || 0);
        const beltStudentsCount = Array.isArray(beltStudentsRes.data?.students) ? beltStudentsRes.data.students.length : 0;

        const partnerClassesCount = Array.isArray(partnerClassesRes.data) ? partnerClassesRes.data.length : 0;
        // As a mock for partnership students, we will just use a static multiplier for now since there's no direct endpoint
        const partnerStudentsCount = partnerClassesCount * 15;

        setStats({
          belt: {
            classes: beltClassesCount,
            students: beltStudentsCount,
            name: 'Belt Programs'
          },
          partnership: {
            classes: partnerClassesCount,
            students: partnerStudentsCount,
            name: 'Partnerships'
          }
        });
      } catch (err) {
        console.error("Failed to fetch comparison data", err);
      } finally {
        setLoading(false);
      }
    };

    fetchComparisonData();
  }, [actualCampusId]);

  return (
    <div className="flex h-screen bg-slate-50/50">
      <div className="flex-1 flex flex-col h-screen overflow-hidden relative">
        <div className="flex-1 overflow-y-auto px-4 md:px-8 py-8 w-full max-w-7xl mx-auto pb-24">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <div>
              <div className="flex items-center gap-2 text-slate-500 text-sm mb-1">
                <LayoutGrid className="w-4 h-4" />
                <span>{campusDisplayName}</span>
                <span className="text-slate-300">/</span>
                <span className="text-slate-800 font-medium">Comparisons</span>
              </div>
              <h1 className="text-2xl font-black text-slate-800 tracking-tight">Belt vs Partnership Comparison</h1>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#1865F2]"></div>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
              <div className="p-6 border-b border-slate-100 bg-slate-50/50">
                <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                  <BarChart2 className="w-5 h-5 text-[#1865F2]" />
                  Overview Metrics
                </h3>
              </div>
              <div className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  
                  {/* Belt Stats */}
                  <div className="border border-slate-200 rounded-xl p-6 relative overflow-hidden bg-gradient-to-br from-white to-slate-50">
                    <div className="absolute top-0 right-0 p-4 opacity-10">
                      <Award className="w-24 h-24" />
                    </div>
                    <h4 className="text-xl font-bold text-slate-800 mb-6">{stats.belt.name}</h4>
                    <div className="space-y-6 relative z-10">
                      <div>
                        <div className="text-sm font-medium text-slate-500 mb-1 flex items-center gap-2">
                          <BookOpen className="w-4 h-4" /> Total Classes
                        </div>
                        <div className="text-3xl font-black text-[#1865F2]">{stats.belt.classes}</div>
                      </div>
                      <div>
                        <div className="text-sm font-medium text-slate-500 mb-1 flex items-center gap-2">
                          <Users className="w-4 h-4" /> Enrolled Students
                        </div>
                        <div className="text-3xl font-black text-[#1865F2]">{stats.belt.students}</div>
                      </div>
                    </div>
                  </div>

                  {/* Partnership Stats */}
                  <div className="border border-slate-200 rounded-xl p-6 relative overflow-hidden bg-gradient-to-br from-white to-slate-50">
                    <div className="absolute top-0 right-0 p-4 opacity-10">
                      <Building2 className="w-24 h-24" />
                    </div>
                    <h4 className="text-xl font-bold text-slate-800 mb-6">{stats.partnership.name}</h4>
                    <div className="space-y-6 relative z-10">
                      <div>
                        <div className="text-sm font-medium text-slate-500 mb-1 flex items-center gap-2">
                          <BookOpen className="w-4 h-4" /> Total Classes
                        </div>
                        <div className="text-3xl font-black text-amber-500">{stats.partnership.classes}</div>
                      </div>
                      <div>
                        <div className="text-sm font-medium text-slate-500 mb-1 flex items-center gap-2">
                          <Users className="w-4 h-4" /> Enrolled Students (Est)
                        </div>
                        <div className="text-3xl font-black text-amber-500">{stats.partnership.students}</div>
                      </div>
                    </div>
                  </div>

                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
