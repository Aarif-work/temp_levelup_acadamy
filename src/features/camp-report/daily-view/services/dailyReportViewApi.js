import api from "@utils/api";

export const dailyCampReportViewService = {
  submitFeedback: async (existingReportId, payload, queryParam = "") => {
    const response = await api.post(
      `/parent-portal/reports/${existingReportId}/feedback${queryParam}`,
      payload
    );
    return response.data;
  },

  parentLoginJson: async (username, password) => {
    const response = await api.post("/auth/parent/login-json", {
      username,
      password,
    });
    return response.data;
  },

  parentPortalDashboard: async (token) => {
    const response = await api.get("/parent-portal/dashboard", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    return response.data;
  },
};
