import api from './auth'

export const activityApi = {
  // 公共
  listPublic: (params) => api.get('/activities', { params }),
  getDetail: (id) => api.get(`/activities/${id}`),

  // 组织者
  create: (data) => api.post('/activities', data),
  update: (id, data) => api.put(`/activities/${id}`, data),
  remove: (id) => api.delete(`/activities/${id}`),
  submit: (id) => api.put(`/activities/${id}/submit`),
  withdraw: (id) => api.put(`/activities/${id}/withdraw`),
  getMyActivities: () => api.get('/activities/my'),

  // 报名
  register: (id, data) => api.post(`/activities/${id}/register`, data || {}),
  cancelRegister: (id) => api.delete(`/activities/${id}/register`),
  getRegistrations: (id) => api.get(`/activities/${id}/registrations`),
  getCheckinCode: (id) => api.get(`/activities/${id}/checkin-code`),
  getMyRegistrations: () => api.get('/activities/my-registrations'),
  dismissRegistration: (regId) => api.delete(`/activities/registrations/${regId}`),

  // 报名审核
  approveRegistration: (regId) => api.put(`/activities/registrations/${regId}/approve`),
  rejectRegistration: (regId) => api.put(`/activities/registrations/${regId}/reject`),

  // 签到
  checkinByCode: (id, code) => api.post(`/activities/${id}/checkin/code`, { code }),
  checkinByStudentNo: (id, studentNo) => api.post(`/activities/${id}/checkin/student-no`, { studentNo }),

  // 评价
  submitFeedback: (id, data) => api.post(`/activities/${id}/feedback`, data),
  getFeedback: (id) => api.get(`/activities/${id}/feedback`),
  getFeedbackStats: (id) => api.get(`/activities/${id}/feedback/stats`),

  // 管理员
  listAllAdmin: () => api.get('/admin/activities'),
  listPending: () => api.get('/admin/activities/pending'),
  approve: (id) => api.put(`/admin/activities/${id}/approve`),
  reject: (id, reason) => api.put(`/admin/activities/${id}/reject`, { reason }),
  forceWithdraw: (id) => api.put(`/admin/activities/${id}/force-withdraw`),
  adminDelete: (id) => api.delete(`/admin/activities/${id}`),

  // 分类
  listCategories: () => api.get('/categories'),
  createCategory: (data) => api.post('/categories', data),
  updateCategory: (id, data) => api.put(`/categories/${id}`, data),
  toggleCategory: (id, enabled) => api.put(`/categories/${id}/status`, null, { params: { enabled: enabled ? 1 : 0 } }),
  deleteCategory: (id) => api.delete(`/categories/${id}`),

  // 活动问答
  getQaList: (id) => api.get(`/activities/${id}/qa`),
  getReplies: (id, questionId) => api.get(`/activities/${id}/qa/${questionId}/replies`),
  askQuestion: (id, content) => api.post(`/activities/${id}/qa`, { content }),
  replyQuestion: (id, questionId, content) => api.post(`/activities/${id}/qa/${questionId}/replies`, { content }),
  deleteQa: (id, qaId) => api.delete(`/activities/${id}/qa/${qaId}`),

  // 活动总结
  submitSummary: (id, data) => api.post(`/activities/${id}/summary`, data),
  getSummary: (id) => api.get(`/activities/${id}/summary`),

  // 文件上传
  uploadPoster: (file) => {
    const formData = new FormData()
    formData.append('file', file)
    return api.post('/files/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
  },

  // 导出
  exportRegistrations: (id) => api.get(`/export/activities/${id}/registrations`, { responseType: 'blob' }),

  // 统计
  getActivityStats: (id) => api.get(`/stats/activity/${id}`),

  // 首页
  getHomeData: () => api.get('/home'),
}
