import { useState, useEffect } from 'react';
import { Eye, EyeOff, School, MapPin, User, Globe, Phone, Link2, FileText } from 'lucide-react';
import { Modal } from "@components/ui/Modal";
import { Input } from "@components/ui/Input";
import { Button } from "@components/ui/Button";
import { Select } from "@components/ui/Select";
import { useDataStore } from "@store/useDataStore";
import { useAuthStore } from "@store/auth/useAuthStore";
import { campusService } from "@features/campus/services/campusApi";

export default function CampusModal({
  open,
  onClose,
  editingCampus,
  setCampCampusId,
}) {
  const { addCampus, updateCampus, campuses, fetchCampuses } = useDataStore();
  const { users, updateUser, fetchUsers, register } = useAuthStore();
  
  const [campusNameVal, setCampusNameVal] = useState('');
  const [campusZipCode, setCampusZipCode] = useState('');
  const [campusPhone, setCampusPhone] = useState('');
  const [campusWebsite, setCampusWebsite] = useState('');
  const [campusTagline, setCampusTagline] = useState('Computer Science & STEAM Education for K-12');
  const [campusTimezone, setCampusTimezone] = useState('America/Los_Angeles');
  const [googleReviewUrl, setGoogleReviewUrl] = useState('');
  const [groupAdmin, setGroupAdmin] = useState({
    showCreate: false,
    selectedId: '',
    name: '',
    email: '',
    password: '',
    showPassword: false
  });

  const [campusAdmin, setCampusAdmin] = useState({
    showCreate: false,
    selectedId: '',
    name: '',
    email: '',
    password: '',
    showPassword: false
  });

  const [loading, setLoading] = useState(false);
  const [adminTypeTab, setAdminTypeTab] = useState('director'); // 'director' or 'admin'

  // Find currently assigned admins for this campus
  const currentGroupAdmin = editingCampus
    ? users.find(u => {
        if (u.role !== 'director' && u.role !== 'group_admin') return false;
        const cids = u.campusIds || u.campus_ids || (u.campusId || u.campus_id ? [String(u.campusId || u.campus_id)] : []);
        return cids.map(String).includes(String(editingCampus.campus_id || editingCampus.id));
      })
    : null;

  const currentCampusAdmin = editingCampus
    ? users.find(u => {
        if (u.role !== 'sub_director' && u.role !== 'admin') return false;
        const cids = u.campusIds || u.campus_ids || (u.campusId || u.campus_id ? [String(u.campusId || u.campus_id)] : []);
        return cids.map(String).includes(String(editingCampus.campus_id || editingCampus.id));
      })
    : null;

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (open) {
      if (fetchUsers) {
        fetchUsers();
      }
      if (editingCampus) {
        setCampusNameVal(editingCampus.campus_name || editingCampus.name || '');
        setCampusZipCode(editingCampus.zip_code || '');
        setCampusPhone(editingCampus.phone_number || editingCampus.phoneNumber || '');
        setCampusWebsite(editingCampus.website_url || editingCampus.websiteUrl || '');
        setCampusTagline(editingCampus.tagline || 'Computer Science & STEAM Education for K-12');
        setCampusTimezone(editingCampus.timezone || 'America/Los_Angeles');
        setGoogleReviewUrl(editingCampus.google_review_url || editingCampus.googleReviewUrl || '');
        
        const gAdmin = users.find(u => {
          if (u.role !== 'director' && u.role !== 'group_admin') return false;
          const cids = u.campusIds || u.campus_ids || (u.campusId || u.campus_id ? [String(u.campusId || u.campus_id)] : []);
          return cids.map(String).includes(String(editingCampus.campus_id || editingCampus.id));
        });

        const cAdmin = users.find(u => {
          if (u.role !== 'sub_director' && u.role !== 'admin') return false;
          const cids = u.campusIds || u.campus_ids || (u.campusId || u.campus_id ? [String(u.campusId || u.campus_id)] : []);
          return cids.map(String).includes(String(editingCampus.campus_id || editingCampus.id));
        });

        setGroupAdmin({
          showCreate: false,
          selectedId: gAdmin ? String(gAdmin.id) : '',
          name: '',
          email: '',
          password: '',
          showPassword: false
        });

        setCampusAdmin({
          showCreate: false,
          selectedId: cAdmin ? String(cAdmin.id) : '',
          name: '',
          email: '',
          password: '',
          showPassword: false
        });

        setAdminTypeTab('director');

        // Fetch full campus details to get extra fields if not present in summary data
        const campusId = String(editingCampus.campus_id || editingCampus.id);
        campusService.getAllCampuses().then(allCampuses => {
          const fullCampus = allCampuses.find(c => String(c.campus_id || c.id) === campusId);
          if (fullCampus) {
            if (fullCampus.phone_number || fullCampus.phoneNumber) {
              setCampusPhone(fullCampus.phone_number || fullCampus.phoneNumber || '');
            }
            if (fullCampus.website_url || fullCampus.websiteUrl) {
              setCampusWebsite(fullCampus.website_url || fullCampus.websiteUrl || '');
            }
            if (fullCampus.tagline !== undefined) {
              setCampusTagline(fullCampus.tagline || '');
            }
            if (fullCampus.google_review_url || fullCampus.googleReviewUrl) {
              setGoogleReviewUrl(fullCampus.google_review_url || fullCampus.googleReviewUrl || '');
            }
          }
        }).catch(() => { /* ignore fetch errors */ });
      } else {
        setCampusNameVal('');
        setCampusZipCode('');
        setCampusPhone('');
        setCampusWebsite('');
        setCampusTagline('Computer Science & STEAM Education for K-12');
        setCampusTimezone('America/Los_Angeles');
        setGoogleReviewUrl('');
        setGroupAdmin({
          showCreate: false,
          selectedId: '',
          name: '',
          email: '',
          password: '',
          showPassword: false
        });
        setCampusAdmin({
          showCreate: false,
          selectedId: '',
          name: '',
          email: '',
          password: '',
          showPassword: false
        });
        setAdminTypeTab('director');
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editingCampus]);

  const eligibleAdmins = users.filter((u) => {
    return (u.role === 'sub_director' || u.role === 'admin' || u.role === 'director' || u.role === 'group_admin') && u.name?.toLowerCase() !== 'special';
  });

  const activeAdminState = (adminTypeTab === 'director' || adminTypeTab === 'group_admin') ? groupAdmin : campusAdmin;
  const setActiveAdminState = (updater) => {
    if (adminTypeTab === 'director' || adminTypeTab === 'group_admin') {
      setGroupAdmin(prev => typeof updater === 'function' ? updater(prev) : { ...prev, ...updater });
    } else {
      setCampusAdmin(prev => typeof updater === 'function' ? updater(prev) : { ...prev, ...updater });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      let savedCampusId = '';
      if (editingCampus) {
        savedCampusId = String(editingCampus.campus_id || editingCampus.id);
        await updateCampus(savedCampusId, {
          campusName: campusNameVal,
          zipCode: campusZipCode,
          phoneNumber: campusPhone,
          websiteUrl: campusWebsite,
          tagline: campusTagline,
          timezone: campusTimezone,
          googleReviewUrl: googleReviewUrl,
        });
      } else {
        const newCampus = await addCampus({
          campusName: campusNameVal,
          zipCode: campusZipCode,
          phoneNumber: campusPhone,
          websiteUrl: campusWebsite,
          tagline: campusTagline,
          timezone: campusTimezone,
          googleReviewUrl: googleReviewUrl,
        });
        savedCampusId = String(newCampus?.id || newCampus?.campus_id || '');
        if (newCampus && setCampCampusId && savedCampusId) {
          setCampCampusId(savedCampusId);
        }
      }

      // Handle updating or registering Group Admin and Campus Admin in parallel
      if (savedCampusId) {
        const parsedCampusIds = [savedCampusId]
          .map(id => isNaN(Number(id)) ? id : parseInt(id, 10))
          .filter(id => id !== null && id !== undefined && id !== '');

        // 1. Director Registration or Assignment
        if (groupAdmin.showCreate && groupAdmin.name.trim() && groupAdmin.email.trim() && groupAdmin.password.trim()) {
          const regRes = await register({
            name: groupAdmin.name,
            email: groupAdmin.email,
            password: groupAdmin.password,
            role: 'director',
            campusIds: parsedCampusIds
          });
          if (!regRes.success) {
            throw new Error(regRes.error || 'Failed to create new group admin user.');
          }
        } else if (groupAdmin.selectedId) {
          const gUser = users.find(u => String(u.id) === String(groupAdmin.selectedId));
          if (gUser) {
            const currentCids = gUser.campusIds || gUser.campus_ids || [];
            if (!currentCids.map(String).includes(String(savedCampusId))) {
              const updatedCids = [...currentCids, savedCampusId]
                .map(id => isNaN(Number(id)) ? id : parseInt(id, 10));
              await updateUser(gUser.id, {
                ...gUser,
                campusIds: updatedCids
              });
            }
          }
        } else if (currentGroupAdmin && String(currentGroupAdmin.id) !== String(groupAdmin.selectedId)) {
          const oldCids = currentGroupAdmin.campusIds || currentGroupAdmin.campus_ids || [];
          const newCids = oldCids.filter(id => String(id) !== savedCampusId);
          await updateUser(currentGroupAdmin.id, {
            ...currentGroupAdmin,
            campusIds: newCids.map(id => isNaN(Number(id)) ? id : parseInt(id, 10))
          });
        }

        // 2. Sub Director Registration or Assignment
        if (campusAdmin.showCreate && campusAdmin.name.trim() && campusAdmin.email.trim() && campusAdmin.password.trim()) {
          const regRes = await register({
            name: campusAdmin.name,
            email: campusAdmin.email,
            password: campusAdmin.password,
            role: 'sub_director',
            campusIds: parsedCampusIds
          });
          if (!regRes.success) {
            throw new Error(regRes.error || 'Failed to create new campus admin user.');
          }
        } else if (campusAdmin.selectedId) {
          const cUser = users.find(u => String(u.id) === String(campusAdmin.selectedId));
          if (cUser) {
            const currentCids = cUser.campusIds || cUser.campus_ids || [];
            if (!currentCids.map(String).includes(String(savedCampusId))) {
              const updatedCids = [...currentCids, savedCampusId]
                .map(id => isNaN(Number(id)) ? id : parseInt(id, 10));
              await updateUser(cUser.id, {
                ...cUser,
                campusIds: updatedCids
              });
            }
          }
        } else if (currentCampusAdmin && String(currentCampusAdmin.id) !== String(campusAdmin.selectedId)) {
          const oldCids = currentCampusAdmin.campusIds || currentCampusAdmin.campus_ids || [];
          const newCids = oldCids.filter(id => String(id) !== savedCampusId);
          await updateUser(currentCampusAdmin.id, {
            ...currentCampusAdmin,
            campusIds: newCids.map(id => isNaN(Number(id)) ? id : parseInt(id, 10))
          });
        }
      }

      if (fetchCampuses) await fetchCampuses();
      if (fetchUsers) await fetchUsers();
      onClose();
    } catch (err) {
      alert(
        err.response?.data?.detail ||
          err.response?.data?.message ||
          err.message ||
          'Failed to save campus'
      );
    } finally {
      setLoading(false);
    }
  };

  const isCurrentTabConfigured = (type) => {
    const target = (type === 'director' || type === 'group_admin') ? groupAdmin : campusAdmin;
    return (target.showCreate && (target.name || '').trim() !== '') || (!target.showCreate && (target.selectedId || '') !== '');
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingCampus ? 'Edit Campus Details' : 'Create New Campus'}
      icon={School}
      size="2xl"
      className="min-h-[460px]"
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Left Column: Campus Information */}
          <div className="bg-slate-50/40 p-6 rounded-2xl border border-slate-200/60 shadow-3xs space-y-5">
            <div>
              <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider mb-4">Campus Details</h4>
              <div className="space-y-4">
                <Input
                  label="Campus Name"
                  name="campusName"
                  placeholder="e.g. West Campus"
                  value={campusNameVal}
                  onChange={(e) => setCampusNameVal(e.target.value)}
                  required
                  icon={School}
                />
                <Input
                  label="Zip Code"
                  name="zipCode"
                  placeholder="e.g. 54321"
                  value={campusZipCode}
                  onChange={(e) => setCampusZipCode(e.target.value)}
                  required
                  icon={MapPin}
                />
                <Input
                  label="Campus Phone Number"
                  name="phoneNumber"
                  placeholder="e.g. (123) 456-7890"
                  value={campusPhone}
                  onChange={(e) => setCampusPhone(e.target.value)}
                  icon={Phone}
                />
                <Input
                  label="Campus Website URL"
                  name="websiteUrl"
                  placeholder="e.g. https://levelUpschool.com/sammamish/"
                  value={campusWebsite}
                  onChange={(e) => setCampusWebsite(e.target.value)}
                  icon={Link2}
                />
                <Input
                  label="Campus Tagline"
                  name="tagline"
                  placeholder="e.g. Computer Science & STEAM Education for K-12"
                  value={campusTagline}
                  onChange={(e) => setCampusTagline(e.target.value)}
                  icon={FileText}
                />
                <Select
                  label="Timezone"
                  name="timezone"
                  value={campusTimezone}
                  onChange={(e) => setCampusTimezone(e.target.value)}
                  icon={Globe}
                  direction="down"
                  options={[
                    { value: "America/New_York", label: "Eastern Time (EST) - America/New_York" },
                    { value: "America/Chicago", label: "Central Time (CST) - America/Chicago" },
                    { value: "America/Denver", label: "Mountain Time (MST) - America/Denver" },
                    { value: "America/Phoenix", label: "Phoenix (No DST) - America/Phoenix" },
                    { value: "America/Los_Angeles", label: "Pacific Time (PST) - America/Los_Angeles" },
                    { value: "America/Anchorage", label: "Alaska Time (AKST) - America/Anchorage" },
                    { value: "Pacific/Honolulu", label: "Hawaii Time (HST) - Pacific/Honolulu" }
                  ]}
                />
                <Input
                  label="Google Review URL"
                  name="googleReviewUrl"
                  placeholder="https://g.page/r/example/review"
                  value={googleReviewUrl}
                  onChange={(e) => setGoogleReviewUrl(e.target.value)}
                  icon={Globe}
                />
              </div>
            </div>
          </div>

          {/* Right Column: Admin Assignment */}
          <div className="bg-slate-50/40 p-6 rounded-2xl border border-slate-200/60 shadow-3xs flex flex-col justify-between min-h-[260px] pb-16">
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div>
                  <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider">Admin Assignment</h4>
                </div>
                <div className="flex p-1 bg-slate-100/80 rounded-xl border border-slate-200/40 shrink-0">
                  <button
                    type="button"
                    onClick={() => setActiveAdminState({ showCreate: false })}
                    className={`px-2.5 py-1.5 text-[11px] font-bold rounded-lg transition-all duration-200 cursor-pointer ${
                      !activeAdminState.showCreate
                        ? 'bg-white text-slate-800 shadow-xs border border-slate-200/20'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Select Existing
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveAdminState({ showCreate: true })}
                    className={`px-2.5 py-1.5 text-[11px] font-bold rounded-lg transition-all duration-200 cursor-pointer ${
                      activeAdminState.showCreate
                        ? 'bg-white text-slate-800 shadow-xs border border-slate-200/20'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Create New
                  </button>
                </div>
              </div>

              {/* Sub-tab Switcher for Admin Type */}
              <div className="flex p-1 bg-slate-100 rounded-xl border border-slate-200/40 w-full mb-4">
                <button
                  type="button"
                  onClick={() => setAdminTypeTab('director')}
                  className={`flex-1 py-1.5 text-[11px] font-bold rounded-lg transition-all duration-200 cursor-pointer flex items-center justify-center gap-1.5 ${
                    adminTypeTab === 'director' || adminTypeTab === 'group_admin'
                      ? 'bg-white text-slate-800 shadow-xs border border-slate-200/20'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <span>Director</span>
                  {(isCurrentTabConfigured('director') || isCurrentTabConfigured('group_admin')) && (
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setAdminTypeTab('admin')}
                  className={`flex-1 py-1.5 text-[11px] font-bold rounded-lg transition-all duration-200 cursor-pointer flex items-center justify-center gap-1.5 ${
                    adminTypeTab === 'admin'
                      ? 'bg-white text-slate-800 shadow-xs border border-slate-200/20'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <span>Sub Director</span>
                  {isCurrentTabConfigured('admin') && (
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                  )}
                </button>
              </div>

              {activeAdminState.showCreate ? (
                <div className="space-y-4">
                  <Input
                    label={(adminTypeTab === 'director' || adminTypeTab === 'group_admin') ? 'Director Name' : 'Sub Director Name'}
                    placeholder="e.g. Alice Smith"
                    value={activeAdminState.name}
                    onChange={(e) => setActiveAdminState({ name: e.target.value })}
                    required
                  />
                  <Input
                    label={(adminTypeTab === 'director' || adminTypeTab === 'group_admin') ? 'Director Email' : 'Sub Director Email'}
                    type="email"
                    placeholder="e.g. alice@school.com"
                    value={activeAdminState.email}
                    onChange={(e) => setActiveAdminState({ email: e.target.value })}
                    required
                  />
                  <Input
                    label={(adminTypeTab === 'director' || adminTypeTab === 'group_admin') ? 'Director Password' : 'Sub Director Password'}
                    type={activeAdminState.showPassword ? "text" : "password"}
                    placeholder="********"
                    value={activeAdminState.password}
                    onChange={(e) => setActiveAdminState({ password: e.target.value })}
                    required
                    rightElement={
                      <button
                        type="button"
                        onClick={() => setActiveAdminState(prev => ({ showPassword: !prev.showPassword }))}
                        className="p-1 text-slate-400 hover:text-slate-600 focus:outline-none transition-colors cursor-pointer"
                      >
                        {activeAdminState.showPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    }
                  />
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="relative">
                    <Select
                      name="adminId"
                      value={activeAdminState.selectedId}
                      onChange={(e) => setActiveAdminState({ selectedId: e.target.value })}
                      direction="down"
                      icon={User}
                      placeholder={(adminTypeTab === 'director' || adminTypeTab === 'group_admin') ? 'Select Director (Optional)' : 'Select Sub Director (Optional)'}
                      options={(() => {
                        const isDirTab = adminTypeTab === 'director' || adminTypeTab === 'group_admin';
                        const filteredAdmins = eligibleAdmins.filter(u => 
                          isDirTab ? (u.role === 'director' || u.role === 'group_admin') : (u.role !== 'director' && u.role !== 'group_admin')
                        );

                        return [
                          { value: '', label: isDirTab ? 'Select Director (Optional)' : 'Select Sub Director (Optional)' },
                          ...filteredAdmins.map((u) => {
                            const cids = u.campusIds || u.campus_ids || (u.campusId || u.campus_id ? [String(u.campusId || u.campus_id)] : []);
                            const currentEditingId = editingCampus ? String(editingCampus.campus_id || editingCampus.id) : null;
                            const isAssignedElsewhere = cids.length > 0 && String(cids[0]) !== currentEditingId;
                            const assignedCampName = isAssignedElsewhere
                              ? (campuses || []).find(c => String(c.id || c.campus_id) === String(cids[0]))?.campus_name || (campuses || []).find(c => String(c.id || c.campus_id) === String(cids[0]))?.name
                              : null;
                            const roleLabel = (u.role === 'director' || u.role === 'group_admin') ? 'Director' : 'Sub Director';
                            const labelSuffix = isAssignedElsewhere && assignedCampName
                              ? ` (${roleLabel} - ${assignedCampName})`
                              : ` (${roleLabel})`;
                            return {
                              value: String(u.id),
                              label: `${u.name}${labelSuffix}`,
                              disabled: false,
                            };
                          })
                        ];
                      })()}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-slate-100">
          <Button
            type="button"
            variant="ghost"
            className="flex-1 hover:bg-slate-100 rounded-2xl h-12 font-bold transition-all text-slate-650"
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="accent"
            loading={loading}
            disabled={
              !(campusNameVal.trim() !== '' && campusZipCode.trim() !== '') ||
              (activeAdminState.showCreate && !(activeAdminState.name.trim() && activeAdminState.email.trim() && activeAdminState.password.trim()))
            }
            className="flex-1 h-12 text-sm font-extrabold rounded-2xl"
          >
            {loading ? 'Saving...' : (editingCampus ? 'Save Changes' : 'Create')}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
