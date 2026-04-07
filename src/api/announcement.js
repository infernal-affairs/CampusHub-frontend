import api from './auth'

export const announcementApi = {
  listActive: () => api.get('/announcements'),
  listAll: () => api.get('/announcements/all'),
  create: (data) => api.post('/announcements', data),
  update: (id, data) => api.put(`/announcements/${id}`, data),
  updateStatus: (id, status) => api.put(`/announcements/${id}/status`, null, { params: { status } }),
  remove: (id) => api.delete(`/announcements/${id}`),
  unreadCount: () => api.get('/announcements/unread-count'),
  readIds: () => api.get('/announcements/read-ids'),
  markRead: (id) => api.put(`/announcements/${id}/read`),
  markAllRead: () => api.put('/announcements/read-all'),
}
