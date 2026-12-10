import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Users, ChevronRight } from 'lucide-react';
import { Button } from "@components/ui/Button";
import { Avatar } from "@components/ui/Avatar";

export default function CampStudents({
  classStudents,
  parents,
  attendance,
  setShowAssignModal,
}) {
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center pb-2 border-b border-slate-100">
        <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">
          Enrolled Students
        </h4>
        <Button
          onClick={() => setShowAssignModal(true)}
          variant="primary"
          size="sm"
          className="h-8 text-[11px] font-extrabold flex items-center gap-1"
        >
          + Assign Student
        </Button>
      </div>
      {classStudents.length === 0 ? (
        <div className="text-center py-10">
          <Users className="w-8 h-8 text-slate-200 mx-auto mb-2" />
          <p className="text-xs font-bold text-slate-400">
            No students enrolled
          </p>
          <p className="text-xs text-slate-350 mt-0.5 mb-4">
            Assign students to this camp to see them here.
          </p>
          <Button
            onClick={() => setShowAssignModal(true)}
            variant="primary"
            size="sm"
            className="text-xs font-extrabold"
          >
            Assign First Student
          </Button>
        </div>
      ) : (
        <div className="space-y-2">
          {classStudents.map((student, i) => {
            const parent = parents.find((p) => p.id === student.parentId);
            const studentAttendance = attendance.filter(
              (a) => a.studentId === student.id
            );
            const presentDays = studentAttendance.filter(
              (a) => a.status === 'present'
            ).length;
            const rate =
              studentAttendance.length > 0
                ? Math.round(
                    (presentDays / studentAttendance.length) * 100
                  )
                : null;

            return (
              <motion.div
                key={student.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.02 }}
              >
                <Link to={`/students/${student.id}`}>
                  <div className="flex items-center gap-3 bg-white border border-slate-100 hover:border-blue-100 rounded-xl px-3.5 py-2.5 hover:bg-blue-50/10 transition-all group cursor-pointer">
                    <Avatar name={student.name} size="sm" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-slate-850 group-hover:text-[#1865F2] transition-colors truncate">
                        {student.name}
                      </p>
                      <p className="text-xs text-slate-450 truncate">
                        {parent
                          ? `Parent: ${parent.name}`
                          : 'No parent linked'}
                        {parent?.email && ` · ${parent.email}`}
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      {rate !== null && (
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            rate >= 80
                              ? 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                              : rate >= 60
                              ? 'bg-amber-50 text-amber-600 border border-amber-100'
                              : 'bg-red-50 text-red-500 border border-red-100'
                          }`}
                        >
                          {rate}% att.
                        </span>
                      )}
                      <ChevronRight className="w-3.5 h-3.5 text-slate-355 group-hover:text-blue-400 transition-colors" />
                    </div>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
