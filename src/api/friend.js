import api from './auth'

export const friendApi = {
  search: (keyword) => api.get('/friends/search', { params: { keyword } }),
  sendRequest: (toUserId) => api.post('/friends/request', { toUserId }),
  getReceivedRequests: () => api.get('/friends/requests'),
  getSentRequests: () => api.get('/friends/requests/sent'),
  acceptRequest: (id) => api.put(`/friends/request/${id}/accept`),
  rejectRequest: (id) => api.put(`/friends/request/${id}/reject`),
  getFriendList: () => api.get('/friends'),
  updateRemark: (friendId, remark) => api.put(`/friends/${friendId}/remark`, { remark }),
  deleteFriend: (friendId) => api.delete(`/friends/${friendId}`),
  getFriendProfile: (friendId) => api.get(`/friends/${friendId}/profile`),
}
