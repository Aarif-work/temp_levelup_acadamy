import api from "@shared/services/api";

export const parentApi = {
  /**
   * Fetches full parent/student report details:
   * Parent login -> Dashboard -> Enrolled Camps -> Weekly Reports & Daily Reports.
   */
  fetchParentOrStudentReports: async (username, password) => {
    try {
      const loginRes = await api.post("/auth/parent/login-json", {
        username,
        password,
      });

      const token = loginRes.data?.access_token;
      if (!token) {
        return {
          success: false,
          error: "Authentication failed. Please check your credentials.",
        };
      }

      const dashRes = await api.get("/parent-portal/dashboard", {
        headers: { Authorization: `Bearer ${token}` },
      });

      const rawData = dashRes.data || {};
      const children = rawData.children || [];

      const enrichedChildren = children.map((child) => {
        const campsList = child.camps || [];
        const enrichedCamps = campsList.map((camp) => {
          const campId = camp.camp_id || camp.id;
          return {
            ...camp,
            camp_id: campId,
            weekly_reports: camp.weekly_reports || [],
            daily_reports: camp.daily_reports || [],
          };
        });

        return {
          ...child,
          camps: enrichedCamps,
        };
      });

      return {
        success: true,
        token,
        data: {
          ...rawData,
          children: enrichedChildren,
        },
      };
    } catch (error) {
      console.error("fetchParentOrStudentReports error:", error);
      const detail = error.response?.data?.detail;
      const errMsg = typeof detail === "string" ? detail : "Verification failed. Check email and password.";
      return {
        success: false,
        error: errMsg,
      };
    }
  },
};
