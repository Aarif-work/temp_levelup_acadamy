import { useMemo } from "react";
import { Folder, Plus, Edit, Trash2, Globe, ChevronRight, ExternalLink, Building2, SearchX } from "lucide-react";

import { Button } from "@components/ui/Button";
import noCampusImg from "../../../assets/no-data.png";

const slugify = (text) => {
  return text
    ? text.toString().toLowerCase()
        .replace(/\s+/g, '-')
        .replace(/[^\w-]+/g, '')
        .replace(/--+/g, '-')
        .replace(/^-+/, '')
        .replace(/-+$/, '')
    : 'campus';
};

export default function CampusFolders({
  allowedCampuses,
  searchQuery,
  storeLoading,
  currentUser,
  users,
  mappedCamps,
  bouncedEmails,
  navigate,
  setEditingCampus,
  setShowCampusModal,
  setDialogState,
  deleteCampus,
  handleOpenCampusModal,
}) {
  const campusList = useMemo(() => {
    return allowedCampuses
      .map((camp) => {
        const cId = String(camp.campus_id || camp.id);
        const pCount = camp.partnership_class_count !== undefined 
          ? camp.partnership_class_count 
          : (camp.partnership_count !== undefined 
            ? camp.partnership_count 
            : (camp.partner_count !== undefined ? camp.partner_count : 0));
        return {
          ...camp,
          campCount: camp.camp_count !== undefined ? camp.camp_count : 0,
          beltCount: camp.belt_count !== undefined ? camp.belt_count : 0,
          partnerCount: pCount,
          id: cId,
        };
      })
      .filter((camp) => 
        !searchQuery || 
        (camp.campus_name || camp.name || "").toLowerCase().includes(searchQuery.toLowerCase())
      );
  }, [allowedCampuses, searchQuery]);

  if (storeLoading) {
    return (
      <div className="space-y-4 animate-pulse relative z-10">
        <div className="pb-2 border-b border-slate-100">
          <div className="h-4 w-28 bg-slate-200/50 rounded-lg" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-4 min-[1900px]:grid-cols-5 gap-6">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <div key={n} className="relative w-full bg-gradient-to-br from-white/70 via-white/50 to-white/30 backdrop-blur-xl border border-white/80 rounded-3xl p-6 shadow-[0_12px_40px_rgba(16,42,67,0.05)]">
              <div className="flex items-start justify-between mb-6 relative z-10">
                <div className="relative">
                  <div className="absolute inset-0 bg-[#1865F2]/20 backdrop-blur-xs rounded-2xl translate-x-1.5 translate-y-1.5 rotate-3 scale-95 border border-white/20" />
                  <div className="absolute inset-0 bg-white/40 backdrop-blur-xs rounded-2xl -translate-x-1 -translate-y-1 -rotate-3 scale-95 border border-white/20" />
                  <div className="relative w-14 h-14 bg-gradient-to-br from-[#1865F2]/80 to-blue-400/60 border border-white/50 rounded-2xl shadow-lg shadow-[#1865F2]/20 backdrop-blur-md" />
                </div>
                <div className="flex gap-2">
                  <div className="h-6 w-24 bg-emerald-500/20 rounded-full" />
                  <div className="h-6 w-16 bg-white/60 rounded-full" />
                </div>
              </div>
              <div className="space-y-3 relative z-10">
                <div className="h-7 w-3/4 bg-slate-800/10 rounded-xl" />
                <div className="h-4 w-1/2 bg-slate-500/10 rounded-lg" />
                <div className="flex items-center gap-2 mt-4 pt-4 border-t border-slate-200/50">
                  <div className="h-5 w-5 bg-slate-400/20 rounded-full" />
                  <div className="h-4 w-1/3 bg-slate-400/20 rounded-lg" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-in fade-in duration-200 relative z-10">
      {campusList.length > 0 && (
        <div className="pb-2 border-b border-slate-100">
          <h3 className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">
            Campus Folders
          </h3>
        </div>
      )}
      {campusList.length === 0 ? (
        <div className="min-h-[calc(100vh-220px)] sm:min-h-[calc(100vh-200px)] min-h-[580px] w-full flex flex-col items-center justify-center p-8 sm:p-14 relative overflow-hidden bg-gradient-to-b from-white via-slate-50/70 to-blue-50/30 rounded-[32px] sm:rounded-[40px] border border-slate-200/80 shadow-[0_20px_60px_-15px_rgba(24,101,242,0.06)] text-center">
          {/* Subtle Ambient Background Gradients */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] bg-gradient-to-tr from-[#1865F2]/10 via-indigo-400/8 to-cyan-300/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute inset-0 bg-[radial-gradient(#1865F2_1px,transparent_1px)] [background-size:24px_24px] opacity-[0.03] pointer-events-none" />

          {/* Context Badge */}
          {searchQuery ? (
            <span className="relative z-10 inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-bold bg-amber-50/90 text-amber-800 border border-amber-200/70 shadow-2xs mb-4">
              <SearchX className="w-3.5 h-3.5" />
              No Search Matches
            </span>
          ) : (
            <span className="relative z-10 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11px] font-extrabold tracking-wider uppercase bg-blue-50/90 text-[#1865F2] border border-blue-200/60 shadow-2xs mb-4">
              <Building2 className="w-3.5 h-3.5" />
              Campus Directory
            </span>
          )}

          {/* Illustration with Floating Ambient Glow */}
          <div className="relative z-10 max-w-[440px] sm:max-w-[500px] w-full mb-6 flex items-center justify-center">
            <img 
              src={noCampusImg} 
              alt={searchQuery ? "No matching campuses" : "No campuses available"} 
              className="w-full h-auto max-h-[280px] sm:max-h-[320px] object-contain drop-shadow-[0_16px_32px_rgba(24,101,242,0.12)] pointer-events-none select-none transition-transform duration-300 hover:scale-[1.02]"
            />
          </div>

          {/* Heading */}
          <h3 className="relative z-10 text-2xl sm:text-3xl font-extrabold text-slate-900 mb-2.5 tracking-tight">
            {searchQuery ? `No campuses found for "${searchQuery}"` : "No campuses available yet"}
          </h3>

          {/* Subtitle / Description */}
          <p className="relative z-10 text-xs sm:text-sm font-medium text-slate-500 max-w-[500px] leading-relaxed mb-8">
            {searchQuery 
              ? "We couldn't find any campus folders matching your search criteria. Check your spelling or try searching with different keywords."
              : "Get started by creating your first campus. Once added, you can manage classes, teachers, students, and attendance reports all in one place."
            }
          </p>

          {/* Action Button */}
          {(currentUser?.role === "super_admin" || currentUser?.role === "special_admin") && (
            <Button
              variant="accent"
              size="lg"
              icon={Plus}
              onClick={() => handleOpenCampusModal()}
              className="relative z-10 !rounded-2xl shadow-xl shadow-[#1865F2]/25 hover:shadow-[#1865F2]/35 hover:-translate-y-0.5 active:translate-y-0 transition-all px-8 py-3.5 text-sm font-bold tracking-wide"
            >
              Create Campus
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 min-[1900px]:grid-cols-5 gap-6">
          {campusList.map((camp) => {
            const subDirectorMap = new Map();
            const isSubDirectorRole = (r) => r === 'sub_director' || r === 'admin';
            const rawSubDirectors = camp.assigned_sub_directors || camp.assigned_admins;
            if (rawSubDirectors && Array.isArray(rawSubDirectors)) {
              rawSubDirectors.filter(a => isSubDirectorRole(a.role)).forEach(a => {
                const aid = String(a.admin_id || a.id || '');
                if (aid && !subDirectorMap.has(aid)) {
                  subDirectorMap.set(aid, {
                    id: aid,
                    name: a.admin_name || a.name || '',
                    email: a.admin_email || a.email || '',
                    role: a.role
                  });
                }
              });
            }
            if ((camp.assigned_sub_director && isSubDirectorRole(camp.assigned_sub_director.role)) || (camp.assigned_admin && isSubDirectorRole(camp.assigned_admin.role))) {
              const a = camp.assigned_sub_director || camp.assigned_admin;
              const aid = String(a.admin_id || a.id || '');
              if (aid && !subDirectorMap.has(aid)) {
                subDirectorMap.set(aid, {
                  id: aid,
                  name: a.admin_name || a.name || '',
                  email: a.admin_email || a.email || '',
                  role: a.role
                });
              }
            }
            (users || []).forEach((u) => {
              if (!isSubDirectorRole(u.role)) return;
              const cids = u.campusIds || u.campus_ids || (u.campusId || u.campus_id ? [String(u.campusId || u.campus_id)] : []);
              if (cids.map(String).includes(String(camp.id))) {
                const uid = String(u.id || '');
                if (uid && !subDirectorMap.has(uid)) {
                  subDirectorMap.set(uid, u);
                }
              }
            });
            const assignedAdmins = Array.from(subDirectorMap.values());

            const directorMap = new Map();
            const isDirectorRole = (r) => r === 'director' || r === 'group_admin';
            const rawDirectors = camp.assigned_directors || camp.assigned_group_admins;
            if (rawDirectors && Array.isArray(rawDirectors)) {
              rawDirectors.filter(g => isDirectorRole(g.role)).forEach(g => {
                const gid = String(g.admin_id || g.id || '');
                if (gid && !directorMap.has(gid)) {
                  directorMap.set(gid, {
                    id: gid,
                    name: g.admin_name || g.name || '',
                    email: g.admin_email || g.email || '',
                    role: g.role
                  });
                }
              });
            }
            if ((camp.assigned_director && isDirectorRole(camp.assigned_director.role)) || (camp.assigned_group_admin && isDirectorRole(camp.assigned_group_admin.role))) {
              const g = camp.assigned_director || camp.assigned_group_admin;
              const gid = String(g.admin_id || g.id || '');
              if (gid && !directorMap.has(gid)) {
                directorMap.set(gid, {
                  id: gid,
                  name: g.admin_name || g.name || '',
                  email: g.admin_email || g.email || '',
                  role: g.role
                });
              }
            }
            (users || []).forEach((u) => {
              if (!isDirectorRole(u.role)) return;
              const cids = u.campusIds || u.campus_ids || (u.campusId || u.campus_id ? [String(u.campusId || u.campus_id)] : []);
              if (cids.map(String).includes(String(camp.id))) {
                const uid = String(u.id || '');
                if (uid && !directorMap.has(uid)) {
                  directorMap.set(uid, u);
                }
              }
            });
            const assignedGroupAdmins = Array.from(directorMap.values());

            const campusClassIds = mappedCamps
              .filter((c) => String(c.campusId || c.campus_id) === String(camp.id || camp.campus_id))
              .map((c) => String(c.id));
            const hasBouncedEmail = Boolean(
              camp.has_bounced_emails || 
              (camp.bounced_details && camp.bounced_details.length > 0) ||
              (Array.isArray(bouncedEmails) && bouncedEmails.some((b) => campusClassIds.includes(String(b.camp_id))))
            );

            return (
              <div
                key={camp.id}
                onClick={() => {
                  const name = camp.campus_name || camp.name || "";
                  sessionStorage.setItem("activeCampusId", camp.id);
                  sessionStorage.setItem("activeCampusName", name);
                  const slug = slugify(name);
                  navigate(`/${slug}/${camp.id}/dashboard`);
                }}
                className={`relative w-full bg-gradient-to-br from-white/70 via-white/50 to-white/30 backdrop-blur-xl border ${hasBouncedEmail ? "border-red-200" : "border-white/80"} rounded-3xl p-6 shadow-[0_12px_40px_rgba(16,42,67,0.05)] ${hasBouncedEmail ? "hover:shadow-[0_20px_50px_rgba(239,68,68,0.15)] hover:border-red-400/45" : "hover:shadow-[0_20px_50px_rgba(24,101,242,0.15)] hover:border-[#1865F2]/30"} hover:-translate-y-1 transition-all duration-300 cursor-pointer group text-left`}
              >
                <div className={`absolute inset-0 bg-gradient-to-br ${hasBouncedEmail ? "from-red-500/5" : "from-[#1865F2]/5"} via-transparent to-transparent opacity-0 group-hover:opacity-100 rounded-3xl transition-opacity duration-300`} />                            
                
                <div className="flex items-start justify-between mb-6 relative z-10 gap-3">
                   <div className="relative shrink-0">
                     <div className={`absolute inset-0 ${hasBouncedEmail ? "bg-red-500/20" : "bg-[#1865F2]/20"} backdrop-blur-xs rounded-2xl translate-x-1.5 translate-y-1.5 rotate-3 scale-95 border border-white/20 transition-transform group-hover:rotate-6 duration-300`} />
                     <div className="absolute inset-0 bg-white/40 backdrop-blur-xs rounded-2xl -translate-x-1 -translate-y-1 -rotate-3 scale-95 border border-white/20 transition-transform group-hover:-rotate-6 duration-300" />
                     <div className={`relative p-4 bg-gradient-to-br ${hasBouncedEmail ? "from-red-500 to-rose-400" : "from-[#1865F2]/80 to-blue-400/60"} border border-white/50 text-white rounded-2xl shadow-lg ${hasBouncedEmail ? "shadow-red-500/20" : "shadow-[#1865F2]/20"} backdrop-blur-md group-hover:scale-105 transition-transform duration-300`}>
                       <Folder className="w-6 h-6 fill-current" />
                       {hasBouncedEmail && (
                          <div
                            onClick={(e) => {
                              e.stopPropagation();
                              const name = camp.campus_name || camp.name || "";
                              sessionStorage.setItem("activeCampusId", camp.id);
                              sessionStorage.setItem("activeCampusName", name);
                              const slug = slugify(name);
                              navigate(`/${slug}/${camp.id}/bounced-emails`);
                            }}
                            className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-black text-white border-2 border-white shadow-xs animate-bounce cursor-pointer z-25"
                          >
                            !
                          </div>
                       )}
                     </div>
                   </div>

                  <div className="flex flex-col items-end gap-2 min-w-0 shrink-0">
                    <div className="flex items-center gap-1">
                      {camp.campCount > 0 && (
                        <span className="bg-white/80 backdrop-blur-md text-slate-650 text-[10px] font-black px-2.5 py-1 rounded-full border border-white/60 shadow-2xs shrink-0">
                          {camp.campCount} Camp{camp.campCount !== 1 ? 's' : ''}
                        </span>
                      )}
                      {camp.beltCount > 0 && (
                        <span className="bg-white/80 backdrop-blur-md text-slate-650 text-[10px] font-black px-2.5 py-1 rounded-full border border-white/60 shadow-2xs shrink-0">
                          {camp.beltCount} Belt{camp.beltCount !== 1 ? 's' : ''}
                        </span>
                      )}
                      {camp.partnerCount > 0 && (
                        <span className="bg-white/80 backdrop-blur-md text-slate-650 text-[10px] font-black px-2.5 py-1 rounded-full border border-white/60 shadow-2xs shrink-0">
                          {camp.partnerCount} Partner{camp.partnerCount !== 1 ? 's' : ''}
                        </span>
                      )}
                    </div>

                    {camp.id !== "unassigned" && ["super_admin", "special_admin", "group_admin", "director", "sub_director", "admin"].includes((currentUser?.role || "").toLowerCase()) && (
                      <div className="flex flex-nowrap items-center justify-end gap-1 bg-white/65 backdrop-blur-md p-1 rounded-xl border border-white/90 shadow-2xs shrink-0 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            const rawCampus = allowedCampuses.find(c => String(c.campus_id || c.id) === String(camp.id));
                            if (rawCampus) {
                              setEditingCampus(rawCampus);
                              setShowCampusModal(true);
                            }
                          }}
                          className="text-[9px] font-bold text-[#1865F2] hover:text-blue-700 bg-blue-50/50 hover:bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100/40 cursor-pointer transition-colors whitespace-nowrap shrink-0"
                        >
                          Manage Admin
                        </button>
                        <button
                          type="button"
                          title="Edit Campus"
                          onClick={(e) => {
                            e.stopPropagation();
                            const rawCampus = allowedCampuses.find(c => String(c.campus_id || c.id) === String(camp.id));
                            if (rawCampus) {
                              setEditingCampus(rawCampus);
                              setShowCampusModal(true);
                            }
                          }}
                          className="p-1 px-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-all cursor-pointer flex items-center gap-1 text-[9px] font-bold whitespace-nowrap shrink-0"
                        >
                          <Edit className="w-3 h-3 shrink-0" />
                          <span>Edit</span>
                        </button>
                        {(currentUser?.role === "super_admin" || currentUser?.role === "special_admin") && (
                        <button
                          type="button"
                          title="Delete Campus"
                          onClick={async (e) => {
                            e.stopPropagation();
                            setDialogState({
                              open: true,
                              title: "Delete Campus",
                              message: `Are you sure you want to delete the campus "${camp.campus_name}"?\nThis will also delete all camps associated with this campus.`,
                              type: "confirm",
                              confirmText: "Delete",
                              cancelText: "Cancel",
                              isDanger: true,
                              onConfirm: async () => {
                                try {
                                  await deleteCampus(camp.id);
                                  setDialogState((prev) => ({
                                    ...prev,
                                    open: false,
                                  }));
                                } catch (err) {
                                  alert(
                                    err.message ||
                                      "Failed to delete campus",
                                  );
                                }
                              },
                            });
                          }}
                          className="p-1 px-1.5 rounded-md text-slate-400 hover:text-red-650 hover:bg-red-55 transition-all cursor-pointer flex items-center gap-1 text-[9px] font-bold whitespace-nowrap shrink-0"
                        >
                          <Trash2 className="w-3 h-3 shrink-0" />
                          <span>Delete</span>
                        </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between mt-4 relative z-10 gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-base font-extrabold text-slate-800 tracking-tight group-hover:text-[#1865F2] transition-colors truncate">
                        {camp.campus_name}
                      </h4>
                      {camp.timezone && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100/80 text-[10.5px] text-slate-500 font-bold shrink-0" title={camp.timezone}>
                          <Globe className="w-3 h-3 text-slate-400" />
                          {camp.timezone.split('/').pop().replace('_', ' ')}
                        </span>
                      )}
                      {(camp.google_review_url || camp.googleReviewUrl) && (
                        <a
                          href={camp.google_review_url || camp.googleReviewUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="shrink-0 inline-flex items-center gap-1 text-[10.5px] text-blue-500 hover:text-blue-700 hover:underline font-bold"
                          title="Google Review Page"
                        >
                          <ExternalLink className="w-3 h-3" />
                          Google Review
                        </a>
                      )}
                    </div>

                    <div className="text-[11px] text-slate-500 font-semibold mt-1 flex items-center gap-1.5 flex-wrap">
                      {assignedAdmins.length > 0 || assignedGroupAdmins.length > 0 ? (
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {assignedAdmins.length > 0 && (
                            <span className="text-slate-600 font-bold" title={`Sub Director(s): ${assignedAdmins.map(a => a.name).join(', ')}`}>
                              Sub Dir: <span className="text-slate-700 font-bold">{assignedAdmins.map(a => a.name).join(', ')}</span>
                            </span>
                          )}
                          {assignedAdmins.length > 0 && assignedGroupAdmins.length > 0 && (
                            <span className="text-slate-300 shrink-0">/</span>
                          )}
                          {assignedGroupAdmins.length > 0 && (
                            <span className="text-[#1865F2] font-black" title={`Director(s): ${assignedGroupAdmins.map(g => g.name).join(', ')}`}>
                              Dir: <span className="font-bold">{assignedGroupAdmins.map(g => g.name).join(', ')}</span>
                            </span>
                          )}
                        </div>
                      ) : currentUser?.role !== 'teacher' ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            const rawCampus = allowedCampuses.find(c => String(c.campus_id || c.id) === String(camp.id));
                            if (rawCampus) {
                              setEditingCampus(rawCampus);
                              setShowCampusModal(true);
                            }
                          }}
                          className="text-red-500 hover:text-red-700 hover:underline font-black cursor-pointer border-none bg-transparent p-0 inline-flex items-center text-[11px]"
                          title="Click to assign admin"
                        >
                          Not Assigned
                        </button>
                      ) : null}
                    </div>
                  </div>
                  <div className="p-2 rounded-xl bg-white/80 backdrop-blur-md text-slate-450 group-hover:bg-[#1865F2] group-hover:text-white transition-all duration-300 border border-white/60 shadow-2xs shrink-0">
                    <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
