import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' }
})

export const authApi = {
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  sendCode: (data) => api.post('/auth/send-code', data),
  forgotPassword: (data) => api.post('/auth/forgot-password', data),
}

export default api
