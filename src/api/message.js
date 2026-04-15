import api from './auth'

export const messageApi = {
  send: (receiverId, content, contentType = 'TEXT') => api.post('/messages', { receiverId, content, contentType }),
  conversations: () => api.get('/messages/conversations'),
  conversationMessages: (friendId) => api.get(`/messages/conversations/${friendId}`),
  markRead: (friendId) => api.put(`/messages/conversations/${friendId}/read`),
  unreadCount: () => api.get('/messages/unread-count'),
  deleteRecords: (friendId) => api.delete(`/messages/conversations/${friendId}/records`),
  ackUnfriend: (otherUserId) => api.delete(`/messages/conversations/${otherUserId}/unfriend-ack`),
  // 临时对话
  sendTemp: (receiverId, activityId, content) => api.post('/messages/temp', { receiverId, activityId, content }),
  getTempMessages: (activityId, organizerId) => api.get(`/messages/temp/${activityId}/${organizerId}`),
  deleteTempConversation: (activityId, organizerId) => api.delete(`/messages/temp/${activityId}/${organizerId}`),
}
