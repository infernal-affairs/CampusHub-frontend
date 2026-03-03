const TOKEN_KEY = 'campushub_access_token'
const REFRESH_KEY = 'campushub_refresh_token'
const USER_KEY = 'campushub_user'

export const storage = {
  setToken: (token) => localStorage.setItem(TOKEN_KEY, token),
  getToken: () => localStorage.getItem(TOKEN_KEY),
  removeToken: () => localStorage.removeItem(TOKEN_KEY),

  setRefreshToken: (token) => localStorage.setItem(REFRESH_KEY, token),
  getRefreshToken: () => localStorage.getItem(REFRESH_KEY),
  removeRefreshToken: () => localStorage.removeItem(REFRESH_KEY),

  setUser: (user) => localStorage.setItem(USER_KEY, JSON.stringify(user)),
  getUser: () => {
    const raw = localStorage.getItem(USER_KEY)
    return raw ? JSON.parse(raw) : null
  },
  removeUser: () => localStorage.removeItem(USER_KEY),

  clear: () => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(REFRESH_KEY)
    localStorage.removeItem(USER_KEY)
  }
}
