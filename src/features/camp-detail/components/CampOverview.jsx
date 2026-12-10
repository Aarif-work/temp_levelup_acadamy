import { Link } from 'react-router-dom';
import {
  Clock,
  MapPin,
  Calendar,
  Edit,
  Trash2,
  User,
  ChevronRight,
  ChevronDown,
  Search,
  Mail,
  Phone,
} from 'lucide-react';
import { Button } from "@components/ui/Button";
import { formatDateRange } from "../../../utils/date";

export default function CampOverview({
  cls,
  campuses,
  isActive,
  assignedTeachers,
  isEditingTeacher,
  setIsEditingTeacher,
  tempSelectedTeacherIds,
  setTempSelectedTeacherIds,
  selectedTeacherIds,
  showTeacherPopover,
  setShowTeacherPopover,
  teacherSearch,
  setTeacherSearch,
  activeRoleTab,
  setActiveRoleTab,
  eligibleTabs,
  teachers,
  handleSaveTeachers,
  handleDeleteCamp,
  setShowEditModal,
}) {
  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-5">
        {/* Header / Meta */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-black tracking-wide ${
                isActive
                  ? 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                  : 'bg-slate-100 text-slate-500 border border-slate-200'
              }`}
            >
              {isActive ? 'Active' : 'Ended'}
            </span>

            {/* Actions */}
            <div className="flex items-center gap-1">
              <button
                onClick={() => setShowEditModal(true)}
                className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-50 rounded-lg transition-colors border border-transparent hover:border-slate-200"
                title="Edit Camp"
              >
                <Edit className="w-4 h-4" />
              </button>
              <button
                onClick={handleDeleteCamp}
                className="p-1.5 text-red-500 hover:text-red-750 hover:bg-red-50 rounded-lg transition-colors border border-transparent hover:border-red-150"
                title="Delete Camp"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
          <h1 className="text-xl font-black text-slate-800 leading-tight">
            {cls.name}
          </h1>
          {cls.description && (
            <p className="text-slate-550 text-sm mt-1.5 leading-relaxed">
              {cls.description}
            </p>
          )}
        </div>

        <hr className="border-slate-100" />

        {/* Metadata list */}
        <div className="space-y-3">
          {cls.startTime && (
            <div className="flex items-center gap-3 text-slate-650 text-sm">
              <div className="w-8 h-8 bg-slate-50 border border-slate-150 rounded-xl flex items-center justify-center shrink-0">
                <Clock className="w-4 h-4 text-slate-400" />
              </div>
              <div>
                <p className="text-[11px] font-bold text-slate-455 uppercase tracking-wider">
                  Schedule
                </p>
                <p className="font-bold text-slate-700 mt-0.5">
                  {cls.startTime} – {cls.endTime}
                </p>
              </div>
            </div>
          )}
          <div className="flex items-center gap-3 text-slate-650 text-sm">
            <div className="w-8 h-8 bg-slate-50 border border-slate-150 rounded-xl flex items-center justify-center shrink-0">
              <MapPin className="w-4 h-4 text-slate-400" />
            </div>
            <div>
              <p className="text-[11px] font-bold text-slate-455 uppercase tracking-wider">
                Campus
              </p>
              <p className="font-bold text-slate-700 mt-0.5">
                {(() => {
                  const campus = campuses.find(
                    (c) =>
                      String(c.campus_id) === String(cls.campusId)
                  );
                  return campus
                    ? `${campus.campus_name} (${campus.zip_code})`
                    : 'No Campus';
                })()}
              </p>
            </div>
          </div>
          {cls.startDate && (
            <div className="flex items-center gap-3 text-slate-655 text-sm">
              <div className="w-8 h-8 bg-slate-50 border border-slate-150 rounded-xl flex items-center justify-center shrink-0">
                <Calendar className="w-4 h-4 text-slate-400" />
              </div>
              <div>
                <p className="text-[11px] font-bold text-slate-455 uppercase tracking-wider">
                  Term Dates
                </p>
                <p className="font-bold text-slate-700 mt-0.5">
                  {formatDateRange(
                    cls.startDate || cls.weekStartDate,
                    cls.endDate
                  )}
                </p>
              </div>
            </div>
          )}
        </div>

        <hr className="border-slate-100" />

        {/* Teacher Details */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">
              Assigned Teachers
            </h3>
            {!isEditingTeacher && (
              <button
                onClick={() => {
                  setTempSelectedTeacherIds(selectedTeacherIds);
                  setIsEditingTeacher(true);
                }}
                className="text-xs font-bold text-[#1865F2] hover:underline cursor-pointer"
              >
                Change
              </button>
            )}
          </div>

          {isEditingTeacher ? (
            <div className="space-y-3 relative">
              <button
                type="button"
                onClick={() => setShowTeacherPopover(!showTeacherPopover)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:border-slate-350 text-left text-sm font-semibold text-slate-700 flex items-center justify-between shadow-[0_1px_2px_rgba(0,0,0,0.04)] cursor-pointer"
              >
                <span className="truncate pr-4">
                  {tempSelectedTeacherIds.length > 0
                    ? teachers
                        .filter((t) =>
                          tempSelectedTeacherIds.includes(t.id)
                        )
                        .map((t) => t.name)
                        .join(', ')
                    : 'Select Teachers'}
                </span>
                <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
              </button>

              {showTeacherPopover && (
                <div className="absolute z-50 mt-1.5 w-full bg-white rounded-2xl shadow-xl border border-slate-250/70 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
                    <span className="text-xs font-black text-slate-800 uppercase tracking-wider">
                      Assign Teachers
                    </span>
                    <span className="text-[10px] font-bold text-[#1865F2] bg-blue-50/80 px-2 py-0.5 rounded-full">
                      {tempSelectedTeacherIds.length} Selected
                    </span>
                  </div>

                  <div className="relative">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search teachers..."
                      value={teacherSearch}
                      onChange={(e) => setTeacherSearch(e.target.value)}
                      className="w-full pl-7.5 pr-2.5 py-1.5 bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none transition-all text-xs text-slate-750 rounded-xl placeholder-gray-450 h-8 font-semibold"
                    />
                  </div>

                  <div className="flex gap-1 border-b border-slate-100 pb-1.5 overflow-x-auto scrollbar-none">
                    {eligibleTabs.map((roleKey) => {
                      const label =
                        {
                          teacher: 'Teachers',
                          director: 'Directors',
                          group_admin: 'Directors',
                          sub_director: 'Sub Directors',
                          admin: 'Sub Directors',
                          special_admin: 'Special Admins',
                          super_admin: 'Super Admins',
                        }[roleKey] || roleKey;
                      const isTabActive = activeRoleTab === roleKey;
                      return (
                        <button
                          key={roleKey}
                          type="button"
                          onClick={() => setActiveRoleTab(roleKey)}
                          className={`px-2.5 py-1 text-[10px] font-bold rounded-lg transition-all shrink-0 cursor-pointer ${
                            isTabActive
                              ? 'bg-[#1865F2] text-white'
                              : 'bg-slate-50 hover:bg-slate-100 text-slate-650'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="max-h-[140px] overflow-y-auto space-y-1 pr-1">
                    {teachers.filter(
                      (t) =>
                        t.name
                          .toLowerCase()
                          .includes(teacherSearch.toLowerCase()) &&
                        (activeRoleTab === 'director' ? ['director', 'group_admin'].includes((t.role || '').toLowerCase()) : (t.role?.toLowerCase() || 'teacher') === activeRoleTab)
                    ).length > 0 ? (
                      teachers
                        .filter(
                          (t) =>
                            t.name
                              .toLowerCase()
                              .includes(
                                teacherSearch.toLowerCase()
                              ) &&
                            (activeRoleTab === 'director' ? ['director', 'group_admin'].includes((t.role || '').toLowerCase()) : (t.role?.toLowerCase() || 'teacher') === activeRoleTab)
                        )
                        .map((t) => {
                          const isChecked =
                            tempSelectedTeacherIds.includes(t.id);
                          return (
                            <label
                              key={t.id}
                              className="flex items-center justify-between gap-2 px-2 py-1.5 hover:bg-slate-50 rounded-lg cursor-pointer text-xs font-semibold text-slate-755"
                            >
                              <div className="flex items-center gap-2">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => {
                                    setTempSelectedTeacherIds(
                                      (prev) =>
                                        isChecked
                                          ? prev.filter(
                                              (tid) =>
                                                tid !== t.id
                                            )
                                          : [...prev, t.id]
                                    );
                                  }}
                                  className="w-4 h-4 text-[#1865F2] border-slate-350 rounded focus:ring-[#1865F2]"
                                />
                                <span>{t.name}</span>
                              </div>
                              <span className="text-[9px] font-extrabold text-slate-400 bg-slate-100/70 px-1.5 py-0.5 rounded uppercase tracking-wide">
                                {t.role || 'teacher'}
                              </span>
                            </label>
                          );
                        })
                    ) : (
                      <p className="text-center py-4 text-[10px] text-slate-400 font-semibold italic">
                        No users found in this category
                      </p>
                    )}
                  </div>
                </div>
              )}

              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  className="flex-1 text-xs hover:bg-slate-100 rounded-xl cursor-pointer"
                  onClick={() => {
                    setIsEditingTeacher(false);
                    setShowTeacherPopover(false);
                    setTeacherSearch('');
                  }}
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  variant="accent"
                  className="flex-1 text-xs rounded-xl cursor-pointer"
                  onClick={handleSaveTeachers}
                >
                  Save
                </Button>
              </div>
            </div>
          ) : assignedTeachers.length > 0 ? (
            <div className="space-y-3">
              {assignedTeachers.map((t) => (
                <div
                  key={t.id}
                  className="space-y-2 pb-2.5 border-b border-slate-100 last:border-b-0 last:pb-0"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-indigo-50 border border-indigo-150 flex items-center justify-center shrink-0">
                      <User className="w-4 h-4 text-indigo-500" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-800 leading-tight">
                        {t.name}
                      </p>
                      <Link to="/teachers">
                        <button className="text-xs font-bold text-[#1865F2] hover:underline flex items-center gap-0.5 mt-0.5">
                          View Profile{' '}
                          <ChevronRight className="w-3 h-3" />
                        </button>
                      </Link>
                    </div>
                  </div>
                  {t.email && (
                    <div className="flex items-center gap-2 text-xs text-slate-500 pl-0.5">
                      <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{t.email}</span>
                    </div>
                  )}
                  {t.phone && (
                    <div className="flex items-center gap-2 text-xs text-slate-500 pl-0.5">
                      <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{t.phone}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center justify-between p-3 bg-slate-50 border border-slate-150/60 rounded-2xl">
              <p className="text-xs text-slate-400 italic">
                No teachers assigned
              </p>
              <Button
                size="sm"
                variant="ghost"
                className="text-xs text-[#1865F2] hover:text-[#1865F2] hover:bg-[#1865F2]/5 rounded-lg px-2 h-7 font-bold cursor-pointer"
                onClick={() => {
                  setTempSelectedTeacherIds([]);
                  setIsEditingTeacher(true);
                }}
              >
                Assign
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
