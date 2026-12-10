/**
 * ScheduleGridSkeleton
 * High-fidelity shimmering skeleton loading animation matching the exact
 * layout of the Weekly Schedule Grid, instructor rows, time slots, and sidebar.
 */
export default function ScheduleGridSkeleton({ isRightPanelOpen = false }) {
  const SKELETON_ROWS = Array.from({ length: 9 }, (_, i) => i + 1);
  const SKELETON_DAYS = [
    { day: 'Thu', date: 'OCT 22' },
    { day: 'Fri', date: 'OCT 23' },
    { day: 'Sat', date: 'OCT 24' }
  ];
  const SKELETON_SLOTS = ['2 PM', '4 PM', '6 PM'];

  return (
    <div className="space-y-3 animate-fadeIn">
      {/* 1. Top Controls Bar Skeleton (Week Selector & Quick Filters) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-3 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {/* Week picker skeleton */}
          <div className="h-9 w-48 bg-slate-100 rounded-xl animate-pulse" />
          <div className="h-9 w-24 bg-slate-100 rounded-xl animate-pulse" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-8 w-20 bg-slate-100 rounded-xl animate-pulse" />
          <div className="h-8 w-24 bg-slate-100 rounded-xl animate-pulse" />
          <div className="h-8 w-8 bg-slate-100 rounded-xl animate-pulse" />
        </div>
      </div>

      {/* 2. Main Scheduling Workspace Skeleton */}
      <div className="flex flex-col lg:flex-row gap-3 items-start">
        {/* Main Grid Card Skeleton */}
        <div className="flex-1 min-w-0 w-full bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden flex flex-col min-h-[620px]">
          {/* Scrollable Table View */}
          <div className="overflow-x-auto min-h-[580px] custom-scrollbar">
            <table className="w-full border-collapse text-left min-w-[960px]">
              {/* Table Header Row 1: Instructor Header & Day Columns */}
              <thead>
                <tr className="bg-slate-50/90 border-b border-slate-200">
                  {/* Sticky Instructor Column Header Skeleton */}
                  <th className="sticky left-0 top-0 z-30 bg-slate-50 px-3 py-2 min-w-[190px] w-[190px] border-r border-slate-200">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <div className="h-3 w-20 bg-slate-200 rounded animate-pulse" />
                        <div className="h-4 w-5 bg-slate-200 rounded-full animate-pulse" />
                      </div>
                      <div className="flex items-center gap-1">
                        <div className="h-6 w-12 bg-slate-200/80 rounded-lg animate-pulse" />
                        <div className="h-6 w-12 bg-slate-200/80 rounded-lg animate-pulse" />
                      </div>
                    </div>
                  </th>

                  {/* Day Column Header Skeletons */}
                  {SKELETON_DAYS.map((dayObj, dIdx) => (
                    <th
                      key={`skel_day_${dIdx}`}
                      colSpan={SKELETON_SLOTS.length}
                      className="px-3 py-2.5 text-center border-r border-slate-200 bg-slate-50/70"
                    >
                      <div className="flex flex-col items-center justify-center gap-1">
                        <div className="h-3.5 w-10 bg-slate-200 rounded animate-pulse" />
                        <div className="h-2.5 w-14 bg-slate-100 rounded animate-pulse" />
                      </div>
                    </th>
                  ))}

                  {/* + Add Date Header Column Skeleton */}
                  <th
                    rowSpan={2}
                    className="px-3 py-2 text-center bg-slate-50/40 border-l border-dashed border-slate-300 min-w-[90px] w-[90px] align-middle"
                  >
                    <div className="w-full py-4 bg-white/80 border border-dashed border-slate-200 rounded-xl flex flex-col items-center justify-center gap-1.5">
                      <div className="w-4 h-4 rounded-full bg-slate-200 animate-pulse" />
                      <div className="h-2 w-10 bg-slate-200 rounded animate-pulse" />
                    </div>
                  </th>
                </tr>

                {/* Subheader Row 2: Slot Columns beneath each day */}
                <tr className="bg-slate-50/60 border-b border-slate-200">
                  <th className="sticky left-0 bg-slate-50 border-r border-slate-200 px-3.5 py-2">
                    <div className="h-2.5 w-24 bg-slate-200/70 rounded animate-pulse" />
                  </th>

                  {SKELETON_DAYS.map((_, dIdx) =>
                    SKELETON_SLOTS.map((slotLabel, sIdx) => (
                      <th
                        key={`skel_slot_${dIdx}_${sIdx}`}
                        className="px-2 py-1.5 text-center border-r border-slate-100 min-w-[130px] w-[130px] bg-slate-50/30"
                      >
                        <div className="h-3 w-10 bg-slate-200/80 rounded mx-auto animate-pulse" />
                      </th>
                    ))
                  )}
                </tr>
              </thead>

              {/* Table Body: Instructor Rows Skeleton */}
              <tbody className="divide-y divide-slate-100">
                {SKELETON_ROWS.map((rowNum) => (
                  <tr key={`skel_row_${rowNum}`} className="hover:bg-slate-50/30 transition-colors">
                    {/* Sticky Instructor Info Cell */}
                    <td className="sticky left-0 z-20 bg-white px-3.5 py-3 border-r border-slate-200 shadow-[2px_0_4px_-2px_rgba(0,0,0,0.04)]">
                      <div className="flex items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {/* Circular Avatar Skeleton */}
                          <div className="w-8 h-8 rounded-full bg-slate-200/90 shrink-0 animate-pulse flex items-center justify-center text-slate-300 font-bold text-xs" />
                          <div className="min-w-0 space-y-1.5">
                            {/* Name line */}
                            <div className="h-3 w-24 bg-slate-200 rounded animate-pulse" />
                            {/* Role / subtitle line */}
                            <div className="h-2 w-14 bg-slate-100 rounded animate-pulse" />
                          </div>
                        </div>
                        {/* Add button skeleton */}
                        <div className="w-6 h-6 bg-slate-100 rounded-lg shrink-0 animate-pulse" />
                      </div>
                    </td>

                    {/* Schedule Grid Slot Cells */}
                    {SKELETON_DAYS.map((_, dIdx) =>
                      SKELETON_SLOTS.map((__, sIdx) => {
                        // Display a realistic class assignment placeholder on some cells
                        const hasSimulatedClass = (rowNum + dIdx + sIdx) % 5 === 0;

                        return (
                          <td
                            key={`skel_cell_${rowNum}_${dIdx}_${sIdx}`}
                            className="p-2 border-r border-slate-100 align-top min-w-[130px] h-[64px]"
                          >
                            {hasSimulatedClass ? (
                              <div className="p-2 rounded-xl bg-slate-100/80 border border-slate-200/60 space-y-1.5 animate-pulse shadow-2xs">
                                <div className="h-2.5 w-16 bg-slate-200 rounded" />
                                <div className="h-2 w-10 bg-slate-200/60 rounded" />
                              </div>
                            ) : (
                              <div className="h-full flex items-center justify-center">
                                <span className="w-1.5 h-1.5 rounded-full bg-slate-200/70 animate-pulse" />
                              </div>
                            )}
                          </td>
                        );
                      })
                    )}

                    {/* Empty cell aligning with + Add Date column */}
                    <td className="bg-slate-50/20 border-l border-dashed border-slate-200" />
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Sidebar Panel Skeleton */}
        {isRightPanelOpen ? (
          <div className="w-full lg:w-[320px] bg-white rounded-2xl border border-slate-200/80 p-4 space-y-4 shadow-xs shrink-0 animate-fadeIn">
            {/* Header skeleton */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="h-4 w-28 bg-slate-200 rounded animate-pulse" />
              <div className="h-6 w-6 bg-slate-100 rounded-lg animate-pulse" />
            </div>

            {/* Date range chip skeleton */}
            <div className="h-8 w-full bg-slate-100 rounded-xl animate-pulse" />

            {/* Stat card skeletons */}
            <div className="grid grid-cols-2 gap-2">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-2">
                <div className="h-2.5 w-14 bg-slate-200 rounded animate-pulse" />
                <div className="h-5 w-8 bg-slate-200 rounded animate-pulse" />
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-2">
                <div className="h-2.5 w-14 bg-slate-200 rounded animate-pulse" />
                <div className="h-5 w-8 bg-slate-200 rounded animate-pulse" />
              </div>
            </div>

            {/* Program distribution list skeleton */}
            <div className="space-y-2 pt-2">
              <div className="h-3 w-24 bg-slate-200 rounded animate-pulse" />
              <div className="space-y-1.5">
                <div className="h-8 bg-slate-50 border border-slate-100 rounded-xl animate-pulse" />
                <div className="h-8 bg-slate-50 border border-slate-100 rounded-xl animate-pulse" />
                <div className="h-8 bg-slate-50 border border-slate-100 rounded-xl animate-pulse" />
              </div>
            </div>
          </div>
        ) : (
          /* Collapsed Sidebar Strip Skeleton (matching screenshot right rail) */
          <div className="hidden lg:flex flex-col items-center py-6 px-1.5 bg-white border border-slate-200/80 rounded-2xl shadow-2xs w-9 shrink-0 gap-3">
            <div className="w-6 h-6 rounded-lg bg-slate-100 animate-pulse" />
            <div className="w-2.5 h-20 bg-slate-200/80 rounded-full animate-pulse" />
            <div className="w-4 h-4 rounded-full bg-slate-200 animate-pulse" />
          </div>
        )}
      </div>
    </div>
  );
}
