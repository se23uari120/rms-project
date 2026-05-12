import api from "./api";

export const analyticsApi = {
  getDashboard: () => api.get("/analytics/dashboard").then(r => r.data),
  getFunnel:    () => api.get("/analytics/funnel").then(r => r.data),
  getTopJobs:   () => api.get("/analytics/top-jobs").then(r => r.data),
};