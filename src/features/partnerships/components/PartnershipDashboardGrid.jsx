import { Send, AlertCircle } from 'lucide-react';
import partnershipsData from '../../../data/partnership-data/partnerships.json';

const unsentDummy = [
  { id: 'r1', title: 'Science - Solar System', partnership: 'Green Partnership', date: '06-30-2026', teacher: 'Emily Chen' },
  { id: 'r2', title: 'Intro to Scratch Animation', partnership: 'White Partnership', date: '06-25-2026', teacher: 'David Miller' },
  { id: 'r5', title: 'Game Design - Movement', partnership: 'Blue Partnership', date: '06-20-2026', teacher: 'Sarah Taylor' },
  { id: 'r7', title: 'Web Dev - HTML Structure', partnership: 'Yellow Partnership', date: '06-15-2026', teacher: 'Megan Kelly' },
  { id: 'r9', title: 'Cybersecurity - Passwords', partnership: 'Orange Partnership', date: '06-10-2026', teacher: 'Daniel White' },
];

const missingDummy = [
  { id: 'm1', partnership: 'White Partnership', campus: 'Frisco Campus', date: '2026-06-24', teacher: 'Alice Smith' },
  { id: 'm2', partnership: 'Yellow Partnership', campus: 'Plano Campus', date: '2026-06-23', teacher: 'Robert Brown' },
  { id: 'm3', partnership: 'Orange Partnership', campus: 'Dallas Campus', date: '2026-06-22', teacher: 'Emily Davis' },
  { id: 'm4', partnership: 'Blue Partnership', campus: 'Austin Campus', date: '2026-06-20', teacher: 'James Anderson' },
];

const accessLogsDummy = [
  { id: 'a1', parent: 'Jane Smith', student: 'Alex Smith', report: 'Science - Solar System', time: '10:42 AM', date: '06-30-2026' },
  { id: 'a2', parent: 'Mark Johnson', student: 'Sarah Johnson', report: 'Intro to Scratch', time: '09:15 AM', date: '06-29-2026' },
  { id: 'a3', parent: 'Lisa Wong', student: 'David Wong', report: 'Robotics - Base', time: '07:55 PM', date: '06-28-2026' },
  { id: 'a4', parent: 'Carlos Rivera', student: 'Mia Rivera', report: 'Python Loops', time: '04:30 PM', date: '06-27-2026' },
  { id: 'a5', parent: 'Susan Park', student: 'Ethan Park', report: 'Game Design', time: '11:10 AM', date: '06-26-2026' },
];

const bouncedDummy = [
  { id: 'b1', email: 'jsmith@gmail.com', parent: 'Jane Smith', report: 'Science - Solar System', reason: 'Mailbox full', date: '06-30-2026' },
  { id: 'b2', email: 'mark.j@outlook.com', parent: 'Mark Johnson', report: 'HTML Structure', reason: 'Invalid address', date: '06-28-2026' },
  { id: 'b3', email: 'lw_family@yahoo.com', parent: 'Lisa Wong', report: 'Python Loops', reason: 'Spam filter', date: '06-26-2026' },
];

const BoxHeader = ({ dot, label, badge }) => (
  <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100">
    <h3 className="text-xs font-black text-slate-700 uppercase tracking-widest flex items-center gap-2">
      <span className={`w-2 h-2 rounded-full ${dot}`} />
      {label}
    </h3>
    {badge && <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md">{badge}</span>}
  </div>
);

const EmptyState = ({ icon: Icon, title, desc, color = 'emerald' }) => (
  <div className="flex-1 flex flex-col items-center justify-center gap-2 py-8">
    <div className={`w-10 h-10 rounded-xl bg-${color}-50 border border-${color}-100 flex items-center justify-center`}>
      <Icon className={`w-5 h-5 text-${color}-500`} />
    </div>
    <p className="text-xs font-black text-slate-700">{title}</p>
    <p className="text-[10px] text-slate-400 text-center max-w-[180px]">{desc}</p>
  </div>
);

export default function PartnershipDashboardGrid({ context, contextId }) {
  const currentPartnership = context === 'partnership' ? partnershipsData.find(b => b.id === contextId) : null;
  const partnershipName = currentPartnership ? currentPartnership.name : "Partnership";

  // Override the mock data partnership names so they make sense for the current partnership
  const displayUnsent = unsentDummy.map(item => ({ ...item, partnership: partnershipName }));
  const displayMissing = missingDummy.map(item => ({ ...item, partnership: partnershipName }));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 font-sans">

      {/* ── Unsent Reports ── */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="max-h-[300px] overflow-y-auto">
          {displayUnsent.length === 0 ? (
            <EmptyState icon={Send} title="All Reports Sent" desc="All your recent reports have been sent to parents." />
          ) : (
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/50">
                  <th className="py-2.5 px-5 text-[9px] font-black text-slate-400 uppercase tracking-widest">Report</th>
                  <th className="py-2.5 px-5 text-[9px] font-black text-slate-400 uppercase tracking-widest">Partnership</th>
                  <th className="py-2.5 px-5 text-[9px] font-black text-slate-400 uppercase tracking-widest text-right">Date</th>
                </tr>
              </thead>
              <tbody>
                {displayUnsent.map((item) => (
                  <tr key={item.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/50 transition-colors">
                    <td className="py-3 px-5">
                      <p className="text-xs font-black text-slate-800">{item.title}</p>
                      <p className="text-[10px] font-semibold text-slate-400">{item.teacher}</p>
                    </td>
                    <td className="py-3 px-5">
                      <span className="text-[10px] font-bold text-rose-500 bg-rose-50 px-2 py-1 rounded-md">{item.partnership}</span>
                    </td>
                    <td className="py-3 px-5 text-right">
                      <span className="text-[10px] font-bold text-slate-500">{item.date}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}</div>
      </div>

      {/* ── Missing Reports ── */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <BoxHeader dot="bg-amber-500" label={`Missing Reports (${displayMissing.length})`} badge="All Missing" />
        
        <div className="max-h-[300px] overflow-y-auto">
          {displayMissing.length === 0 ? (
            <EmptyState icon={AlertCircle} title="No Missing Reports" desc="Great job! All classes have filed their reports." color="amber" />
          ) : (
          <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/50">
                  <th className="py-2.5 px-5 text-[9px] font-black text-slate-400 uppercase tracking-widest">Partnership</th>
                  <th className="py-2.5 px-5 text-[9px] font-black text-slate-400 uppercase tracking-widest">Campus</th>
                  <th className="py-2.5 px-5 text-[9px] font-black text-slate-400 uppercase tracking-widest text-right">Since</th>
                </tr>
              </thead>
              <tbody>
                {displayMissing.map(item => (
                  <tr key={item.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/50 transition-colors">
                    <td className="py-3 px-5">
                      <p className="text-xs font-black text-slate-800">{item.partnership}</p>
                      <p className="text-[10px] font-semibold text-slate-400">{item.teacher}</p>
                    </td>
                    <td className="py-3 px-5">
                      <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-1 rounded-md">{item.campus}</span>
                    </td>
                    <td className="py-3 px-5 text-right">
                      <span className="text-[10px] font-bold text-slate-500">{item.date}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
          </table>
          )}
        </div>
      </div>

      {/* ── Parent Access Logs ── */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <BoxHeader dot="bg-emerald-500" label={`Parent Access Logs (${accessLogsDummy.length})`} badge="Live" />
        <div className="overflow-y-auto max-h-[280px]">
          <table className="w-full text-left">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="px-5 py-2.5 text-[9px] font-black uppercase tracking-widest text-slate-400">Parent</th>
                <th className="px-3 py-2.5 text-[9px] font-black uppercase tracking-widest text-slate-400">Report</th>
                <th className="px-3 py-2.5 text-[9px] font-black uppercase tracking-widest text-slate-400">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {accessLogsDummy.map(a => (
                <tr key={a.id} className="hover:bg-emerald-50/30 transition-colors">
                  <td className="px-5 py-3">
                    <p className="text-xs font-bold text-slate-800">{a.parent}</p>
                    <p className="text-[9px] text-slate-400 font-medium">Child: {a.student}</p>
                  </td>
                  <td className="px-3 py-3">
                    <p className="text-[10px] font-bold text-slate-600 truncate max-w-[140px]">{a.report}</p>
                    <p className="text-[9px] text-slate-400">{a.date}</p>
                  </td>
                  <td className="px-3 py-3">
                    <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-md whitespace-nowrap">{a.time}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Bounced Emails ── */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <BoxHeader dot="bg-rose-500 animate-pulse" label={`Bounced Email Failures (${bouncedDummy.length})`} badge="Review" />
        <div className="overflow-y-auto max-h-[280px]">
          <table className="w-full text-left">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="px-5 py-2.5 text-[9px] font-black uppercase tracking-widest text-slate-400">Parent / Email</th>
                <th className="px-3 py-2.5 text-[9px] font-black uppercase tracking-widest text-slate-400">Report</th>
                <th className="px-3 py-2.5 text-[9px] font-black uppercase tracking-widest text-slate-400">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {bouncedDummy.map(b => (
                <tr key={b.id} className="hover:bg-rose-50/30 transition-colors cursor-pointer">
                  <td className="px-5 py-3">
                    <p className="text-xs font-bold text-slate-800">{b.parent}</p>
                    <p className="text-[9px] text-slate-400 font-mono">{b.email}</p>
                  </td>
                  <td className="px-3 py-3 text-[10px] font-bold text-slate-600 truncate max-w-[120px]">{b.report}</td>
                  <td className="px-3 py-3">
                    <span className="text-[9px] font-black text-rose-600 bg-rose-50 border border-rose-100 px-2 py-0.5 rounded-md whitespace-nowrap">{b.reason}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
