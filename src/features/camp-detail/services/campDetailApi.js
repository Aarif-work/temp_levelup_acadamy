import api from "@utils/api";
import { getLocalDateString } from "@shared/utils/date";

export const campDetailApi = {
  fetchCampStudents: (campId) =>
    api.get(`/camps/${campId}/students`).then((res) =>
      res.data.map((student) => ({
        id: String(student.student_id),
        name: `${student.first_name || ''} ${student.last_name || ''}`.trim(),
        photo:
          student.photo ||
          `https://api.dicebear.com/7.x/avataaars/svg?seed=${student.first_name || 'student'}`,
        parentId: String(student.parent_id),
        enrollmentDate:
          student.created_at?.split('T')[0] ||
          getLocalDateString(),
      }))
    ),

  enrollStudent: (studentId, campId) =>
    api.post('/enrollments', {
      student_id: studentId,
      camp_id: campId,
    }),
};
