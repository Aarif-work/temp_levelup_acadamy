/* eslint-disable */
import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import {
  School, GraduationCap, Clock, Users, BookOpen,
  CalendarDays, Loader2, MapPin, CheckCircle
} from 'lucide-react';
import { partnershipService } from '../services/partnershipApi';
import { useDataStore } from '../../../store/useDataStore';

export default function PartnershipClassDashboard() {
  const { partnershipId, classId, campusId } = useParams();

  const { partnerships: storeSchools, fetchPartnerships } = useDataStore();

  const [classData, setClassData] = useState(null);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Resolve school from store
  const school = storeSchools.find(s => String(s.id) === String(partnershipId)) || null;

  useEffect(() => {
    if (storeSchools.length === 0) fetchPartnerships(false, campusId);
  }, [campusId]);

  useEffect(() => {
    if (!classId) return;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        // Load class details (from flat class list)
        const classRes = await partnershipService.getClassesOverview({}).catch(() => ({ data: [] }));
        const all = Array.isArray(classRes.data) ? classRes.data : [];
        const found = all.find(c => String(c.class_id || c.id) === String(classId));
        setClassData(found || null);

        // Load enrolled students
        const stuRes = await partnershipService.getEnrollments(classId).catch(() => ({ data: [] }));
        setStudents(Array.isArray(stuRes.data) ? stuRes.data : []);
      } catch (err) {
        console.error('Failed to load class dashboard:', err);
        setError('Failed to load class details.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [classId]);

  const formatTime = (t) => {
    if (!t) return '';
    const [h, m] = String(t).split(':');
    const hour = parseInt(h, 10);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    return `${hour % 12 || 12}:${m} ${ampm}`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-[#1865F2]" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="py-16 text-center text-red-500 font-bold">
        {error}
      </div>
    );
  }

  const className = classData?.class_name || sessionStorage.getItem('activeCampName') || 'Class';
  const schoolName = classData?.school_name || school?.name || 'Unknown School';
  const logoUrl = classData?.logo_url || school?.logo_url || null;

  return (
    <div className="space-y-6 pb-4">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row items-start gap-5">
          {/* School logo */}
          <div className="shrink-0">
            {logoUrl ? (
              <img src={logoUrl} alt={schoolName} className="w-16 h-16 rounded-xl object-cover border border-slate-100" />
            ) : (
              <div className="w-16 h-16 rounded-xl bg-[#1865F2]/10 border border-[#1865F2]/10 flex items-center justify-center">
                <span className="text-[#1865F2] font-black text-xl">
                  {(schoolName || 'S').split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()}
                </span>
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-black uppercase tracking-widest text-[#1865F2] mb-1">
              <MapPin className="inline w-3 h-3 mr-1" />{schoolName}
            </p>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-tight">{className}</h1>
            <div className="flex flex-wrap items-center gap-3 mt-2">
              {classData?.class_day && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-600">
                  <CalendarDays className="w-3.5 h-3.5 text-[#1865F2]" />
                  {classData.class_day}
                </span>
              )}
              {classData?.start_time && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-600">
                  <Clock className="w-3.5 h-3.5 text-[#1865F2]" />
                  {formatTime(classData.start_time)}{classData.end_time ? ` – ${formatTime(classData.end_time)}` : ''}
                </span>
              )}
              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${classData?.is_active !== false ? 'bg-green-50 text-green-700 border border-green-100' : 'bg-slate-100 text-slate-500'}`}>
                <CheckCircle className="w-3 h-3" />
                {classData?.is_active !== false ? 'Active' : 'Inactive'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 flex items-center gap-1">
            <Users className="w-3.5 h-3.5 text-[#1865F2]" /> Students
          </p>
          <p className="text-2xl font-black text-slate-900">{students.length}</p>
          <p className="text-[10px] text-slate-400 font-bold mt-0.5">Enrolled</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 flex items-center gap-1">
            <BookOpen className="w-3.5 h-3.5 text-[#1865F2]" /> Chapter
          </p>
          <p className="text-sm font-black text-slate-900 line-clamp-2">
            {classData?.current_chapter_id ? `Chapter #${classData.current_chapter_id.slice(0, 8)}` : '—'}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 flex items-center gap-1">
            <BookOpen className="w-3.5 h-3.5 text-emerald-500" /> Lesson
          </p>
          <p className="text-sm font-black text-slate-900 line-clamp-2">
            {classData?.current_lesson_id ? `Lesson #${classData.current_lesson_id.slice(0, 8)}` : '—'}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 flex items-center gap-1">
            <School className="w-3.5 h-3.5 text-purple-500" /> School
          </p>
          <p className="text-sm font-black text-slate-900 line-clamp-2">{schoolName}</p>
        </div>
      </div>

      {/* Student roster */}
      {students.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <h2 className="text-sm font-black text-slate-900 mb-4">Enrolled Students ({students.length})</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {students.slice(0, 16).map((s, i) => {
              const name = s.student_name || `${s.first_name || ''} ${s.last_name || ''}`.trim() || 'Student';
              return (
                <div key={s.student_id || s.id || i} className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="w-8 h-8 rounded-full bg-[#1865F2]/10 text-[#1865F2] flex items-center justify-center font-black text-xs shrink-0">
                    {name.charAt(0).toUpperCase()}
                  </div>
                  <p className="text-xs font-bold text-slate-800 truncate">{name}</p>
                </div>
              );
            })}
            {students.length > 16 && (
              <div className="flex items-center justify-center p-2.5 rounded-xl bg-slate-100 text-xs font-black text-slate-500">
                +{students.length - 16} more
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
