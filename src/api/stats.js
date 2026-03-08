import api from './auth'

export const statsApi = {
  adminDashboard: () => api.get('/stats/admin/dashboard'),
  organizerDashboard: () => api.get('/stats/organizer/dashboard'),
  activityStats: (id) => api.get(`/stats/activity/${id}`),
}
