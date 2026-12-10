import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FileText, ChevronRight, Download } from 'lucide-react';
import { Button } from "@components/ui/Button";
import { getLocalDateString } from "@shared/utils/date";
import { downloadReportPdf } from "@shared/utils/pdfDownload";

export default function CampTeachers({
  cls,
  classActivities,
  isLoading,
}) {
  const navigate = useNavigate();

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center pb-2 border-b border-slate-100">
        <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">
          Camp Activities Logs
        </h4>
        <div className="flex items-center gap-2">
          <Button
            onClick={() =>
              window.open(
                `/teacher/weekly-report/${cls.id}`, '_blank'
              )
            }
            variant="outline"
            size="sm"
            className="h-8 text-[11px] font-extrabold flex items-center gap-1 border-violet-200 text-violet-650 hover:bg-violet-50"
          >
            View Weekly Report
          </Button>
          <Button
            onClick={() => downloadReportPdf({ type: "weekly", campId: cls.id })}
            variant="outline"
            size="sm"
            icon={Download}
            className="h-8 text-[11px] font-extrabold flex items-center gap-1 border-blue-200 text-[#1865F2] hover:bg-blue-50"
            title="Download Weekly Report PDF"
          >
            PDF
          </Button>
          <Button
            onClick={() =>
              navigate(
                `/teacher/camp-report/${encodeURIComponent(cls.name)}/${getLocalDateString()}/Dailyreport-create?campId=${cls.id}&editMode=true`
              )
            }
            variant="primary"
            size="sm"
            className="h-8 text-[11px] font-extrabold flex items-center gap-1"
          >
            + Create Report
          </Button>
        </div>
      </div>
      {isLoading ? (
        <div className="space-y-2 animate-pulse pt-2">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-14 bg-slate-100/70 rounded-xl w-full"
            />
          ))}
        </div>
      ) : classActivities.length === 0 ? (
        <div className="text-center py-10">
          <FileText className="w-8 h-8 text-slate-200 mx-auto mb-2" />
          <p className="text-xs font-bold text-slate-400">
            No published reports yet
          </p>
          <p className="text-xs text-slate-350 mt-0.5 mb-4">
            Activity reports for this camp will show here.
          </p>
          <Button
            onClick={() =>
              navigate(
                `/teacher/camp-report/${encodeURIComponent(cls.name)}/${getLocalDateString()}/Dailyreport-create?campId=${cls.id}&editMode=true`
              )
            }
            variant="primary"
            size="sm"
            className="text-xs font-extrabold"
          >
            Create First Report
          </Button>
        </div>
      ) : (
        <div className="space-y-2">
          {classActivities.map((activity, i) => (
            <motion.div
              key={activity.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.02 }}
            >
              <div
                className="flex items-center gap-3 bg-white border border-slate-100 hover:border-violet-100 rounded-xl px-3.5 py-2.5 hover:bg-violet-50/10 transition-all group cursor-pointer"
                onClick={() =>
                  window.open(
                    `/teacher/camp-report/preview/camp/${activity.date}?campId=${cls.id}&preview=true`,
                    '_blank'
                  )
                }
              >
                <div className="w-8 h-8 bg-violet-50 border border-violet-100 rounded-xl flex items-center justify-center shrink-0">
                  <FileText className="w-3.5 h-3.5 text-violet-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-slate-855 group-hover:text-violet-650 transition-colors truncate">
                    {activity.title}
                  </p>
                  <p className="text-xs text-slate-450">
                    {activity.date}
                  </p>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-slate-355 group-hover:text-violet-400 transition-colors shrink-0" />
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
