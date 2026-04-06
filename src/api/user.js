import api from './auth'

export const userApi = {
  // 个人资料
  getProfile: () => api.get('/user/profile'),
  updateProfile: (data) => api.put('/user/profile', data),
  changePassword: (data) => api.put('/user/password', data),
  uploadAvatar: (file) => {
    const formData = new FormData()
    formData.append('file', file)
    return api.post('/files/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
  },

  // 管理员 - 用户管理
  listUsers: (params) => api.get('/admin/users', { params }),
  getUserDetail: (id) => api.get(`/admin/users/${id}`),
  updateUserStatus: (id, status) => api.put(`/admin/users/${id}/status`, null, { params: { status } }),
  assignRole: (id, data) => api.post(`/admin/users/${id}/roles`, data),
  revokeRole: (id, roleCode) => api.delete(`/admin/users/${id}/roles/${roleCode}`),
  resetPassword: (id) => api.put(`/admin/users/${id}/reset-password`),
}
