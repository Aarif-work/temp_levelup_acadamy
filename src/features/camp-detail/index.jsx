import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  BookOpen,
  ChevronDown,
  Search,
} from 'lucide-react';
import { Button } from "@components/ui/Button";
import { Avatar } from "@components/ui/Avatar";
import { SimpleTabs } from "@components/ui/Tabs";
import { Modal } from "@components/ui/Modal";
import { AlertConfirmModal } from "@components/ui/AlertConfirmModal";
import { Input } from "@components/ui/Input";
import { Textarea } from "@components/ui/Textarea";
import { Select } from "@components/ui/Select";
import { useCampDetail } from "@features/camp-detail/hooks/useCampDetail";
import CampOverview from "@features/camp-detail/components/CampOverview";
import CampStudents from "@features/camp-detail/components/CampStudents";
import CampTeachers from "@features/camp-detail/components/CampTeachers";
import CampAttendance from "@features/camp-detail/components/CampAttendance";
import { useDataStore } from "@store/useDataStore";

export default function CampDetail() {
  const {
    cls,
    currentUser,
    isLoading,
    // Teachers
    teachers,
    assignedTeachers,
    selectedTeacherIds,
    setSelectedTeacherIds,
    tempSelectedTeacherIds,
    setTempSelectedTeacherIds,
    isEditingTeacher,
    setIsEditingTeacher,
    showTeacherPopover,
    setShowTeacherPopover,
    teacherSearch,
    setTeacherSearch,
    activeRoleTab,
    setActiveRoleTab,
    eligibleTabs,
    handleSaveTeachers,
    // Students
    students,
    parents,
    classStudents,
    selectedStudentIds,
    setSelectedStudentIds,
    studentSearchQuery,
    setStudentSearchQuery,
    handleEnrollMultipleStudents,
    // Activities
    classActivities,
    // Attendance / Stats
    isActive,
    attendanceRate,
    // Tabs
    activeTab,
    setActiveTab,
    // Modals
    showEditModal,
    setShowEditModal,
    showCampusModal,
    setShowCampusModal,
    showAssignModal,
    setShowAssignModal,
    // Dialog
    dialogState,
    setDialogState,
    // Handlers
    handleDeleteCamp,
    handleEditSubmit,
    handleCreateCampus,
    // Data
    campuses,
    updateCamp,
  } = useCampDetail();

  const { attendance } = useDataStore();

  if (!cls) {
    return (
      <div className="text-center py-20">
        <BookOpen className="w-12 h-12 text-gray-300 mx-auto mb-4" />
        <h3 className="text-lg font-bold text-gray-700 mb-2">Camp not found</h3>
        <Link to="/campus">
          <Button variant="outline" icon={ArrowLeft}>Back to Campus</Button>
        </Link>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4 pb-2 mb-2 min-h-[calc(100vh-80px)] flex flex-col font-sans"
    >
      {/* Back to Camps */}
      <div className="flex items-center justify-between">
        <Link to="/campus">
          <button
            className="w-10 h-10 rounded-full bg-white border border-slate-200/80 text-slate-600 hover:text-[#1865F2] hover:border-[#1865F2]/30 hover:bg-blue-50/20 flex items-center justify-center transition-all duration-200 shadow-2xs"
            title="Back to Campus"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left Column: Camp Info & Teacher Details (Sidebar) */}
        <CampOverview
          cls={cls}
          campuses={campuses}
          isActive={isActive}
          assignedTeachers={assignedTeachers}
          isEditingTeacher={isEditingTeacher}
          setIsEditingTeacher={setIsEditingTeacher}
          tempSelectedTeacherIds={tempSelectedTeacherIds}
          setTempSelectedTeacherIds={setTempSelectedTeacherIds}
          selectedTeacherIds={selectedTeacherIds}
          showTeacherPopover={showTeacherPopover}
          setShowTeacherPopover={setShowTeacherPopover}
          teacherSearch={teacherSearch}
          setTeacherSearch={setTeacherSearch}
          activeRoleTab={activeRoleTab}
          setActiveRoleTab={setActiveRoleTab}
          eligibleTabs={eligibleTabs}
          teachers={teachers}
          handleSaveTeachers={handleSaveTeachers}
          handleDeleteCamp={handleDeleteCamp}
          setShowEditModal={setShowEditModal}
          updateCamp={updateCamp}
        />

        {/* Right Column: Stats & Tabs Content */}
        <div className="lg:col-span-2 space-y-4">
          {/* Stats Row */}
          <CampAttendance
            classStudents={classStudents}
            classActivities={classActivities}
            attendanceRate={attendanceRate}
            isActive={isActive}
          />

          {/* Tab lists */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
            <SimpleTabs
              tabs={[
                { value: 'students', label: `Students (${classStudents.length})` },
                { value: 'reports', label: `Activity Reports (${classActivities.length})` },
              ]}
              activeTab={activeTab}
              onChange={setActiveTab}
              className="mb-4 border-b border-slate-100 pb-2"
            />

            {/* Students Tab */}
            {activeTab === 'students' && (
              <CampStudents
                classStudents={classStudents}
                parents={parents}
                attendance={attendance}
                setShowAssignModal={setShowAssignModal}
              />
            )}

            {/* Reports Tab */}
            {activeTab === 'reports' && (
              <CampTeachers
                cls={cls}
                classActivities={classActivities}
                isLoading={isLoading}
              />
            )}
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      <Modal
        open={showEditModal}
        onClose={() => setShowEditModal(false)}
        title="Edit Camp"
        size="md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const formData = new FormData(e.target);
            handleEditSubmit(formData);
          }}
          className="space-y-4"
        >
          <Input label="Camp Name" name="name" defaultValue={cls.name} required />
          <Textarea label="Description" name="description" defaultValue={cls.description} rows={3} required />
          <div className="relative">
            <span className="block text-[12px] font-semibold text-slate-655 mb-1.5 tracking-tight">
              Teachers <span className="text-slate-400 font-normal">(optional)</span>
            </span>
            <button
              type="button"
              onClick={() => {
                setTempSelectedTeacherIds(selectedTeacherIds);
                setShowTeacherPopover(!showTeacherPopover);
              }}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:border-slate-350 text-left text-sm font-semibold text-slate-700 flex items-center justify-between shadow-[0_1px_2px_rgba(0,0,0,0.04)] cursor-pointer"
            >
              <span className="truncate pr-4">
                {selectedTeacherIds.length > 0
                  ? teachers
                      .filter((t) => selectedTeacherIds.includes(t.id))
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
                    className="w-full pl-7.5 pr-2.5 py-1.5 bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none transition-all text-xs text-slate-750 rounded-xl placeholder-gray-455 h-8 font-semibold"
                  />
                </div>

                <div className="flex gap-1 border-b border-slate-100 pb-1.5 overflow-x-auto scrollbar-none">
                  {eligibleTabs.map((roleKey) => {
                    const label = {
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
                      t.name.toLowerCase().includes(teacherSearch.toLowerCase()) &&
                      (activeRoleTab === 'director' ? ['director', 'group_admin'].includes((t.role || '').toLowerCase()) : (t.role?.toLowerCase() || 'teacher') === activeRoleTab)
                  ).length > 0 ? (
                    teachers
                      .filter(
                        (t) =>
                          t.name.toLowerCase().includes(teacherSearch.toLowerCase()) &&
                          (activeRoleTab === 'director' ? ['director', 'group_admin'].includes((t.role || '').toLowerCase()) : (t.role?.toLowerCase() || 'teacher') === activeRoleTab)
                      )
                      .map((t) => {
                        const isChecked = tempSelectedTeacherIds.includes(t.id);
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
                                  setTempSelectedTeacherIds((prev) =>
                                    isChecked
                                      ? prev.filter((tid) => tid !== t.id)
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

                <div className="flex gap-2 border-t border-slate-100 pt-2.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="flex-1 text-xs h-9 rounded-xl hover:bg-slate-100 font-bold text-slate-550 cursor-pointer"
                    onClick={() => {
                      setTeacherSearch('');
                      setShowTeacherPopover(false);
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="primary"
                    className="flex-1 text-xs h-9 rounded-full font-bold cursor-pointer"
                    onClick={() => {
                      setSelectedTeacherIds(tempSelectedTeacherIds);
                      setTeacherSearch('');
                      setShowTeacherPopover(false);
                    }}
                  >
                    Save
                  </Button>
                </div>
              </div>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Start Time" name="startTime" type="time" defaultValue={cls.startTime} required />
            <Input label="End Time" name="endTime" type="time" defaultValue={cls.endTime} required />
          </div>
          <div className="flex flex-col sm:flex-row sm:items-end gap-2">
            <div className="flex-1">
              <Select
                label="Campus"
                name="campusId"
                options={[
                  { value: '', label: 'Select Campus' },
                  ...(currentUser?.role === 'super_admin'
                    ? campuses
                    : campuses.filter((c) => {
                        const campusIds = currentUser?.campusIds || currentUser?.campus_ids || (currentUser?.campusId || currentUser?.campus_id ? [String(currentUser.campusId || currentUser.campus_id)] : []);
                        return campusIds.includes(String(c.campus_id));
                      })
                  ).map((c) => ({ value: String(c.campus_id), label: `${c.campus_name} (${c.zip_code})` })),
                ]}
                defaultValue={cls.campusId || ''}
                required
              />
            </div>
            {currentUser?.role === 'super_admin' && (
              <Button
                type="button"
                variant="outline"
                className="px-3 shrink-0 h-[42px] mb-0.5"
                onClick={() => setShowCampusModal(true)}
              >
                + New Campus
              </Button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <Input label="Start Date" name="startDate" type="date" defaultValue={cls.startDate} required />
            <Input label="End Date" name="endDate" type="date" defaultValue={cls.endDate} required />
            <Input label="Week Start" name="weekStartDate" type="date" defaultValue={cls.weekStartDate} required />
          </div>
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Button type="button" variant="ghost" className="flex-1" onClick={() => setShowEditModal(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="accent" className="flex-1">
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>

      {/* Create Campus Modal */}
      <Modal
        open={showCampusModal}
        onClose={() => setShowCampusModal(false)}
        title="Create New Campus"
        size="sm"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const formData = new FormData(e.target);
            handleCreateCampus(formData);
          }}
          className="space-y-4"
        >
          <Input
            label="Campus Name"
            name="campusName"
            placeholder="e.g. West Campus"
            required
          />
          <Input
            label="Zip Code"
            name="zipCode"
            placeholder="e.g. 54321"
            required
          />
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Button
              type="button"
              variant="ghost"
              className="flex-1"
              onClick={() => setShowCampusModal(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="accent" className="flex-1">
              Create
            </Button>
          </div>
        </form>
      </Modal>

      {/* Assign Student Modal */}
      <Modal
        open={showAssignModal}
        onClose={() => {
          setShowAssignModal(false);
          setSelectedStudentIds([]);
          setStudentSearchQuery('');
        }}
        title="Assign Students to Camp"
        size="lg"
      >
        <div className="space-y-4">
          <Input
            placeholder="Search students by name..."
            value={studentSearchQuery}
            onChange={(e) => setStudentSearchQuery(e.target.value)}
          />

          <div className="max-h-[400px] overflow-y-auto border border-slate-200 rounded-2xl p-3 bg-slate-50/30">
            {(() => {
              const filteredList = students
                .filter((s) => !classStudents.some((cs) => cs.id === s.id))
                .filter((s) =>
                  (s.name || '').toLowerCase().includes(studentSearchQuery.toLowerCase())
                );

              if (filteredList.length === 0) {
                return (
                  <p className="text-center py-8 text-xs text-slate-400 font-bold">
                    No matching students found
                  </p>
                );
              }

              return (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {filteredList.map((student) => {
                    const parent = parents.find((p) => p.id === student.parentId);
                    const isChecked = selectedStudentIds.includes(student.id);

                    return (
                      <div
                        key={student.id}
                        onClick={() => {
                          setSelectedStudentIds((prev) =>
                            isChecked
                              ? prev.filter((sid) => sid !== student.id)
                              : [...prev, student.id]
                          );
                        }}
                        className={`flex items-center gap-3 p-3 rounded-xl border transition-all cursor-pointer select-none ${
                          isChecked
                            ? 'bg-blue-50/40 border-[#1865F2] shadow-sm'
                            : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          id={`chk-${student.id}`}
                          checked={isChecked}
                          onChange={() => {}} // State toggled by parent onClick
                          className="w-4 h-4 text-[#1865F2] border-slate-300 rounded focus:ring-[#1865F2] pointer-events-none"
                        />
                        <div className="flex-shrink-0">
                          <Avatar name={student.name} size="sm" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-slate-800 leading-tight">
                            {student.name}
                          </p>
                          <p className="text-xs text-slate-450 truncate mt-1">
                            {parent ? `Parent: ${parent.name}` : 'No parent linked'}
                            {parent?.email && ` · ${parent.email}`}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Button
              type="button"
              variant="ghost"
              className="flex-1"
              onClick={() => {
                setShowAssignModal(false);
                setSelectedStudentIds([]);
                setStudentSearchQuery('');
              }}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="accent"
              className="flex-1"
              disabled={selectedStudentIds.length === 0}
              onClick={handleEnrollMultipleStudents}
            >
              Assign Selected ({selectedStudentIds.length})
            </Button>
          </div>
        </div>
      </Modal>

      <AlertConfirmModal
        open={dialogState.open}
        title={dialogState.title}
        message={dialogState.message}
        type={dialogState.type}
        confirmText={dialogState.confirmText}
        cancelText={dialogState.cancelText}
        onConfirm={dialogState.onConfirm}
        onCancel={() => setDialogState((prev) => ({ ...prev, open: false }))}
        isDanger={dialogState.isDanger}
      />
    </motion.div>
  );
}
