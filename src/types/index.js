export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  SPECIAL_ADMIN: 'super_admin', // Aliased to super_admin
  OWNER: 'owner',
  DIRECTOR: 'director',
  GROUP_ADMIN: 'director', // Kept as alias for director
  SUB_DIRECTOR: 'sub_director',
  ADMIN: 'sub_director', // Kept as alias for sub_director
  TEACHER: 'teacher',
  PARENT: 'parent',
};

export const ACTIVITY_TYPES = {
  DRAWING: 'drawing',
  STORY_READING: 'story_reading',
  SCIENCE_EXPERIMENT: 'science_experiment',
  OUTDOOR_ACTIVITIES: 'outdoor_activities',
  GROUP_DISCUSSION: 'group_discussion',
  MUSIC: 'music',
  SPORTS: 'sports',
  ARTS_CRAFTS: 'arts_crafts',
};

export const ATTENDANCE_STATUS = {
  PRESENT: 'present',
  ABSENT: 'absent',
  LATE: 'late',
  EXCUSED: 'excused',
};