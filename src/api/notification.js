import api from './auth'

export const notificationApi = {
  list: () => api.get('/notifications'),
  unreadCount: () => api.get('/notifications/unread-count'),
  markRead: (id) => api.put(`/notifications/${id}/read`),
  markAllRead: () => api.put('/notifications/read-all'),
  deleteAllRead: () => api.delete('/notifications/read'),
  badges: () => api.get('/badges'),
}
