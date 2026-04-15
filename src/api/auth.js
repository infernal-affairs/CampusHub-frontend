import axios from 'axios'
import { storage } from '../utils/storage'

const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' }
})

// 请求拦截器：自动附加 Token
api.interceptors.request.use((config) => {
  const token = storage.getToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Token 续签状态
let isRefreshing = false
let pendingRequests = []

function onRefreshed(newToken) {
  pendingRequests.forEach(cb => cb(newToken))
  pendingRequests = []
}

// 响应拦截器：401 时尝试用 refreshToken 续签
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config
    if (error.response?.status === 401 && !originalRequest._retry) {
      const refreshToken = storage.getRefreshToken()
      if (!refreshToken) {
        storage.clear()
        window.location.href = '/login'
        return Promise.reject(error)
      }

      if (isRefreshing) {
        return new Promise((resolve) => {
          pendingRequests.push((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`
            resolve(api(originalRequest))
          })
        })
      }

      originalRequest._retry = true
      isRefreshing = true

      try {
        const { data: res } = await axios.post('/api/auth/refresh', { refreshToken })
        if (res.code === 200) {
          storage.setToken(res.data.accessToken)
          storage.setRefreshToken(res.data.refreshToken)
          storage.setUser({
            userId: res.data.userId,
            username: res.data.username,
            nickname: res.data.nickname,
            roles: res.data.roles,
          })
          onRefreshed(res.data.accessToken)
          originalRequest.headers.Authorization = `Bearer ${res.data.accessToken}`
          return api(originalRequest)
        }
      } catch (refreshError) {
        // refresh 失败
      } finally {
        isRefreshing = false
      }

      storage.clear()
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export const authApi = {
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  sendCode: (data) => api.post('/auth/send-code', data),
  forgotPassword: (data) => api.post('/auth/forgot-password', data),
  logout: () => api.post('/auth/logout'),
  refresh: (refreshToken) => api.post('/auth/refresh', { refreshToken }),
}

export default api
